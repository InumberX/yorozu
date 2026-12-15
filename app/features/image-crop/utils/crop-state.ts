import { DEFAULT_QUALITY, MAX_OUTPUT_AREA, MAX_OUTPUT_SIDE } from '~/features/image-crop/consts'
import {
  CROP_RATIOS,
  type CropPresetId,
  type CropRatioId,
  DEFAULT_CUSTOM_RATIO,
  getCropPreset,
} from '~/features/image-crop/presets'
import type { CropOutputFormat, Rect, Rotation, Size } from '~/features/image-crop/types'
import {
  centerFrame,
  clampAspect,
  createInitialFrame,
  getRotatedSize,
  reshapeFrame,
  scaleFrame,
} from '~/features/image-crop/utils/crop-geometry'

// 画像切り抜きの画面の状態と、その変え方。

// 用途のプリセットと比率は、どちらか一方だけを選ぶ
export type SizeSelection = { kind: 'preset'; id: CropPresetId } | { kind: 'ratio'; id: CropRatioId }

// 出力サイズの手入力。入れた方だけを持つ（空欄は NaN）。
// 比率を固定しているときは、最後に入れた方だけを持つ（もう一方は比率から求める）。
// 自由のときは両方を持てる。両方あれば、その比率が枠の比率になる。
export type ManualOutput = { width?: number; height?: number }

export type CropState = {
  // 読み込んだ画像の大きさ（EXIF の向きを反映したもの）。未読み込みは null
  image: Size | null
  selection: SizeSelection
  // カスタムの比率。入力中の文字のまま持つ（空欄にもできるように）
  customRatio: { width: string; height: string }
  manualOutput: ManualOutput | null
  rotation: Rotation
  flipHorizontal: boolean
  flipVertical: boolean
  frame: Rect | null
  format: CropOutputFormat
  quality: number
}

export type OutputSizeSource = 'preset' | 'crop' | 'manual'

export type OutputSize = Size & {
  source: OutputSizeSource
}

export type OutputSizeError = 'range' | 'area'

export const INITIAL_CROP_STATE: CropState = {
  image: null,
  selection: { kind: 'preset', id: 'ogp' },
  customRatio: { width: String(DEFAULT_CUSTOM_RATIO.width), height: String(DEFAULT_CUSTOM_RATIO.height) },
  manualOutput: null,
  rotation: 0,
  flipHorizontal: false,
  flipVertical: false,
  frame: null,
  format: 'webp',
  quality: DEFAULT_QUALITY,
}

// カスタムの比率の入力を、1 以上の整数として読む（空欄や 0 は 1）
export const parseRatioInput = (value: string): number => {
  const n = Math.round(Number(value))
  return Number.isFinite(n) && n >= 1 ? n : 1
}

// 選んでいるサイズが決める比率。自由なら null
export const getSelectionAspect = (state: Pick<CropState, 'selection' | 'customRatio'>): number | null => {
  const { selection, customRatio } = state
  if (selection.kind === 'preset') {
    const preset = getCropPreset(selection.id)
    return preset.width / preset.height
  }
  if (selection.id === 'custom') {
    return parseRatioInput(customRatio.width) / parseRatioInput(customRatio.height)
  }
  const ratio = CROP_RATIOS.find((item) => item.id === selection.id)
  return ratio && 'width' in ratio ? ratio.width / ratio.height : null
}

const hasBothManual = (manual: ManualOutput | null): manual is Required<ManualOutput> =>
  manual?.width !== undefined && manual.height !== undefined

// 枠の比率を固定するか。サイズで比率を選んでいるか、自由で出力の幅と高さを両方入れたとき。
// 自由で入れた値が書き出せない（入力の途中の 0、範囲外、面積の上限超え）あいだは、その比率を使わない。
// 画像に対して細長すぎる比率は、枠の短い辺が下限を取れる比率まで寄せる（clampAspect）
export const getLockedAspect = (state: CropState): number | null => {
  const manual = state.manualOutput
  const aspect =
    getSelectionAspect(state) ??
    (hasBothManual(manual) && getOutputSizeError(manual) === null ? manual.width / manual.height : null)
  const bounds = getBounds(state)
  return aspect !== null && bounds ? clampAspect(aspect, bounds) : aspect
}

export const getBounds = (state: CropState): Size | null =>
  state.image ? getRotatedSize(state.image, state.rotation) : null

// 出力サイズと、その値の出どころ
export const getOutputSize = (state: CropState): OutputSize | null => {
  const { frame, manualOutput: manual, selection } = state
  if (!frame) {
    return null
  }

  if (manual) {
    // 片方しか入れていなければ、もう一方は枠の比率（寄せたあとの比率。自由なら今の枠の比率）から求める
    const aspect = getLockedAspect(state) ?? frame.width / frame.height
    const width = manual.width ?? Math.round((manual.height ?? NaN) * aspect)
    const height = manual.height ?? Math.round((manual.width ?? NaN) / aspect)
    return { width, height, source: 'manual' }
  }

  if (selection.kind === 'preset') {
    const preset = getCropPreset(selection.id)
    return { width: preset.width, height: preset.height, source: 'preset' }
  }

  return { width: Math.round(frame.width), height: Math.round(frame.height), source: 'crop' }
}

// 書き出せない出力サイズなら、その理由を返す。両方に当てはまるときは範囲外を先に出す
export const getOutputSizeError = (size: Size): OutputSizeError | null => {
  const isInRange = (value: number) => Number.isInteger(value) && value >= 1 && value <= MAX_OUTPUT_SIDE
  if (!isInRange(size.width) || !isInRange(size.height)) {
    return 'range'
  }
  if (size.width * size.height > MAX_OUTPUT_AREA) {
    return 'area'
  }
  return null
}

// 切り抜く範囲を拡大して書き出すときの倍率（%）。拡大しないとき・書き出せない出力サイズのときは null。
// 縦と横で倍率が違うときは大きい方。四捨五入して 100% になるわずかな拡大は知らせない
export const getUpscalePercent = (state: CropState): number | null => {
  const output = getOutputSize(state)
  if (!state.frame || !output || getOutputSizeError(output) !== null) {
    return null
  }
  const ratio = Math.max(output.width / state.frame.width, output.height / state.frame.height)
  const percent = Math.round(ratio * 100)
  return percent > 100 ? percent : null
}

export type CropAction =
  | { type: 'loadImage'; size: Size }
  | { type: 'clearImage' }
  | { type: 'select'; selection: SizeSelection }
  | { type: 'setCustomRatio'; axis: 'width' | 'height'; value: string }
  | { type: 'setOutput'; axis: 'width' | 'height'; value: number }
  | { type: 'rotate'; direction: 'left' | 'right' }
  | { type: 'flip'; axis: 'horizontal' | 'vertical' }
  | { type: 'setFrame'; frame: Rect }
  | { type: 'scaleFrame'; scale: number }
  | { type: 'centerFrame' }
  | { type: 'setFormat'; format: CropOutputFormat }
  | { type: 'setQuality'; quality: number }

// 枠を置き直す（比率・回転・画像が変わったとき）
const withInitialFrame = (state: CropState): CropState => {
  const bounds = getBounds(state)
  return { ...state, frame: bounds ? createInitialFrame(bounds, getLockedAspect(state)) : null }
}

export const cropReducer = (state: CropState, action: CropAction): CropState => {
  switch (action.type) {
    case 'loadImage':
      return withInitialFrame({
        ...state,
        image: action.size,
        manualOutput: null,
        rotation: 0,
        flipHorizontal: false,
        flipVertical: false,
      })

    case 'clearImage':
      return {
        ...state,
        image: null,
        manualOutput: null,
        rotation: 0,
        flipHorizontal: false,
        flipVertical: false,
        frame: null,
      }

    // サイズを選び直したら、手入力の出力サイズは捨てる
    case 'select':
      return withInitialFrame({ ...state, selection: action.selection, manualOutput: null })

    case 'setCustomRatio':
      return withInitialFrame({
        ...state,
        customRatio: { ...state.customRatio, [action.axis]: action.value },
        manualOutput: null,
      })

    case 'setOutput': {
      const value = Number.isFinite(action.value) ? Math.round(action.value) : NaN
      const isFree = getSelectionAspect(state) === null
      const other = action.axis === 'width' ? 'height' : 'width'
      // 自由では、もう一方を手で入れていれば両方を持つ。比率を固定しているときは、入れた方だけを持つ
      const manualOutput: ManualOutput =
        isFree && state.manualOutput?.[other] !== undefined
          ? { ...state.manualOutput, [action.axis]: value }
          : { [action.axis]: value }
      const next = { ...state, manualOutput }

      const bounds = getBounds(next)
      // 書き出せない値では getLockedAspect が null を返すので、枠の形を変えない
      const lockedAspect = hasBothManual(manualOutput) ? getLockedAspect(next) : null
      if (isFree && lockedAspect !== null && bounds && next.frame) {
        return { ...next, frame: reshapeFrame(next.frame, bounds, lockedAspect) }
      }
      return next
    }

    // 回転したら、新しい向きに合わせて枠を置き直す。選んでいるサイズと手入力の出力サイズは保つ
    case 'rotate': {
      const delta = action.direction === 'right' ? 90 : 270
      return withInitialFrame({ ...state, rotation: ((state.rotation + delta) % 360) as Rotation })
    }

    // 反転では枠を動かさない
    case 'flip':
      return action.axis === 'horizontal'
        ? { ...state, flipHorizontal: !state.flipHorizontal }
        : { ...state, flipVertical: !state.flipVertical }

    case 'setFrame':
      return { ...state, frame: action.frame }

    case 'scaleFrame': {
      const bounds = getBounds(state)
      return bounds && state.frame ? { ...state, frame: scaleFrame(state.frame, bounds, action.scale) } : state
    }

    case 'centerFrame': {
      const bounds = getBounds(state)
      return bounds && state.frame ? { ...state, frame: centerFrame(state.frame, bounds) } : state
    }

    case 'setFormat':
      return { ...state, format: action.format }

    case 'setQuality':
      return { ...state, quality: action.quality }
  }
}
