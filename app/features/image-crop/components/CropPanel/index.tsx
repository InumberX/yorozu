import { useCallback, useId, useReducer, useRef } from 'react'
import { useTranslation } from 'react-i18next'

import * as styles from './style.css'

import { BaseButton } from '~/components/ui/buttons/BaseButton'
import { FormErrorMessage } from '~/components/ui/forms/FormErrorMessage'
import { BasePanel } from '~/components/ui/panels/BasePanel'
import { StepTitle } from '~/components/ui/typographies/StepTitle'
import { sendToolDownload } from '~/features/analytics/utils/tool-event.client'
import { ConvertFileList, ConvertFileListItem } from '~/features/file-convert/components/ConvertFileList'
import { FileThumbnail } from '~/features/file-convert/components/FileThumbnail'
import { toImageMetaLabel } from '~/features/image-convert/utils/image-label'
import { CropExportOptions } from '~/features/image-crop/components/CropExportOptions'
import { CropSizeOptions } from '~/features/image-crop/components/CropSizeOptions'
import { CropStage } from '~/features/image-crop/components/CropStage'
import { CROP_ACCEPT, MAX_FILE_SIZE_LABEL } from '~/features/image-crop/consts'
import { useCropExport } from '~/features/image-crop/hooks/use-crop-export'
import { useCropImage } from '~/features/image-crop/hooks/use-crop-image'
import { toCropFileName } from '~/features/image-crop/utils/crop-label'
import {
  type CropAction,
  cropReducer,
  getOutputSize,
  getOutputSizeError,
  getUpscalePercent,
  INITIAL_CROP_STATE,
} from '~/features/image-crop/utils/crop-state'
import { downloadBlob } from '~/utils/download'
import { getFileType } from '~/utils/file'

// 画像切り抜きの操作。読み込む → サイズを決める → 切り抜く → 書き出す の 4 つの手順。
// lg 以上は 2 列（左に STEP 01・02、右に STEP 03・04）、lg 未満は 01〜04 を縦に積む。
// 出典: yorozu アーティファクト「yorozu-cyber-net-crop」（PC）/「yorozu-cyber-net-crop-sp」（SP）。
export const CropPanel = () => {
  const { t } = useTranslation('pages/YZ40_100')
  const [state, dispatchCrop] = useReducer(cropReducer, INITIAL_CROP_STATE)
  const cropImage = useCropImage()
  const cropExport = useCropExport()
  const { clearFailed } = cropExport
  // 設定や枠を変えたら、前の書き出しに失敗した知らせは消す
  const dispatch = useCallback(
    (action: CropAction) => {
      clearFailed()
      dispatchCrop(action)
    },
    [clearFailed]
  )
  const fileInputRef = useRef<HTMLInputElement>(null)
  const loadErrorId = useId()

  const { image } = cropImage
  const hasImage = !!image && !!state.frame
  const outputSize = getOutputSize(state)
  const outputError = outputSize ? getOutputSizeError(outputSize) : null
  const upscalePercent = state.frame && outputSize ? getUpscalePercent(state.frame, outputSize) : null
  const fileName = image && outputSize ? toCropFileName(image.file.name, outputSize, state.format) : null

  const loadErrors = cropImage.error ? [t(`load.errors.${cropImage.error}`, { size: MAX_FILE_SIZE_LABEL })] : undefined

  const loadFile = useCallback(
    async (file: File | undefined) => {
      if (!file) {
        return
      }
      const loaded = await cropImage.load(file)
      if (loaded) {
        dispatch({ type: 'loadImage', size: loaded.size })
      }
    },
    [cropImage, dispatch]
  )

  const handlePick = () => {
    fileInputRef.current?.click()
  }

  const handleRemove = () => {
    cropImage.clear()
    dispatch({ type: 'clearImage' })
  }

  const handleDownload = async () => {
    if (!image || !state.frame || !outputSize || outputError || !fileName) {
      return
    }
    const blob = await cropExport.exportImage({
      file: image.file,
      rotation: state.rotation,
      flipHorizontal: state.flipHorizontal,
      flipVertical: state.flipVertical,
      frame: state.frame,
      output: { width: outputSize.width, height: outputSize.height },
      format: state.format,
      quality: state.quality,
    })
    if (blob) {
      downloadBlob(blob, fileName)
      sendToolDownload({ tool: 'crop', outputFormat: state.format }, 'single')
    }
  }

  return (
    <BasePanel className={styles.cropPanel}>
      <input
        ref={fileInputRef}
        type="file"
        accept={CROP_ACCEPT}
        className={styles.cropPanel_fileInput}
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          void loadFile(event.currentTarget.files?.[0])
          // 同じファイルを選び直しても change が起きるように空にする
          event.currentTarget.value = ''
        }}
      />

      {/* 受け止める場所の外にファイルを落としても、ブラウザがその画像を開いて作業が消えないようにする */}
      <div
        className={styles.cropPanel_columns}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => event.preventDefault()}
      >
        <div className={styles.cropPanel_column}>
          <section className={styles.cropPanel_step}>
            <StepTitle step={1} title={t('steps.load')} />
            {image ? (
              <ConvertFileList>
                <ConvertFileListItem
                  name={image.file.name}
                  meta={toImageMetaLabel({ ...image.size, size: image.file.size, type: getFileType(image.file) })}
                  thumbnailElm={
                    <FileThumbnail
                      key={image.file.name + image.file.lastModified}
                      file={image.file}
                      // 見本は読み込み済みのプレビューから作る（元のファイルをもう一度展開しない）
                      load={(_, side) => createThumbnail(image.preview, side)}
                      icon="image"
                    />
                  }
                  onRemove={handleRemove}
                />
              </ConvertFileList>
            ) : (
              <>
                <p className={styles.cropPanel_help}>
                  <span className={styles.cropPanel_helpWide}>{t('load.helpWide')}</span>
                  <span className={styles.cropPanel_helpNarrow}>{t('load.helpNarrow')}</span>
                </p>
                <BaseButton
                  variant="outlined"
                  size="medium"
                  className={styles.cropPanel_pick}
                  isDisabled={cropImage.isLoading}
                  aria-describedby={loadErrors ? loadErrorId : undefined}
                  onClick={handlePick}
                >
                  {t('load.pick')}
                </BaseButton>
              </>
            )}
            <FormErrorMessage id={loadErrorId} errors={loadErrors} />
            <p className={styles.cropPanel_limit}>
              <span lang="en" className={styles.cropPanel_accept}>
                {t('load.accept')}
              </span>
              <br />
              {t('load.limit', { size: MAX_FILE_SIZE_LABEL })}
            </p>
          </section>

          <section className={styles.cropPanel_step}>
            <StepTitle step={2} title={t('steps.size')} />
            {/* 画像を読み込むまでは、半透明にして操作できなくする（inert はフォーカスも読み上げも止める） */}
            <div
              className={[styles.cropPanel_controls, !hasImage && styles.cropPanel_controls__inactive]
                .filter(Boolean)
                .join(' ')}
              inert={!hasImage}
            >
              <CropSizeOptions
                state={state}
                dispatch={dispatch}
                outputSize={outputSize}
                outputError={outputError}
                upscalePercent={upscalePercent}
              />
            </div>
          </section>
        </div>

        <div className={styles.cropPanel_column}>
          <section className={styles.cropPanel_step}>
            <StepTitle step={3} title={t('steps.crop')} />
            <CropStage
              state={state}
              dispatch={dispatch}
              upscaleOutput={upscalePercent !== null ? outputSize : null}
              preview={image?.preview ?? null}
              isLoading={cropImage.isLoading}
              onPick={handlePick}
              onDropFile={(file) => void loadFile(file)}
            />
          </section>

          <section className={styles.cropPanel_step}>
            <StepTitle step={4} title={t('steps.export')} />
            <CropExportOptions
              state={state}
              dispatch={dispatch}
              hasImage={hasImage}
              outputSize={outputSize}
              fileName={fileName}
              isExportable={hasImage && !outputError}
              status={cropExport.status}
              onDownload={() => void handleDownload()}
            />
          </section>
        </div>
      </div>
    </BasePanel>
  )
}

const createThumbnail = async (preview: ImageBitmap, side: number) => {
  const { width, height } = preview
  const bitmap = await createImageBitmap(
    preview,
    width < height ? { resizeWidth: side, resizeQuality: 'medium' } : { resizeHeight: side, resizeQuality: 'medium' }
  )
  return { bitmap, meta: undefined }
}
