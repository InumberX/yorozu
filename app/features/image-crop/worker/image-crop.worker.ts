import { MAX_OUTPUT_AREA } from '~/features/image-crop/consts'
import type { CropExportRequest, CropExportResponse, Size } from '~/features/image-crop/types'
import { getRotatedSize } from '~/features/image-crop/utils/crop-geometry'
import { getResizeSteps } from '~/features/image-crop/utils/resize-steps'
import { encodeWithJsquash, JSQUASH_MIME_TYPES } from '~/libs/jsquash/encode-image'

// 画像を 1 枚、回転・反転 → 切り抜き → 出力サイズへの縮小（拡大）→ 書き出し の順に処理する。
// キャンバスで描き直すので、EXIF などのメタデータは書き出したファイルに含まれない。

// DedicatedWorkerGlobalScope を webworker lib 無しで扱うための最小の型付け（画像変換の Worker と同じ）
const ctx = globalThis as unknown as {
  onmessage: ((event: MessageEvent<CropExportRequest>) => void) | null
  postMessage: (message: CropExportResponse) => void
}

const post = (message: CropExportResponse) => {
  ctx.postMessage(message)
}

const createContext = (size: Size) => {
  const canvas = new OffscreenCanvas(size.width, size.height)
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('OffscreenCanvas 2d context is not available')
  }
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  return { canvas, context }
}

// キャンバスを 0×0 にして、持っていたメモリを手放す
const release = (canvas: OffscreenCanvas) => {
  canvas.width = 0
  canvas.height = 0
}

// 回転・反転した画像から枠の範囲を切り抜き、出力サイズのキャンバスにする。
// 最初のキャンバスに、元画像を回転・反転・切り抜きしながら描き、そこから半分ずつ縮める。
const draw = (bitmap: ImageBitmap, request: CropExportRequest): OffscreenCanvas => {
  const { rotation, flipHorizontal, flipVertical, frame, output, format } = request
  const rotated = getRotatedSize({ width: bitmap.width, height: bitmap.height }, rotation)
  const steps = getResizeSteps(frame, output, MAX_OUTPUT_AREA)
  // JPEG は透過を持てないので、白で塗ってから描く（塗らないと透過した部分が黒になる）
  const fillWhite = (context: OffscreenCanvasRenderingContext2D, size: Size) => {
    if (format === 'jpeg') {
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, size.width, size.height)
    }
  }

  const [first, ...rest] = steps
  if (!first) {
    throw new Error('no resize step')
  }

  const firstStep = createContext(first)
  if (rest.length === 0) {
    fillWhite(firstStep.context, first)
  }
  // 変換は後に書いたものから先に効く: 画像の中心を原点に置く → 回転 → 反転 → 回転した画像の左上を原点に戻す
  // → 枠の左上を原点にする → 枠の大きさを最初のキャンバスの大きさに合わせる
  firstStep.context.scale(first.width / frame.width, first.height / frame.height)
  firstStep.context.translate(-frame.x, -frame.y)
  firstStep.context.translate(rotated.width / 2, rotated.height / 2)
  firstStep.context.scale(flipHorizontal ? -1 : 1, flipVertical ? -1 : 1)
  firstStep.context.rotate((rotation * Math.PI) / 180)
  firstStep.context.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2)

  let current = firstStep.canvas
  for (const [index, size] of rest.entries()) {
    const next = createContext(size)
    if (index === rest.length - 1) {
      fillWhite(next.context, size)
    }
    next.context.drawImage(current, 0, 0, size.width, size.height)
    release(current)
    current = next.canvas
  }

  return current
}

const encode = async (canvas: OffscreenCanvas, request: CropExportRequest): Promise<Blob> => {
  const { format, quality } = request

  switch (format) {
    // PNG と JPEG はブラウザのキャンバスで書き出す
    case 'png':
      return canvas.convertToBlob({ type: 'image/png' })
    case 'jpeg':
      return canvas.convertToBlob({ type: 'image/jpeg', quality: quality / 100 })
    // WebP と AVIF は画像変換と同じ jSquash で書き出す
    case 'webp':
    case 'avif': {
      const context = canvas.getContext('2d')
      if (!context) {
        throw new Error('OffscreenCanvas 2d context is not available')
      }
      const imageData = context.getImageData(0, 0, canvas.width, canvas.height)
      const buffer = await encodeWithJsquash(imageData, { format, quality })
      return new Blob([buffer], { type: JSQUASH_MIME_TYPES[format] })
    }
  }
}

ctx.onmessage = async (event) => {
  const request = event.data
  if (request.type !== 'export') {
    return
  }
  const { id } = request

  // EXIF の向きを反映して読む（プレビューと同じ向きにする）。GIF アニメーションは最初のコマになる
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(request.file, { imageOrientation: 'from-image' })
  } catch (error) {
    post({ type: 'error', id, code: 'DECODE_FAILED', message: String(error) })
    return
  }

  let canvas: OffscreenCanvas
  try {
    canvas = draw(bitmap, request)
  } catch (error) {
    post({ type: 'error', id, code: 'DRAW_FAILED', message: String(error) })
    return
  } finally {
    bitmap.close()
  }

  try {
    const blob = await encode(canvas, request)
    post({ type: 'done', id, blob })
  } catch (error) {
    post({ type: 'error', id, code: 'ENCODE_FAILED', message: String(error) })
  } finally {
    release(canvas)
  }
}
