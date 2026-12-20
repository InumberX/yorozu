import { type Dispatch, useId } from 'react'
import { useTranslation } from 'react-i18next'

import * as styles from './style.css'

import { FormErrorMessage } from '~/components/ui/forms/FormErrorMessage'
import { InputNumber } from '~/components/ui/forms/InputNumber'
import { INPUT_RADIO_FONT, INPUT_RADIO_LAYOUT, INPUT_RADIO_SIZE, InputRadio } from '~/components/ui/forms/InputRadio'
import { MAX_OUTPUT_SIDE } from '~/features/image-crop/consts'
import { CROP_PRESETS, CROP_RATIOS, getCropPreset } from '~/features/image-crop/presets'
import {
  type CropAction,
  type CropState,
  getSelectionAspect,
  type OutputSize,
  type OutputSizeError,
  parseRatioInput,
} from '~/features/image-crop/utils/crop-state'
import { joinIds } from '~/utils/form'

type Props = {
  state: CropState
  dispatch: Dispatch<CropAction>
  outputSize: OutputSize | null
  outputError: OutputSizeError | null
  // 拡大して書き出すときの倍率（%）。拡大しないときは null
  upscalePercent: number | null
}

const toInputValue = (value: number | undefined) => (value === undefined || Number.isNaN(value) ? '' : value)

// STEP 02 サイズを決める。用途のプリセットか比率を選び（どちらか一方だけ）、出力サイズを決める。
export const CropSizeOptions = ({ state, dispatch, outputSize, outputError, upscalePercent }: Props) => {
  const { t } = useTranslation('pages/YZ40_100')
  const id = useId()
  const { selection, customRatio } = state
  const isFree = getSelectionAspect(state) === null
  const outputLabelId = `${id}-output-label`
  const outputHelpId = `${id}-output-help`
  const outputErrorId = `${id}-output-error`
  const upscaleId = `${id}-upscale`

  // 画像を読み込む前は、選んでいる用途のサイズを見せる
  const preset = selection.kind === 'preset' ? getCropPreset(selection.id) : null
  const displaySize = outputSize ?? (preset ? { width: preset.width, height: preset.height, source: 'preset' } : null)

  const outputErrors = outputError
    ? [outputError === 'range' ? t('size.errors.range', { max: MAX_OUTPUT_SIDE }) : t('size.errors.area')]
    : undefined

  return (
    <div className={styles.cropSizeOptions}>
      <InputRadio
        id={`${id}-preset`}
        legend={t('size.preset')}
        size={INPUT_RADIO_SIZE.SMALL}
        font={INPUT_RADIO_FONT.TEXT_BOLD}
        inputProps={CROP_PRESETS.map((item) => ({
          id: `${id}-preset-${item.id}`,
          name: `${id}-preset`,
          value: item.id,
          checked: selection.kind === 'preset' && selection.id === item.id,
        }))}
        options={CROP_PRESETS.map((item) => ({
          label: t(`presets.${item.id}`),
          note: `${item.width} × ${item.height}`,
        }))}
        onChange={(_, value) => {
          const next = CROP_PRESETS.find((item) => item.id === value)
          if (next) {
            dispatch({ type: 'select', selection: { kind: 'preset', id: next.id } })
          }
        }}
      />

      <div>
        <InputRadio
          id={`${id}-ratio`}
          legend={t('size.ratio')}
          layout={INPUT_RADIO_LAYOUT.WRAP}
          size={INPUT_RADIO_SIZE.SMALL}
          inputProps={CROP_RATIOS.map((item) => ({
            id: `${id}-ratio-${item.id.replaceAll(':', '-')}`,
            name: `${id}-ratio`,
            value: item.id,
            checked: selection.kind === 'ratio' && selection.id === item.id,
          }))}
          options={CROP_RATIOS.map((item) => ({
            label: item.id === 'free' ? t('size.free') : item.id === 'custom' ? t('size.custom') : item.id,
          }))}
          onChange={(_, value) => {
            const next = CROP_RATIOS.find((item) => item.id === value)
            if (next) {
              dispatch({ type: 'select', selection: { kind: 'ratio', id: next.id } })
            }
          }}
        />

        {selection.kind === 'ratio' && selection.id === 'custom' && (
          <div className={styles.cropSizeOptions_pair}>
            {(['width', 'height'] as const).map((axis) => (
              <InputNumber
                key={axis}
                className={axis === 'height' ? styles.cropSizeOptions_second : undefined}
                aria-label={t(axis === 'width' ? 'size.customWidth' : 'size.customHeight')}
                min={1}
                step={1}
                value={customRatio[axis]}
                onChange={(event) => dispatch({ type: 'setCustomRatio', axis, value: event.currentTarget.value })}
                onBlur={(event) => {
                  // 空欄や 0 を残さず、1 以上の整数にそろえる
                  const normalized = String(parseRatioInput(event.currentTarget.value))
                  if (normalized !== customRatio[axis]) {
                    dispatch({ type: 'setCustomRatio', axis, value: normalized })
                  }
                }}
              />
            ))}
            <span aria-hidden="true" className={styles.cropSizeOptions_separator}>
              :
            </span>
          </div>
        )}
      </div>

      <div role="group" aria-labelledby={outputLabelId}>
        <div className={styles.cropSizeOptions_outputHeader}>
          <span id={outputLabelId} className={styles.cropSizeOptions_outputLabel}>
            {t('size.output')}
          </span>
          {displaySize && (
            <span className={styles.cropSizeOptions_outputSource}>{t(`size.source.${displaySize.source}`)}</span>
          )}
        </div>
        <div className={[styles.cropSizeOptions_pair, styles.cropSizeOptions_pair__unit].join(' ')}>
          {(['width', 'height'] as const).map((axis) => (
            <InputNumber
              key={axis}
              className={axis === 'height' ? styles.cropSizeOptions_second : undefined}
              aria-label={t(axis === 'width' ? 'size.outputWidth' : 'size.outputHeight')}
              aria-invalid={!!outputError}
              aria-describedby={joinIds(
                !!outputError && outputErrorId,
                upscalePercent !== null && upscaleId,
                outputHelpId
              )}
              min={1}
              max={MAX_OUTPUT_SIDE}
              step={1}
              value={toInputValue(displaySize?.[axis])}
              onChange={(event) => {
                const { value } = event.currentTarget
                dispatch({ type: 'setOutput', axis, value: value === '' ? NaN : Number(value) })
              }}
            />
          ))}
          <span aria-hidden="true" className={styles.cropSizeOptions_separator}>
            ×
          </span>
          <span className={styles.cropSizeOptions_unit}>px</span>
        </div>
        <FormErrorMessage id={outputErrorId} errors={outputErrors} />
        {/* 拡大の知らせ。aria-live の領域は常に置き、後から出た文言を読み上げさせる（FormErrorMessage と同じ） */}
        <div id={upscaleId} aria-live="polite">
          {upscalePercent !== null && (
            <p className={styles.cropSizeOptions_upscale}>{t('size.upscale', { percent: upscalePercent })}</p>
          )}
        </div>
        <p id={outputHelpId} className={styles.cropSizeOptions_help}>
          {t('size.help')}
          {isFree && t('size.helpFree')}
        </p>
      </div>
    </div>
  )
}
