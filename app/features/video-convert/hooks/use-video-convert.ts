import { sendToolResult } from '~/features/analytics/utils/tool-event.client'
import { useBatchConvert } from '~/features/file-convert/hooks/use-batch-convert'
import type { ConvertResultGroup } from '~/features/file-convert/types'
import type { VideoConvertErrorCode, VideoConvertOptions } from '~/features/video-convert/types'

const createWorker = () =>
  // Vite が Worker を解決できるよう、new URL には相対パスを渡す（エイリアスは使えない）。
  new Worker(new URL('../worker/video-convert.worker.ts', import.meta.url), {
    type: 'module',
  })

// 出力は WebM だけ（コーデックが VP9 でも VP8 でも同じ拡張子）
const getExtension = () => 'webm'

const handleFinish = ({ options, items, failures }: ConvertResultGroup<VideoConvertOptions, VideoConvertErrorCode>) => {
  sendToolResult(
    { tool: 'video', outputFormat: `webm_${options.codec}` },
    { hasOutput: items.length > 0, errorCodes: failures.map((failure) => failure.code) }
  )
}

// 動画を 1 つずつ Worker で変換する（中身は useBatchConvert）。
export const useVideoConvert = () =>
  useBatchConvert<VideoConvertOptions, VideoConvertErrorCode>({
    createWorker,
    getExtension,
    logLabel: 'video-convert',
    onFinish: handleFinish,
  })
