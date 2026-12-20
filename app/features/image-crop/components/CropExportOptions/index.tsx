import { type Dispatch, useId } from 'react'
import { useTranslation } from 'react-i18next'

import * as styles from './style.css'

import { BaseAlert } from '~/components/ui/alerts/BaseAlert'
import { BASE_BUTTON_SIZE, BaseButton } from '~/components/ui/buttons/BaseButton'
import { INPUT_RADIO_LAYOUT, INPUT_RADIO_SIZE, InputRadio } from '~/components/ui/forms/InputRadio'
import { InputRange } from '~/components/ui/forms/InputRange'
import { type CropExportStatus } from '~/features/image-crop/hooks/use-crop-export'
import { CROP_OUTPUT_FORMATS } from '~/features/image-crop/types'
import { CROP_FORMAT_LABELS, toCropSummary } from '~/features/image-crop/utils/crop-label'
import { type CropAction, type CropState, type OutputSize } from '~/features/image-crop/utils/crop-state'

type Props = {
  state: CropState
  dispatch: Dispatch<CropAction>
  hasImage: boolean
  outputSize: OutputSize | null
  fileName: string | null
  isExportable: boolean
  status: CropExportStatus
  onDownload: () => void
}

// STEP 04 書き出す。左に出力形式と品質、右にファイル名・設定の要約とダウンロードのボタン。
// md 以上は 2 列、md 未満は縦に積み、ボタンを横幅いっぱいにする。
export const CropExportOptions = ({
  state,
  dispatch,
  hasImage,
  outputSize,
  fileName,
  isExportable,
  status,
  onDownload,
}: Props) => {
  const { t } = useTranslation('pages/YZ40_100')
  const id = useId()
  const isExporting = status === 'exporting'
  const inactiveClassName = !hasImage && styles.cropExportOptions__inactive

  return (
    <div className={styles.cropExportOptions}>
      {/* 画像を読み込むまでは、半透明にして操作できなくする */}
      <div className={inactiveClassName || undefined} inert={!hasImage}>
        <InputRadio
          id={`${id}-format`}
          legend={t('export.format')}
          layout={INPUT_RADIO_LAYOUT.GRID4}
          size={INPUT_RADIO_SIZE.SMALL}
          isCentered
          inputProps={CROP_OUTPUT_FORMATS.map((format) => ({
            id: `${id}-format-${format}`,
            name: `${id}-format`,
            value: format,
            checked: state.format === format,
          }))}
          options={CROP_OUTPUT_FORMATS.map((format) => ({ label: CROP_FORMAT_LABELS[format] }))}
          isDisabled={isExporting}
          onChange={(_, value) => {
            const format = CROP_OUTPUT_FORMATS.find((item) => item === value)
            if (format) {
              dispatch({ type: 'setFormat', format })
            }
          }}
        />
        {/* PNG は可逆なので品質を持たない */}
        {state.format !== 'png' && (
          <InputRange
            className={styles.cropExportOptions_quality}
            inputProps={{ id: `${id}-quality`, min: 1, max: 100, step: 1, value: state.quality }}
            label={t('export.quality')}
            minLabel={t('export.qualityLow')}
            maxLabel={t('export.qualityHigh')}
            isDisabled={isExporting}
            onChange={(_, quality) => dispatch({ type: 'setQuality', quality })}
          />
        )}
      </div>

      <div className={styles.cropExportOptions_action}>
        {fileName && outputSize && (
          <p className={[styles.cropExportOptions_summary, inactiveClassName].filter(Boolean).join(' ')}>
            {fileName}
            <br />
            <span className={styles.cropExportOptions_summaryValue}>
              {toCropSummary(t, { size: outputSize, format: state.format, quality: state.quality })}
            </span>
          </p>
        )}
        <BaseButton
          size={BASE_BUTTON_SIZE.LARGE}
          className={styles.cropExportOptions_download}
          isDisabled={!isExportable || isExporting}
          onClick={onDownload}
          rightElm={
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M10 3 V13 M5.5 8.5 L10 13 L14.5 8.5 M3.5 16.5 H16.5" />
            </svg>
          }
        >
          {isExporting ? t('export.running') : t('export.download')}
        </BaseButton>
        {status === 'failed' && <BaseAlert className={styles.cropExportOptions_failed}>{t('export.failed')}</BaseAlert>}
      </div>
    </div>
  )
}
