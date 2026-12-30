import { sendToolResult } from '~/features/analytics/utils/tool-event.client'
import { useBatchConvert } from '~/features/file-convert/hooks/use-batch-convert'
import type { ConvertResultGroup } from '~/features/file-convert/types'
import type { ImageConvertErrorCode, ImageConvertOptions } from '~/features/image-convert/types'

const createWorker = () =>
  // Vite が Worker を解決できるよう、new URL には相対パスを渡す（エイリアスは使えない）。
  new Worker(new URL('../worker/image-convert.worker.ts', import.meta.url), {
    type: 'module',
  })

// 拡張子は出力形式の名前と同じ（webp / avif）
const getExtension = (options: ImageConvertOptions) => options.format

const handleFinish = ({ options, items, failures }: ConvertResultGroup<ImageConvertOptions, ImageConvertErrorCode>) => {
  sendToolResult(
    { tool: 'image', outputFormat: options.format },
    { hasOutput: items.length > 0, errorCodes: failures.map((failure) => failure.code) }
  )
}

// 画像を 1 つずつ Worker で変換する（中身は useBatchConvert）。
export const useImageConvert = () =>
  useBatchConvert<ImageConvertOptions, ImageConvertErrorCode>({
    createWorker,
    getExtension,
    logLabel: 'image-convert',
    onFinish: handleFinish,
  })
