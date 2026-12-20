import type { FileThumbnailLoadResult } from '~/features/file-convert/components/FileThumbnail'

export type VideoThumbnailMeta = {
  width: number
  height: number
  // 秒
  duration: number
}

// 見本にする場面（秒）。最初のコマは黒いことが多いため、少し進めたところを使う。
const FRAME_TIME = 1

// 読み込みと場面の移動を待つ上限（ミリ秒）。壊れたファイルなどでは loadedmetadata も seeked も error も
// 来ないことがあり、待ち続けると <video> と object URL を手放せず、見本を作る枠もふさいだままになる。
export const VIDEO_THUMBNAIL_TIMEOUT = 10_000

const waitFor = (video: HTMLVideoElement, eventName: 'loadedmetadata' | 'seeked', signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const handleDone = () => {
      cleanup()
      resolve()
    }
    const handleError = () => {
      cleanup()
      reject(video.error ?? new Error(`failed to ${eventName}`))
    }
    const handleAbort = () => {
      cleanup()
      reject(signal.reason)
    }
    const cleanup = () => {
      video.removeEventListener(eventName, handleDone)
      video.removeEventListener('error', handleError)
      signal.removeEventListener('abort', handleAbort)
    }
    if (signal.aborted) {
      reject(signal.reason)
      return
    }
    video.addEventListener(eventName, handleDone)
    video.addEventListener('error', handleError)
    signal.addEventListener('abort', handleAbort)
  })

// 動画の見本を作る。<video> で長さと大きさを読み、1 秒あたり（短い動画は真ん中）の場面を、
// 短い辺を side に縮めた bitmap にする。終わったら <video> と URL をすぐに手放す。
// このブラウザで再生できない動画（例: 対応していないコーデック）と、VIDEO_THUMBNAIL_TIMEOUT までに読めない動画、
// 途中で signal が中止されたときも reject する。どの場合も <video> と URL は手放す。
export const loadVideoThumbnail = async (
  file: Blob,
  side: number,
  signal: AbortSignal
): Promise<FileThumbnailLoadResult<VideoThumbnailMeta>> => {
  const url = URL.createObjectURL(file)
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'

  // AbortSignal.timeout は使わない。テストの偽のタイマーで進められないため。
  const controller = new AbortController()
  const handleAbort = () => controller.abort(signal.reason)
  const timer = setTimeout(
    () => controller.abort(new DOMException('video thumbnail timed out', 'TimeoutError')),
    VIDEO_THUMBNAIL_TIMEOUT
  )

  try {
    signal.addEventListener('abort', handleAbort)
    if (signal.aborted) {
      handleAbort()
    }
    const loaded = waitFor(video, 'loadedmetadata', controller.signal)
    video.src = url
    await loaded

    const { videoWidth: width, videoHeight: height, duration } = video
    const seeked = waitFor(video, 'seeked', controller.signal)
    video.currentTime = Number.isFinite(duration) ? Math.min(FRAME_TIME, duration / 2) : 0
    await seeked

    const bitmap = await createImageBitmap(
      video,
      width < height ? { resizeWidth: side, resizeQuality: 'medium' } : { resizeHeight: side, resizeQuality: 'medium' }
    )
    return { bitmap, meta: { width, height, duration } }
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', handleAbort)
    video.removeAttribute('src')
    video.load()
    URL.revokeObjectURL(url)
  }
}
