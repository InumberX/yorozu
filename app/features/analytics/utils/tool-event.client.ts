import { GOOGLE_ANALYTICS_ID } from '~/config/env'
import type { ToolId } from '~/config/tools'
import type { ImageConvertErrorCode, ImageOutputFormat } from '~/features/image-convert/types'
import type { CropExportErrorCode, CropOutputFormat } from '~/features/image-crop/types'
import type { VideoCodec, VideoConvertErrorCode } from '~/features/video-convert/types'
import * as gtag from '~/utils/gtag.client'

// ツールが使われたことを GA4 に送る。
// 送るのは、ツール名・出力形式・エラーの種類のような、あらかじめ決まった値だけにする。
// ファイル名・大きさ・中身・Worker の返したメッセージなど、利用者のファイルに関わるものは送らない。
// 型も、決まった値しか渡せないようにしてある。string に広げない。

type ToolTarget = {
  tool: ToolId
  // 動画の出力は WebM だけなので、コーデックで分ける
  outputFormat: ImageOutputFormat | CropOutputFormat | `webm_${VideoCodec}`
}

type ToolErrorCode = ImageConvertErrorCode | VideoConvertErrorCode | CropExportErrorCode

export type DownloadMethod = 'single' | 'zip'

// Worker ごと落ちたなど、理由がわからないとき
const UNKNOWN_ERROR_CODE = 'UNKNOWN'

const send = (name: string, { tool, outputFormat }: ToolTarget, params: Record<string, string> = {}) => {
  if (!GOOGLE_ANALYTICS_ID) {
    return
  }
  gtag.event(name, { tool_name: tool, output_format: outputFormat, ...params })
}

// 1 回の変換・書き出しの結果。ファイルの数は送らず、1 回につき、できたものがあれば tool_complete を 1 件、
// できなかったものがあれば tool_fail をエラーの種類ごとに 1 件送る。
export const sendToolResult = (
  target: ToolTarget,
  { hasOutput, errorCodes }: { hasOutput: boolean; errorCodes: (ToolErrorCode | null)[] }
) => {
  if (hasOutput) {
    send('tool_complete', target)
  }
  for (const errorCode of new Set(errorCodes.map((code) => code ?? UNKNOWN_ERROR_CODE))) {
    send('tool_fail', target, { error_code: errorCode })
  }
}

export const sendToolDownload = (target: ToolTarget, method: DownloadMethod) => {
  send('tool_download', target, { download_method: method })
}
