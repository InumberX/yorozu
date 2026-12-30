import { getCollectionProps, getFormProps, getInputProps, useForm } from '@conform-to/react'
import { getZodConstraint, parseWithZod } from '@conform-to/zod/v4'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'

import { InputCheckbox } from '~/components/ui/forms/InputCheckbox'
import { InputRadio } from '~/components/ui/forms/InputRadio'
import { InputRange } from '~/components/ui/forms/InputRange'
import { sendToolDownload } from '~/features/analytics/utils/tool-event.client'
import { ConvertFileList, ConvertFileListItem } from '~/features/file-convert/components/ConvertFileList'
import { ConvertPanel } from '~/features/file-convert/components/ConvertPanel'
import { ConvertResults } from '~/features/file-convert/components/ConvertResults'
import { FileThumbnail } from '~/features/file-convert/components/FileThumbnail'
import { useImageConvert } from '~/features/image-convert/hooks/use-image-convert'
import { MAX_FILE_SIZE_LABEL, MAX_MEGAPIXELS, MAX_SIDE } from '~/features/image-convert/limits'
import { createImageConvertSchema, DEFAULT_QUALITY, IMAGE_ACCEPT } from '~/features/image-convert/schema'
import { IMAGE_OUTPUT_FORMATS, type ImageOutputFormat } from '~/features/image-convert/types'
import { FORMAT_LABELS, toImageMetaLabel, toSettingLabel } from '~/features/image-convert/utils/image-label'
import { type ImageThumbnailMeta, loadImageThumbnail } from '~/features/image-convert/utils/image-thumbnail'
import { getFileType } from '~/utils/file'

const FORM_ID = 'image-convert-form'

// 変換は、モジュールの Web Worker の中で createImageBitmap で展開し、OffscreenCanvas で画素を取り出し、
// jSquash（WebAssembly）で書き出す。どれかが無いブラウザでは変換できない。
// prerender の描画中は、対応しているものとして描く。
const subscribeNothing = () => () => undefined
const getIsSupported = () =>
  typeof Worker !== 'undefined' &&
  typeof OffscreenCanvas !== 'undefined' &&
  typeof createImageBitmap !== 'undefined' &&
  typeof WebAssembly !== 'undefined'
const getIsSupportedOnServer = () => true

// 画像変換の操作。読み込む → 指定する → 変換する の 3 つの手順と、変換結果。
export const ImageConvertPanel = () => {
  const { t } = useTranslation('pages/YZ20_100')
  const { status, progress, groups, convert, cancel, clearDone, removeGroup } = useImageConvert()
  const [files, setFiles] = useState<File[]>([])
  const isSupported = useSyncExternalStore(subscribeNothing, getIsSupported, getIsSupportedOnServer)

  // 読み込んだ画像の大きさ（px）。見本を作ったときにわかる。
  // 検証のときにだけ読み、描画には使わないので、変えても描き直さない入れ物（同じ WeakMap）に入れておく
  const [sizes] = useState(() => new WeakMap<File, ImageThumbnailMeta>())

  // 言語が変わったら、エラーの文言もその言語で作り直す
  const schema = useMemo(() => createImageConvertSchema(t, (file) => sizes.get(file)), [t, sizes])

  const [form, fields] = useForm({
    id: FORM_ID,
    defaultValue: {
      format: 'webp',
      quality: String(DEFAULT_QUALITY),
    },
    constraint: getZodConstraint(schema),
    shouldValidate: 'onInput',
    shouldRevalidate: 'onInput',
    onValidate: ({ formData }) => parseWithZod(formData, { schema }),
    onSubmit: (event, { submission }) => {
      // 変換はブラウザの中で行う。フォームは送らない
      event.preventDefault()
      if (submission?.status !== 'success') {
        return
      }
      // 検証したものと同じファイルを変換する（一覧の state ではなく、フォームの値を使う）
      const { files: validatedFiles, format, quality, lossless } = submission.value
      void convert(validatedFiles, { format, quality: quality ?? DEFAULT_QUALITY, lossless: !!lossless })
    },
  })

  const isConverting = status === 'converting'
  const isLossless = fields.lossless.value === 'on'
  const format = (IMAGE_OUTPUT_FORMATS as readonly string[]).includes(String(fields.format.value))
    ? (fields.format.value as ImageOutputFormat)
    : 'webp'
  const quality = Number(fields.quality.value ?? DEFAULT_QUALITY)

  const handleChangeFiles = (next: File[]) => {
    setFiles(next)
    clearDone()
  }

  // 大きさがわかったら、ファイルをもう一度検証する（上限を超えていれば、一覧にエラーが出て変換できなくなる）。
  // 変換中は検証しない。変換中は入力が disabled になり FormData にファイルが入らないため、
  // 検証すると「ファイルを読み込んでください。」になってしまう。変換が終わってから検証する（動画変換と同じ）。
  const isRevalidatePendingRef = useRef(false)
  const handleLoadMeta = (file: File, meta: ImageThumbnailMeta) => {
    sizes.set(file, meta)
    if (isConverting) {
      isRevalidatePendingRef.current = true
      return
    }
    form.validate({ name: fields.files.name })
  }

  useEffect(() => {
    if (isConverting || !isRevalidatePendingRef.current) {
      return
    }
    isRevalidatePendingRef.current = false
    form.validate({ name: fields.files.name })
  }, [isConverting, form, fields.files.name])

  return (
    <>
      <ConvertPanel
        formProps={getFormProps(form)}
        status={status}
        progress={progress}
        fileInputProps={getInputProps(fields.files, { type: 'file' })}
        fileErrors={fields.files.errors}
        files={files}
        onChangeFiles={handleChangeFiles}
        accept={IMAGE_ACCEPT}
        acceptLabel={t('form.files.accept')}
        limitLabel={t('form.files.limit', { size: MAX_FILE_SIZE_LABEL })}
        fileListElm={
          <ConvertFileList>
            {files.map((file, index) => (
              <ImageFileListItem
                key={`${file.name}-${file.size}-${file.lastModified}`}
                file={file}
                // ファイルごとのエラー（files[0] など）
                errors={fields.files.allErrors[`${fields.files.name}[${index}]`]}
                isDisabled={isConverting}
                onLoadMeta={(meta) => handleLoadMeta(file, meta)}
                onRemove={() => handleChangeFiles(files.filter((_, i) => i !== index))}
              />
            ))}
          </ConvertFileList>
        }
        optionsElm={
          <>
            <InputRadio
              id={fields.format.id}
              inputProps={getCollectionProps(fields.format, {
                type: 'radio',
                options: [...IMAGE_OUTPUT_FORMATS],
              })}
              options={[
                { label: t('form.format.webp'), note: t('form.format.webpNote') },
                { label: t('form.format.avif'), note: t('form.format.avifNote') },
              ]}
              legend={t('form.format.legend')}
              errors={fields.format.errors}
              isDisabled={isConverting}
              onChange={clearDone}
            />
            <InputRange
              inputProps={getInputProps(fields.quality, { type: 'range' })}
              errors={fields.quality.errors}
              label={t('form.quality.label')}
              minLabel={t('form.quality.low')}
              maxLabel={t('form.quality.high')}
              isDisabled={isConverting || isLossless}
              onChange={clearDone}
            />
            <InputCheckbox
              inputProps={getInputProps(fields.lossless, { type: 'checkbox' })}
              errors={fields.lossless.errors}
              label={t('form.lossless')}
              isDisabled={isConverting}
              onChange={clearDone}
            />
          </>
        }
        settingLabel={toSettingLabel(t, { format, quality, lossless: isLossless })}
        runNote={t('convert.runNote')}
        unavailableMessage={isSupported ? undefined : t('form.unsupported')}
        onCancel={cancel}
      />

      {groups.length > 0 && (
        <ConvertResults
          groups={groups}
          onRemoveGroup={removeGroup}
          getSettingLabel={(options) => toSettingLabel(t, options)}
          renderThumbnail={(item) => <FileThumbnail file={item.blob} load={loadImageThumbnail} icon="image" />}
          getFailureReason={(code, groupOptions) =>
            t(`results.errors.${code}`, {
              defaultValue: '',
              side: MAX_SIDE,
              megapixels: MAX_MEGAPIXELS,
              format: FORMAT_LABELS[groupOptions.format],
            }) || undefined
          }
          onDownload={(groupOptions, method) =>
            sendToolDownload({ tool: 'image', outputFormat: groupOptions.format }, method)
          }
          zipNamePrefix="yorozu-images"
          logLabel="image-convert"
        />
      )}
    </>
  )
}

type ImageFileListItemProps = {
  file: File
  errors?: string[]
  isDisabled?: boolean
  onLoadMeta: (meta: ImageThumbnailMeta) => void
  onRemove: () => void
}

// 読み込んだ画像の 1 件。見本を描けたら、大きさ（px）も出す。
const ImageFileListItem = ({ file, errors, isDisabled, onLoadMeta, onRemove }: ImageFileListItemProps) => {
  const [meta, setMeta] = useState<ImageThumbnailMeta | undefined>(undefined)

  const handleLoad = (loaded: ImageThumbnailMeta) => {
    setMeta(loaded)
    onLoadMeta(loaded)
  }

  return (
    <ConvertFileListItem
      name={file.name}
      meta={toImageMetaLabel({ width: meta?.width, height: meta?.height, size: file.size, type: getFileType(file) })}
      thumbnailElm={<FileThumbnail file={file} load={loadImageThumbnail} icon="image" onLoad={handleLoad} />}
      errors={errors}
      isDisabled={isDisabled}
      onRemove={onRemove}
    />
  )
}
