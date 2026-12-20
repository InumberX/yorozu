import { isWithinImageSizeLimit } from '~/features/image-convert/limits'
import type { ImageConvertRequest, ImageConvertResponse } from '~/features/image-convert/types'
import { encodeWithJsquash, JSQUASH_MIME_TYPES } from '~/libs/jsquash/encode-image'

// DedicatedWorkerGlobalScope を webworker lib 無しで扱うための最小の型付け。
// （tsconfig の lib は DOM 前提のため、self を直接使わず globalThis 経由で受ける）
const ctx = globalThis as unknown as {
  onmessage: ((event: MessageEvent<ImageConvertRequest>) => void) | null
  postMessage: (message: ImageConvertResponse) => void
}

const post = (message: ImageConvertResponse) => {
  ctx.postMessage(message)
}

// 読み込み（デコード）はブラウザに任せる。PNG / JPEG はどのブラウザも読め、EXIF の向きも反映される。
// 画像は bitmap・キャンバス・ImageData のそれぞれが「幅×高さ×4 バイト」を持つ。
// 3 つが同時に残らないよう、描いたらすぐに bitmap を閉じ、取り出したらキャンバスを 0×0 にして手放す。
// 上限を超える画像は、キャンバスを作る前に閉じて TooLargeError にする（キャンバスと ImageData の分のメモリを使わない）。
class TooLargeError extends Error {}

const decode = async (file: File): Promise<ImageData> => {
  const bitmap = await createImageBitmap(file)
  const { width, height } = bitmap
  if (!isWithinImageSizeLimit({ width, height })) {
    bitmap.close()
    throw new TooLargeError(`${width}x${height} exceeds the limit`)
  }
  const canvas = new OffscreenCanvas(width, height)

  try {
    const context = canvas.getContext('2d')
    if (!context) {
      throw new Error('OffscreenCanvas 2d context is not available')
    }
    context.drawImage(bitmap, 0, 0)
    bitmap.close()
    return context.getImageData(0, 0, width, height)
  } finally {
    // close は 2 回呼んでも害がない（描く前に失敗したときのため）
    bitmap.close()
    canvas.width = 0
    canvas.height = 0
  }
}

ctx.onmessage = async (event) => {
  const data = event.data

  if (data.type !== 'convert') {
    return
  }

  const { id, file, options } = data

  post({ type: 'progress', id, progress: 5 })

  let imageData: ImageData
  try {
    imageData = await decode(file)
  } catch (error) {
    post({
      type: 'error',
      id,
      code: error instanceof TooLargeError ? 'TOO_LARGE' : 'DECODE_FAILED',
      message: String(error),
    })
    return
  }

  post({ type: 'progress', id, progress: 30 })

  try {
    // 書き出しは jSquash（WASM）。画像切り抜きと同じエンコーダーを使う
    const buffer = await encodeWithJsquash(imageData, options)
    post({ type: 'done', id, blob: new Blob([buffer], { type: JSQUASH_MIME_TYPES[options.format] }) })
  } catch (error) {
    post({ type: 'error', id, code: 'ENCODE_FAILED', message: String(error) })
  }
}
