import { formatFileSize } from '~/utils/file'

// 画像変換の上限。Worker からも読むため、スキーマ（zod）とは分けて置く。

// 1 ファイルの上限。大きすぎる画像は、変換の途中でメモリが足りなくなるため。
export const MAX_FILE_SIZE = 20 * 1024 * 1024
export const MAX_FILE_SIZE_LABEL = formatFileSize(MAX_FILE_SIZE)

// 1 辺の上限（px）。WebP はこれより長い辺を書き出せない（libwebp の WEBP_MAX_DIMENSION）。
// 出力形式で上限を変えると、形式を切り替えたときに通っていた画像が落ちるため、AVIF にも同じ値を使う。
export const MAX_SIDE = 16383

// 画素数の上限。圧縮のきく PNG は 20MB 以内でも画素数が大きくなりうる。
// 展開した画像は 1 画素 4 バイトで、bitmap・キャンバス・ImageData・WASM のメモリに写すため、ここで止める。
export const MAX_MEGAPIXELS = 100
export const MAX_PIXELS = MAX_MEGAPIXELS * 1_000_000

// 大きさ（px）が上限の内にあるか。大きさは見本を作るときにわかり、スキーマで確かめる。
// 見本を作れず大きさがわからなかったものは、Worker で展開したあとに確かめる。
export const isWithinImageSizeLimit = ({ width, height }: { width: number; height: number }) =>
  width <= MAX_SIDE && height <= MAX_SIDE && width * height <= MAX_PIXELS
