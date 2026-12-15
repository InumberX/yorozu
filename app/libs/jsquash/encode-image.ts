// jSquash（WASM）で WebP / AVIF に書き出す。画像変換と画像切り抜きの Worker が使う。
// 選んだ形式のエンコーダーだけを、初めて使うときに読み込む（vite.config.ts の worker.format: 'es'）。
// WASM は Vite が静的アセットとして同じオリジンに出力し、Worker のスクリプトには含めない。

export type JsquashFormat = 'webp' | 'avif'

export type JsquashEncodeOptions = {
  format: JsquashFormat
  // 1〜100。lossless のときは使わない
  quality: number
  lossless?: boolean
}

export const JSQUASH_MIME_TYPES: Record<JsquashFormat, string> = {
  webp: 'image/webp',
  avif: 'image/avif',
}

export const encodeWithJsquash = async (
  imageData: ImageData,
  { format, quality, lossless = false }: JsquashEncodeOptions
): Promise<ArrayBuffer> => {
  switch (format) {
    case 'webp': {
      const { default: encodeWebp } = await import('@jsquash/webp/encode')
      return lossless ? encodeWebp(imageData, { lossless: 1, quality: 100 }) : encodeWebp(imageData, { quality })
    }
    case 'avif': {
      const { default: encodeAvif } = await import('@jsquash/avif/encode')
      return lossless ? encodeAvif(imageData, { lossless: true }) : encodeAvif(imageData, { quality })
    }
  }
}
