import { describe, expect, test } from 'vitest'

import {
  centerFrame,
  clampAspect,
  clampFrame,
  createInitialFrame,
  getFrameScale,
  getMaxFrameSize,
  getMinFrameScale,
  getRotatedSize,
  moveFrame,
  reshapeFrame,
  resizeFrameBy,
  resizeFrameFromCorner,
  scaleFrame,
} from '~/features/image-crop/utils/crop-geometry'

const BOUNDS = { width: 3000, height: 2000 }

describe('crop-geometry', () => {
  test('90° と 270° の回転では幅と高さが入れ替わる', () => {
    expect(getRotatedSize(BOUNDS, 0)).toEqual(BOUNDS)
    expect(getRotatedSize(BOUNDS, 90)).toEqual({ width: 2000, height: 3000 })
    expect(getRotatedSize(BOUNDS, 180)).toEqual(BOUNDS)
    expect(getRotatedSize(BOUNDS, 270)).toEqual({ width: 2000, height: 3000 })
  })

  test('比率があれば画像に収まるいちばん大きい枠、自由なら画像の大きさ', () => {
    expect(getMaxFrameSize(BOUNDS, 1)).toEqual({ width: 2000, height: 2000 })
    expect(getMaxFrameSize(BOUNDS, 3)).toEqual({ width: 3000, height: 1000 })
    expect(getMaxFrameSize(BOUNDS, null)).toEqual(BOUNDS)
  })

  test('初めの枠は中央に置き、比率があれば最大、自由なら 80%', () => {
    expect(createInitialFrame(BOUNDS, 1)).toEqual({ x: 500, y: 0, width: 2000, height: 2000 })
    expect(createInitialFrame(BOUNDS, null)).toEqual({ x: 300, y: 200, width: 2400, height: 1600 })
  })

  test('小さい画像では、自由の初めの枠も辺が 16px を下回らない', () => {
    expect(createInitialFrame({ width: 18, height: 18 }, null)).toMatchObject({ width: 16, height: 16 })
  })

  test('細長すぎる比率は、短い辺が 1px を取れる比率まで寄せる', () => {
    expect(clampAspect(10000, BOUNDS)).toBe(3000)
    expect(clampAspect(1 / 10000, BOUNDS)).toBe(1 / 2000)
    expect(clampAspect(1000, BOUNDS)).toBe(1000)
    expect(clampAspect(2, BOUNDS)).toBe(2)
  })

  test('小さい画像でも、比率は寄せずに画像に収まるいちばん大きい枠にする', () => {
    const small = { width: 20, height: 20 }
    expect(clampAspect(1200 / 630, small)).toBe(1200 / 630)
    expect(createInitialFrame(small, clampAspect(1200 / 630, small))).toMatchObject({
      width: 20,
      height: 20 / (1200 / 630),
    })
  })

  test('枠は画像の外に出ない', () => {
    const frame = { x: 0, y: 0, width: 1000, height: 1000 }
    expect(moveFrame(frame, BOUNDS, -50, 5000)).toEqual({ x: 0, y: 1000, width: 1000, height: 1000 })
    expect(clampFrame({ x: 2500, y: -10, width: 4000, height: 500 }, BOUNDS)).toEqual({
      x: 0,
      y: 0,
      width: 3000,
      height: 500,
    })
    expect(centerFrame(frame, BOUNDS)).toEqual({ x: 1000, y: 500, width: 1000, height: 1000 })
  })

  test('スライダーの値は、いちばん大きい枠に対する割合。下限は辺が 16px になる割合', () => {
    const frame = { x: 0, y: 0, width: 1000, height: 1000 }
    expect(getFrameScale(frame, BOUNDS)).toBe(0.5)
    expect(getMinFrameScale(frame, BOUNDS)).toBe(16 / 2000)
  })

  test('スライダーで大きさを変えると、縦横比と中心を保つ', () => {
    const frame = { x: 1000, y: 500, width: 1000, height: 1000 }
    expect(scaleFrame(frame, BOUNDS, 0.25)).toEqual({ x: 1250, y: 750, width: 500, height: 500 })
    // 画像からはみ出す位置では、中に収まるよう押し戻す
    expect(scaleFrame({ ...frame, x: 2000, y: 1000 }, BOUNDS, 1)).toEqual({
      x: 1000,
      y: 0,
      width: 2000,
      height: 2000,
    })
    // 下限より小さくはしない
    expect(scaleFrame(frame, BOUNDS, 0).width).toBe(16)
  })

  test('縦横比を変えても、割合と中心を保つ', () => {
    const frame = { x: 1000, y: 500, width: 1000, height: 1000 }
    expect(reshapeFrame(frame, BOUNDS, 2)).toEqual({ x: 750, y: 625, width: 1500, height: 750 })
    // 細長い比でも、短い辺は 16px を下回らない
    expect(reshapeFrame({ x: 1000, y: 500, width: 100, height: 100 }, BOUNDS, 8 / 400)).toMatchObject({
      width: 16,
      height: 800,
    })
  })

  test('四隅のハンドルでは反対側の角を動かさない', () => {
    const frame = { x: 1000, y: 500, width: 1000, height: 1000 }
    // 自由: 縦と横を別々に
    expect(resizeFrameFromCorner(frame, BOUNDS, 'se', { x: 2500, y: 1200 }, null)).toEqual({
      x: 1000,
      y: 500,
      width: 1500,
      height: 700,
    })
    // 比率あり: 大きくなる方に合わせ、画像の中に収める（右下の角から上には 1500px しかない）
    expect(resizeFrameFromCorner(frame, BOUNDS, 'nw', { x: 0, y: 1000 }, 1)).toEqual({
      x: 500,
      y: 0,
      width: 1500,
      height: 1500,
    })
    // 辺は 16px を下回らない
    expect(resizeFrameFromCorner(frame, BOUNDS, 'se', { x: 0, y: 0 }, null)).toMatchObject({ width: 16, height: 16 })
  })

  test('キーボードでは中心を保って大きさを変え、比率があれば比率を保つ', () => {
    const frame = { x: 1000, y: 500, width: 1000, height: 1000 }
    expect(resizeFrameBy(frame, BOUNDS, { width: 100, height: 0 }, null)).toEqual({
      x: 950,
      y: 500,
      width: 1100,
      height: 1000,
    })
    expect(resizeFrameBy(frame, BOUNDS, { width: 0, height: -200 }, 1)).toEqual({
      x: 1100,
      y: 600,
      width: 800,
      height: 800,
    })
  })
})
