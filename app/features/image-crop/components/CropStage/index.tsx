import { type Dispatch, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import * as styles from './style.css'

import { BASE_BUTTON_SIZE, BASE_BUTTON_VARIANT, BaseButton } from '~/components/ui/buttons/BaseButton'
import { INPUT_RADIO_FONT, INPUT_RADIO_LAYOUT, INPUT_RADIO_SIZE, InputRadio } from '~/components/ui/forms/InputRadio'
import { InputRange } from '~/components/ui/forms/InputRange'
import { KEYBOARD_STEP, KEYBOARD_STEP_LARGE } from '~/features/image-crop/consts'
import { CROP_PRESETS, CROP_RATIOS } from '~/features/image-crop/presets'
import type { Rect, Size } from '~/features/image-crop/types'
import {
  type FrameCorner,
  getFrameScale,
  getMinFrameScale,
  moveFrame,
  resizeFrameBy,
  resizeFrameFromCorner,
} from '~/features/image-crop/utils/crop-geometry'
import { toTransformNote } from '~/features/image-crop/utils/crop-label'
import { type CropAction, type CropState, getBounds, getLockedAspect } from '~/features/image-crop/utils/crop-state'
import { getStageLabelShift } from '~/features/image-crop/utils/stage-label'

type Props = {
  state: CropState
  dispatch: Dispatch<CropAction>
  // 拡大して書き出すときの出力サイズ。枠のラベルに並べる。拡大しないときは null
  upscaleOutput: Size | null
  // 読み込んだ画像のプレビュー。未読み込みは null
  preview: ImageBitmap | null
  isLoading: boolean
  onPick: () => void
  onDropFile: (file: File | undefined) => void
}

const CORNERS: FrameCorner[] = ['nw', 'ne', 'sw', 'se']

// 枠のピクセル数のラベルを枠の上の外に置くのに要る高さ（px）。
// ラベルの高さ（style.css.ts の cropStage_size: 12px × 行の高さ 1.4 + 上下の余白 2px ずつ ≒ 21px）、枠との間 4px、
// 枠の線 1px（ラベルは線の内側から上へ置かれる）
const SIZE_LABEL_SPACE = 26

// サイズの切り替え（lg 未満でプレビューの上に出す）の選択肢。プリセットは短い名前、比率はカスタム以外
const QUICK_ITEMS = [
  ...CROP_PRESETS.map((item) => ({ value: `preset:${item.id}`, kind: 'preset', id: item.id }) as const),
  ...CROP_RATIOS.filter((item) => item.id !== 'custom').map(
    (item) => ({ value: `ratio:${item.id}`, kind: 'ratio', id: item.id }) as const
  ),
]

type Drag =
  | { type: 'move'; pointerId: number; startX: number; startY: number; frame: Rect }
  | { type: 'resize'; pointerId: number; corner: FrameCorner; frame: Rect }

// STEP 03 切り抜く。プレビューの上の枠を動かし、大きさを変え、画像を回転・反転する。
export const CropStage = ({ state, dispatch, upscaleOutput, preview, isLoading, onPick, onDropFile }: Props) => {
  const { t } = useTranslation('pages/YZ40_100')
  const id = useId()
  const helpId = `${id}-help`
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dragRef = useRef<Drag | null>(null)
  const [stageSize, setStageSize] = useState<{ width: number; height: number } | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const sizeLabelRef = useRef<HTMLSpanElement>(null)
  // 枠のラベルの、枠の左端（線の外側）からの位置と幅（px）。描いてから測る
  const [sizeLabelBox, setSizeLabelBox] = useState({ left: 0, width: 0 })

  const { image, frame, rotation, flipHorizontal, flipVertical, selection } = state
  const bounds = getBounds(state)
  const lockedAspect = getLockedAspect(state)
  const hasImage = !!preview && !!image && !!frame && !!bounds

  // ラベルは文字数で幅が変わり（拡大のときは出力サイズも並ぶ）、枠が上の端に近いと枠の内側に移るので、
  // 枠・出力サイズ・領域の大きさが変わるたびに測る
  useLayoutEffect(() => {
    const label = sizeLabelRef.current
    if (!label) {
      return
    }
    const frameBorder = label.offsetParent instanceof HTMLElement ? label.offsetParent.clientLeft : 0
    const next = { left: frameBorder + label.offsetLeft, width: label.offsetWidth }
    setSizeLabelBox((prev) => (prev.left === next.left && prev.width === next.width ? prev : next))
  }, [frame, upscaleOutput?.width, upscaleOutput?.height, stageSize])

  // プレビューの領域の大きさを測る（幅で縦横比が変わるので、描くたびに合わせる）
  useEffect(() => {
    const stage = stageRef.current
    if (!stage || typeof ResizeObserver === 'undefined') {
      return
    }
    const observer = new ResizeObserver(([entry]) => {
      if (entry) {
        setStageSize({ width: entry.contentRect.width, height: entry.contentRect.height })
      }
    })
    observer.observe(stage)
    return () => observer.disconnect()
  }, [hasImage])

  // 画像のピクセルを画面の px にする倍率と、画像の左上の位置
  const layout =
    hasImage && stageSize
      ? (() => {
          const scale = Math.min(stageSize.width / bounds.width, stageSize.height / bounds.height)
          return {
            scale,
            offsetX: (stageSize.width - bounds.width * scale) / 2,
            offsetY: (stageSize.height - bounds.height * scale) / 2,
          }
        })()
      : null
  // キャンバスは領域の大きさを測れてから置くので、置かれたときにも描き直す
  const isLaidOut = !!layout

  // プレビューの画像を描く（読み込んだとき）。回転・反転は CSS で表す
  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context || !preview) {
      return
    }
    canvas.width = preview.width
    canvas.height = preview.height
    context.drawImage(preview, 0, 0)
  }, [preview, isLaidOut])

  // ポインターの位置を、回転したあとの画像の上の座標にする
  const toImagePoint = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect()
    if (!rect || !layout) {
      return null
    }
    return {
      x: (clientX - rect.left - layout.offsetX) / layout.scale,
      y: (clientY - rect.top - layout.offsetY) / layout.scale,
    }
  }

  const startDrag = (event: React.PointerEvent<HTMLElement>, drag: Drag) => {
    if (event.button !== 0) {
      return
    }
    event.preventDefault()
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = drag
    setIsDragging(true)
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId || !bounds || !layout) {
      return
    }
    if (drag.type === 'move') {
      const dx = (event.clientX - drag.startX) / layout.scale
      const dy = (event.clientY - drag.startY) / layout.scale
      dispatch({ type: 'setFrame', frame: moveFrame(drag.frame, bounds, dx, dy) })
      return
    }
    const point = toImagePoint(event.clientX, event.clientY)
    if (point) {
      dispatch({
        type: 'setFrame',
        frame: resizeFrameFromCorner(drag.frame, bounds, drag.corner, point, lockedAspect),
      })
    }
  }

  const endDrag = (event: React.PointerEvent<HTMLElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null
      setIsDragging(false)
    }
  }

  // 矢印キーで移動（Shift で 10px）、Alt と矢印キーで大きさを変える。量は画面の px
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!frame || !bounds || !layout) {
      return
    }
    const directions: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }
    const direction = directions[event.key]
    if (!direction) {
      return
    }
    event.preventDefault()
    const step = (event.shiftKey ? KEYBOARD_STEP_LARGE : KEYBOARD_STEP) / layout.scale
    const [x, y] = direction
    const next = event.altKey
      ? // 右・上で大きく、左・下で小さくする
        resizeFrameBy(frame, bounds, { width: x * step, height: -y * step }, lockedAspect)
      : moveFrame(frame, bounds, x * step, y * step)
    dispatch({ type: 'setFrame', frame: next })
  }

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = isLoading ? 'none' : 'copy'
    setIsDragOver(!isLoading)
  }

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragOver(false)
    }
  }

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragOver(false)
    if (!isLoading) {
      // 1 度に扱うのは 1 枚。複数をドロップされたら最初の 1 枚を読み込む
      onDropFile(event.dataTransfer.files[0])
    }
  }

  if (!hasImage) {
    return (
      <>
        {/* lg 以上: プレビューの位置をドロップ欄にする（デザインの PC） */}
        <div
          className={[styles.cropStage_drop, isDragOver && styles.cropStage_drop__dragOver].filter(Boolean).join(' ')}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <svg
            aria-hidden="true"
            width="40"
            height="40"
            viewBox="0 0 40 40"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className={styles.cropStage_dropIcon}
          >
            <path d="M20 27 V8 M12 16 L20 8 L28 16 M6 26 V33 H34 V26" />
          </svg>
          <span className={styles.cropStage_dropTitle}>{t('load.dropTitle')}</span>
          <span className={styles.cropStage_dropOr}>{t('load.dropOr')}</span>
          <BaseButton
            variant={BASE_BUTTON_VARIANT.OUTLINED}
            size={BASE_BUTTON_SIZE.MEDIUM}
            isDisabled={isLoading}
            onClick={onPick}
          >
            {t('load.pick')}
          </BaseButton>
        </div>
        {/* lg 未満: ドロップには触れず、読み込んだあとにできることを書く（デザインの SP） */}
        <p className={styles.cropStage_empty}>{t('crop.emptyNarrow')}</p>
      </>
    )
  }

  const frameScale = getFrameScale(frame, bounds)
  const minFrameScale = getMinFrameScale(frame, bounds)
  const framePercent = Math.round(frameScale * 100)
  const frameLabel = `${Math.round(frame.width)} × ${Math.round(frame.height)}`
  const frameSizeLabel = upscaleOutput ? `${frameLabel} → ${upscaleOutput.width} × ${upscaleOutput.height}` : frameLabel
  const sizeLabelShift = getStageLabelShift({
    start: (layout ? layout.offsetX + frame.x * layout.scale : 0) + sizeLabelBox.left,
    width: sizeLabelBox.width,
    stageWidth: stageSize?.width ?? 0,
  })
  const transformNote = toTransformNote(t, { rotation, flipHorizontal, flipVertical })
  const quickValue = `${selection.kind}:${selection.id}`

  return (
    <>
      <InputRadio
        id={`${id}-quick`}
        legend={t('crop.quick')}
        isLegendHidden
        layout={INPUT_RADIO_LAYOUT.SCROLL}
        size={INPUT_RADIO_SIZE.SMALL}
        font={INPUT_RADIO_FONT.TEXT}
        className={styles.cropStage_quick}
        inputProps={QUICK_ITEMS.map((item) => ({
          id: `${id}-quick-${item.value.replaceAll(':', '-')}`,
          name: `${id}-quick`,
          value: item.value,
          checked: item.value === quickValue,
        }))}
        options={QUICK_ITEMS.map((item) => ({
          label: item.kind === 'preset' ? t(`presetsShort.${item.id}`) : item.id === 'free' ? t('size.free') : item.id,
        }))}
        onChange={(_, value) => {
          const item = QUICK_ITEMS.find((quick) => quick.value === value)
          if (item) {
            dispatch({
              type: 'select',
              selection: item.kind === 'preset' ? { kind: 'preset', id: item.id } : { kind: 'ratio', id: item.id },
            })
          }
        }}
      />

      {/* 読み込んだあとも、プレビューにドロップすれば画像を差し替える */}
      <div
        ref={stageRef}
        className={[styles.cropStage_stage, isDragOver && styles.cropStage_stage__dragOver].filter(Boolean).join(' ')}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {layout && (
          <>
            <canvas
              ref={canvasRef}
              role="img"
              aria-label={t('crop.imageAlt')}
              className={styles.cropStage_image}
              style={{
                left: (stageSize?.width ?? 0) / 2 - (image.width * layout.scale) / 2,
                top: (stageSize?.height ?? 0) / 2 - (image.height * layout.scale) / 2,
                width: image.width * layout.scale,
                height: image.height * layout.scale,
                transform: `scale(${flipHorizontal ? -1 : 1}, ${flipVertical ? -1 : 1}) rotate(${rotation}deg)`,
              }}
            />
            <div
              role="group"
              tabIndex={0}
              aria-label={`${t('crop.frame')} ${frameLabel}`}
              aria-describedby={helpId}
              className={[styles.cropStage_frame, isDragging && styles.cropStage_frame__dragging]
                .filter(Boolean)
                .join(' ')}
              style={{
                left: layout.offsetX + frame.x * layout.scale,
                top: layout.offsetY + frame.y * layout.scale,
                width: frame.width * layout.scale,
                height: frame.height * layout.scale,
              }}
              onPointerDown={(event) =>
                startDrag(event, {
                  type: 'move',
                  pointerId: event.pointerId,
                  startX: event.clientX,
                  startY: event.clientY,
                  frame,
                })
              }
              onPointerMove={handlePointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onKeyDown={handleKeyDown}
            >
              <span aria-hidden="true" className={styles.cropStage_grid} />
              {CORNERS.map((corner) => (
                <span
                  key={corner}
                  aria-hidden="true"
                  className={[styles.cropStage_handle, styles[`cropStage_handle__${corner}`]].join(' ')}
                  onPointerDown={(event) =>
                    startDrag(event, { type: 'resize', pointerId: event.pointerId, corner, frame })
                  }
                  onPointerMove={handlePointerMove}
                  onPointerUp={endDrag}
                  onPointerCancel={endDrag}
                />
              ))}
              <span
                ref={sizeLabelRef}
                aria-hidden="true"
                style={sizeLabelShift === 0 ? undefined : { transform: `translateX(${sizeLabelShift}px)` }}
                className={[
                  styles.cropStage_size,
                  // 枠が上の端に近く、外に出すと隠れるときは、枠の内側に出す
                  layout.offsetY + frame.y * layout.scale < SIZE_LABEL_SPACE && styles.cropStage_size__inside,
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {frameSizeLabel}
              </span>
            </div>
          </>
        )}
      </div>

      <InputRange
        className={styles.cropStage_slider}
        label={t('crop.frameSize')}
        inputProps={{
          id: `${id}-frame-size`,
          min: Math.ceil(minFrameScale * 100),
          max: 100,
          step: 1,
          value: framePercent,
        }}
        formatValue={(value) => `${value}%`}
        onChange={(_, value) => dispatch({ type: 'scaleFrame', scale: value / 100 })}
      />

      <div className={styles.cropStage_tools}>
        <ToolButton label={t('crop.rotateLeft')} onClick={() => dispatch({ type: 'rotate', direction: 'left' })}>
          <path d="M5 9 A7 7 0 1 1 6.5 14.5" />
          <path d="M5 4 V9 H10" />
        </ToolButton>
        <ToolButton label={t('crop.rotateRight')} onClick={() => dispatch({ type: 'rotate', direction: 'right' })}>
          <path d="M17 9 A7 7 0 1 0 15.5 14.5" />
          <path d="M17 4 V9 H12" />
        </ToolButton>
        <ToolButton
          label={t('crop.flipHorizontal')}
          isPressed={flipHorizontal}
          onClick={() => dispatch({ type: 'flip', axis: 'horizontal' })}
        >
          <path d="M11 3 V19" strokeDasharray="2 2" />
          <path d="M8 6 L3 16 H8 Z" />
          <path d="M14 6 L19 16 H14 Z" fill="currentColor" />
        </ToolButton>
        <ToolButton
          label={t('crop.flipVertical')}
          isPressed={flipVertical}
          onClick={() => dispatch({ type: 'flip', axis: 'vertical' })}
        >
          <path d="M3 11 H19" strokeDasharray="2 2" />
          <path d="M6 8 L16 3 V8 Z" />
          <path d="M6 14 L16 19 V14 Z" fill="currentColor" />
        </ToolButton>
        <button type="button" className={styles.cropStage_center} onClick={() => dispatch({ type: 'centerFrame' })}>
          {t('crop.center')}
        </button>
      </div>

      <p id={helpId} className={styles.cropStage_help}>
        {transformNote}
        {t('crop.help')}
      </p>
    </>
  )
}

type ToolButtonProps = {
  label: string
  // 反転のように、押すたびに切り替わるボタンの状態
  isPressed?: boolean
  onClick: () => void
  children: React.ReactNode
}

// アイコンだけのボタン。名前は aria-label と title（ホバーで出す）に入れる
const ToolButton = ({ label, isPressed, onClick, children }: ToolButtonProps) => (
  <button
    type="button"
    className={styles.cropStage_tool}
    aria-label={label}
    aria-pressed={isPressed}
    title={label}
    onClick={onClick}
  >
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 22 22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  </button>
)
