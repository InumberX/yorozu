import { FREE_INITIAL_SCALE, MIN_FRAME_SIDE } from '~/features/image-crop/consts'
import type { Rect, Rotation, Size } from '~/features/image-crop/types'

// 切り抜き枠の計算。座標と大きさは、すべて回転したあとの画像の上のピクセル（元画像の解像度）で扱う。
// 枠は画像の外に出さない。比率（aspect = 幅 / 高さ）が null のときは比率を固定しない。

export type FrameCorner = 'nw' | 'ne' | 'sw' | 'se'

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

// 90° か 270° 回すと、幅と高さが入れ替わる
export const getRotatedSize = (size: Size, rotation: Rotation): Size =>
  rotation % 180 === 0 ? size : { width: size.height, height: size.width }

// 枠の辺の下限。画像そのものが小さいときは、画像の辺まで下げる
const getMinSide = (bounds: Size) => Math.min(MIN_FRAME_SIDE, bounds.width, bounds.height)

// プレビューの領域に画像を置くときの、画像のピクセルを画面の px にする倍率と、画像の左上の位置。
// 領域より小さい画像は引き伸ばさず、実寸（1 ピクセル = 1px）で中央に置く。
// 引き伸ばすと、出力サイズに足りない画像でも足りているように見えるため
export const getStageLayout = (stage: Size, bounds: Size) => {
  const scale = Math.min(1, stage.width / bounds.width, stage.height / bounds.height)
  return {
    scale,
    offsetX: (stage.width - bounds.width * scale) / 2,
    offsetY: (stage.height - bounds.height * scale) / 2,
  }
}

// 画像に収まるいちばん大きい枠の大きさ
export const getMaxFrameSize = (bounds: Size, aspect: number | null): Size => {
  if (aspect === null) {
    return bounds
  }
  return bounds.width / bounds.height > aspect
    ? { width: bounds.height * aspect, height: bounds.height }
    : { width: bounds.width, height: bounds.width / aspect }
}

// 枠の大きさを、画像に収まるいちばん大きい枠に対する割合で表す（スライダーの値。1 = 100%）
export const getFrameScale = (frame: Rect, bounds: Size): number =>
  frame.width / getMaxFrameSize(bounds, frame.width / frame.height).width

// 枠の辺が MIN_FRAME_SIDE を下回らない、いちばん小さい割合
const getMinScale = (bounds: Size, aspect: number | null): number => {
  const max = getMaxFrameSize(bounds, aspect)
  const minSide = getMinSide(bounds)
  return Math.min(1, Math.max(minSide / max.width, minSide / max.height))
}

// スライダーの下限
export const getMinFrameScale = (frame: Rect, bounds: Size): number => getMinScale(bounds, frame.width / frame.height)

// 枠の比率を、画像の中で短い辺が MIN_FRAME_SIDE を取れる範囲に収める。
// 画像に対して細長すぎる比率（カスタムの 1000:1 など）は、どの大きさでも短い辺が下限を下回るため
export const clampAspect = (aspect: number, bounds: Size): number => {
  const minSide = getMinSide(bounds)
  return clamp(aspect, minSide / bounds.height, bounds.width / minSide)
}

// 枠を画像の中に収める（大きすぎれば縮め、はみ出していれば押し戻す）
export const clampFrame = (frame: Rect, bounds: Size): Rect => {
  const width = Math.min(frame.width, bounds.width)
  const height = Math.min(frame.height, bounds.height)
  return {
    x: clamp(frame.x, 0, bounds.width - width),
    y: clamp(frame.y, 0, bounds.height - height),
    width,
    height,
  }
}

// 中心を保ったまま、枠の大きさを変える
const resizeAroundCenter = (frame: Rect, bounds: Size, size: Size): Rect =>
  clampFrame(
    {
      x: frame.x + (frame.width - size.width) / 2,
      y: frame.y + (frame.height - size.height) / 2,
      ...size,
    },
    bounds
  )

// 読み込んだとき・サイズを選び直したとき・回転したときの枠。中央に置く。
// 比率があれば画像に収まるいちばん大きい枠、なければ画像の 80%（小さい画像では、辺が下限を下回らない大きさ）。
export const createInitialFrame = (bounds: Size, aspect: number | null): Rect => {
  const scale = aspect === null ? Math.max(FREE_INITIAL_SCALE, getMinScale(bounds, null)) : 1
  const max = getMaxFrameSize(bounds, aspect)
  const width = max.width * scale
  const height = max.height * scale
  return {
    x: (bounds.width - width) / 2,
    y: (bounds.height - height) / 2,
    width,
    height,
  }
}

export const centerFrame = (frame: Rect, bounds: Size): Rect => ({
  ...frame,
  x: (bounds.width - frame.width) / 2,
  y: (bounds.height - frame.height) / 2,
})

export const moveFrame = (frame: Rect, bounds: Size, dx: number, dy: number): Rect =>
  clampFrame({ ...frame, x: frame.x + dx, y: frame.y + dy }, bounds)

// スライダーの値（割合）にする。今の縦横比と中心を保つ
export const scaleFrame = (frame: Rect, bounds: Size, scale: number): Rect => {
  const nextScale = clamp(scale, getMinFrameScale(frame, bounds), 1)
  const max = getMaxFrameSize(bounds, frame.width / frame.height)
  return resizeAroundCenter(frame, bounds, { width: max.width * nextScale, height: max.height * nextScale })
}

// 縦横比を変える（出力サイズの幅と高さを両方入れたとき）。割合と中心を保つ。
// 枠が小さいときに細長い比率にすると、短い辺が MIN_FRAME_SIDE を下回ることがあるので、そのときは下限まで広げる
export const reshapeFrame = (frame: Rect, bounds: Size, aspect: number): Rect => {
  const max = getMaxFrameSize(bounds, aspect)
  const scale = clamp(getFrameScale(frame, bounds), getMinScale(bounds, aspect), 1)
  return resizeAroundCenter(frame, bounds, { width: max.width * scale, height: max.height * scale })
}

// 四隅のハンドルをドラッグしたとき。反対側の角を動かさず、ポインターの位置まで広げる・縮める。
export const resizeFrameFromCorner = (
  frame: Rect,
  bounds: Size,
  corner: FrameCorner,
  point: { x: number; y: number },
  aspect: number | null
): Rect => {
  const isLeft = corner === 'nw' || corner === 'sw'
  const isTop = corner === 'nw' || corner === 'ne'
  // 動かさない角
  const anchorX = isLeft ? frame.x + frame.width : frame.x
  const anchorY = isTop ? frame.y + frame.height : frame.y
  // 角からその向きに広げられる大きさ
  const availableWidth = isLeft ? anchorX : bounds.width - anchorX
  const availableHeight = isTop ? anchorY : bounds.height - anchorY
  const minSide = getMinSide(bounds)

  const pointerWidth = isLeft ? anchorX - point.x : point.x - anchorX
  const pointerHeight = isTop ? anchorY - point.y : point.y - anchorY

  let width: number
  let height: number
  if (aspect === null) {
    width = clamp(pointerWidth, minSide, availableWidth)
    height = clamp(pointerHeight, minSide, availableHeight)
  } else {
    // ポインターの縦と横のうち、枠が大きくなる方に合わせる
    const maxWidth = Math.min(availableWidth, availableHeight * aspect)
    const minWidth = Math.min(Math.max(minSide, minSide * aspect), maxWidth)
    width = clamp(Math.max(pointerWidth, pointerHeight * aspect), minWidth, maxWidth)
    height = width / aspect
  }

  return {
    x: isLeft ? anchorX - width : anchorX,
    y: isTop ? anchorY - height : anchorY,
    width,
    height,
  }
}

// キーボードで大きさを変える（Alt + 矢印キー）。中心を保つ。
// 比率を固定しているときは幅を変え、高さを比率から求める。固定していないときは幅と高さを別々に変える。
export const resizeFrameBy = (
  frame: Rect,
  bounds: Size,
  delta: { width: number; height: number },
  aspect: number | null
): Rect => {
  const minSide = getMinSide(bounds)

  if (aspect === null) {
    return resizeAroundCenter(frame, bounds, {
      width: clamp(frame.width + delta.width, minSide, bounds.width),
      height: clamp(frame.height + delta.height, minSide, bounds.height),
    })
  }

  const max = getMaxFrameSize(bounds, aspect)
  const minWidth = Math.min(Math.max(minSide, minSide * aspect), max.width)
  const width = clamp(frame.width + delta.width + delta.height * aspect, minWidth, max.width)
  return resizeAroundCenter(frame, bounds, { width, height: width / aspect })
}
