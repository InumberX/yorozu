export type Size = {
  width: number
  height: number
}

// 切り抜き枠。回転したあとの画像の上の位置と大きさ（元画像のピクセル）
export type Rect = Size & {
  x: number
  y: number
}

export type Rotation = 0 | 90 | 180 | 270

export const CROP_OUTPUT_FORMATS = ['png', 'jpeg', 'webp', 'avif'] as const

export type CropOutputFormat = (typeof CROP_OUTPUT_FORMATS)[number]

// Web Worker への依頼。画像 1 枚を、回転・反転 → 切り抜き → 出力サイズへの縮小（拡大）→ 書き出し の順に処理する
export type CropExportRequest = {
  type: 'export'
  id: string
  file: File
  rotation: Rotation
  flipHorizontal: boolean
  flipVertical: boolean
  frame: Rect
  output: Size
  format: CropOutputFormat
  // 1〜100。PNG では使わない
  quality: number
}

export type CropExportErrorCode = 'DECODE_FAILED' | 'DRAW_FAILED' | 'ENCODE_FAILED'

export type CropExportResponse =
  | { type: 'done'; id: string; blob: Blob }
  | { type: 'error'; id: string; code: CropExportErrorCode; message: string }
