import { formatFileSize, toAcceptAttribute } from '~/utils/file'

// 読み込める画像。input の accept と、ドロップされたファイルの判定に使う
export const CROP_ACCEPT_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/gif'] as const
export const CROP_ACCEPT = toAcceptAttribute(CROP_ACCEPT_TYPES)

export const MAX_FILE_SIZE = 50 * 1024 * 1024
export const MAX_FILE_SIZE_LABEL = formatFileSize(MAX_FILE_SIZE)

// 出力サイズの上限。1 辺と面積の両方で確かめる。
// 面積は iOS Safari のキャンバスの上限（4096 × 4096）に合わせる。これを超えると書き出しで描けない。
export const MAX_OUTPUT_SIDE = 8192
export const MAX_OUTPUT_AREA = 4096 * 4096

// 切り抜き枠の最小の辺（元画像のピクセル）
export const MIN_FRAME_SIDE = 16

// 比率を固定しない（自由）ときの、枠の初めの大きさ（画像に対する割合）
export const FREE_INITIAL_SCALE = 0.8

// プレビューに描く画像の長い辺（px）。元画像を大きいまま持たないよう、ここまで縮める
export const PREVIEW_MAX_SIDE = 2048

// 枠をキーボードで動かす量（画面の px）。Shift を押しているときは大きく動かす
export const KEYBOARD_STEP = 1
export const KEYBOARD_STEP_LARGE = 10

export const DEFAULT_QUALITY = 85
