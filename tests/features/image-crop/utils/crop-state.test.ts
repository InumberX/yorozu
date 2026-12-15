import { describe, expect, test } from 'vitest'

import {
  cropReducer,
  type CropAction,
  type CropState,
  getOutputSize,
  getOutputSizeError,
  getUpscalePercent,
  INITIAL_CROP_STATE,
} from '~/features/image-crop/utils/crop-state'

const run = (actions: CropAction[], state: CropState = INITIAL_CROP_STATE) => actions.reduce(cropReducer, state)
const loaded = run([{ type: 'loadImage', size: { width: 3000, height: 2000 } }])
const free = run([{ type: 'select', selection: { kind: 'ratio', id: 'free' } }], loaded)

describe('crop-state', () => {
  test('初めは OGP を選び、読み込むと OGP の比率で最大の枠を中央に置く', () => {
    expect(INITIAL_CROP_STATE.selection).toEqual({ kind: 'preset', id: 'ogp' })
    expect(loaded.frame).toEqual({ x: 0, y: 212.5, width: 3000, height: 1575 })
    expect(getOutputSize(loaded)).toEqual({ width: 1200, height: 630, source: 'preset' })
  })

  test('比率を選ぶと、出力サイズは切り抜いた範囲のピクセル数になる', () => {
    const state = run([{ type: 'select', selection: { kind: 'ratio', id: '1:1' } }], loaded)
    expect(getOutputSize(state)).toEqual({ width: 2000, height: 2000, source: 'crop' })
  })

  test('カスタムの比率は 21:9 から始まり、入力した比率で枠を置き直す', () => {
    const custom = run([{ type: 'select', selection: { kind: 'ratio', id: 'custom' } }], loaded)
    expect(custom.frame?.width).toBe(3000)
    expect(custom.frame?.height).toBeCloseTo(3000 / (21 / 9))
    const square = run([{ type: 'setCustomRatio', axis: 'width', value: '9' }], custom)
    expect(square.frame).toMatchObject({ width: 2000, height: 2000 })
    // 画像に対して細長すぎる比率でも、枠の短い辺は 16px を取る
    const thin = run(
      [
        { type: 'setCustomRatio', axis: 'width', value: '1000' },
        { type: 'setCustomRatio', axis: 'height', value: '1' },
      ],
      custom
    )
    expect(thin.frame).toMatchObject({ width: 3000, height: 16 })
    // 出力サイズも寄せた比率になり、片方を入れても枠と合う
    expect(getOutputSize(thin)).toEqual({ width: 3000, height: 16, source: 'crop' })
    expect(getOutputSize(run([{ type: 'setOutput', axis: 'width', value: 1500 }], thin))).toEqual({
      width: 1500,
      height: 8,
      source: 'manual',
    })
  })

  test('比率を固定しているときは、入れた方からもう一方を求める', () => {
    const state = run([{ type: 'setOutput', axis: 'width', value: 600 }], loaded)
    expect(getOutputSize(state)).toEqual({ width: 600, height: 315, source: 'manual' })
    // もう一方を入れ直したら、前の入力は捨てる
    const next = run([{ type: 'setOutput', axis: 'height', value: 100 }], state)
    expect(getOutputSize(next)).toEqual({ width: 190, height: 100, source: 'manual' })
  })

  describe('自由', () => {
    test('枠を動かしたり大きさを変えたりすると、出力サイズは切り抜いたサイズになる', () => {
      expect(getOutputSize(free)).toEqual({ width: 2400, height: 1600, source: 'crop' })
      const state = run([{ type: 'setFrame', frame: { x: 0, y: 0, width: 1000, height: 500 } }], free)
      expect(getOutputSize(state)).toEqual({ width: 1000, height: 500, source: 'crop' })
    })

    test('片方だけ入れると、もう一方は今の枠の比率から求める', () => {
      const state = run([{ type: 'setOutput', axis: 'width', value: 1200 }], free)
      expect(getOutputSize(state)).toEqual({ width: 1200, height: 800, source: 'manual' })
      expect(state.frame).toEqual(free.frame)
    })

    test('両方入れると、枠がその比率になり、そのあと大きさを変えても入れたサイズを保つ', () => {
      const state = run(
        [
          { type: 'setOutput', axis: 'width', value: 800 },
          { type: 'setOutput', axis: 'height', value: 800 },
        ],
        free
      )
      expect(state.frame?.width).toBeCloseTo(state.frame?.height ?? 0)
      const scaled = run([{ type: 'scaleFrame', scale: 0.5 }], state)
      expect(scaled.frame).toMatchObject({ width: 1000, height: 1000 })
      expect(getOutputSize(scaled)).toEqual({ width: 800, height: 800, source: 'manual' })
      // 回転しても入れた比率を保つ
      const rotated = run([{ type: 'rotate', direction: 'right' }], scaled)
      expect(rotated.frame).toMatchObject({ width: 2000, height: 2000 })
    })

    test('入れている途中の書き出せない値では、枠の形を変えない', () => {
      const state = run(
        [
          { type: 'setOutput', axis: 'height', value: 400 },
          { type: 'setOutput', axis: 'width', value: 0 },
        ],
        free
      )
      expect(state.frame).toEqual(free.frame)
      const tooWide = run([{ type: 'setOutput', axis: 'width', value: 9000 }], state)
      expect(tooWide.frame).toEqual(free.frame)
      // 回転しても、書き出せない値の比率では置き直さない（自由の初めの枠になる）
      const rotated = run([{ type: 'rotate', direction: 'right' }], tooWide)
      expect(rotated.frame).toEqual({ x: 200, y: 300, width: 1600, height: 2400 })
    })

    test('サイズを選び直すと、手入力した値を捨てる', () => {
      const state = run(
        [
          { type: 'setOutput', axis: 'width', value: 800 },
          { type: 'select', selection: { kind: 'ratio', id: 'free' } },
        ],
        free
      )
      expect(state.manualOutput).toBe(null)
      expect(getOutputSize(state)?.source).toBe('crop')
    })
  })

  test('回転すると向きに合わせて枠を置き直し、反転では枠を動かさない', () => {
    const rotated = run([{ type: 'rotate', direction: 'left' }], loaded)
    expect(rotated.rotation).toBe(270)
    expect(rotated.frame).toMatchObject({ x: 0, width: 2000 })
    const flipped = run([{ type: 'flip', axis: 'vertical' }], rotated)
    expect(flipped.flipVertical).toBe(true)
    expect(flipped.frame).toEqual(rotated.frame)
  })

  test('画像を外すと、回転・反転・枠・手入力を元に戻す', () => {
    const state = run(
      [
        { type: 'rotate', direction: 'right' },
        { type: 'flip', axis: 'horizontal' },
        { type: 'setOutput', axis: 'width', value: 500 },
        { type: 'clearImage' },
      ],
      loaded
    )
    expect(state).toMatchObject({
      image: null,
      frame: null,
      rotation: 0,
      flipHorizontal: false,
      manualOutput: null,
    })
  })

  test('出力サイズは 1〜8192px、面積は 4096 × 4096 まで。範囲外を先に出す', () => {
    expect(getOutputSizeError({ width: 4096, height: 4096 })).toBe(null)
    expect(getOutputSizeError({ width: 8192, height: 2048 })).toBe(null)
    expect(getOutputSizeError({ width: 8192, height: 2049 })).toBe('area')
    expect(getOutputSizeError({ width: 8193, height: 1 })).toBe('range')
    expect(getOutputSizeError({ width: 0, height: 100 })).toBe('range')
    expect(getOutputSizeError({ width: Number.NaN, height: 100 })).toBe('range')
    expect(getOutputSizeError({ width: 9000, height: 9000 })).toBe('range')
  })

  describe('拡大して書き出すときの倍率', () => {
    const upscaleOf = (state: CropState) => {
      const output = getOutputSize(state)
      return state.frame && output ? getUpscalePercent(state.frame, output) : null
    }

    test('プリセットより小さい画像では、切り抜く範囲から出力サイズへの倍率を返す', () => {
      // 600 × 300px の画像で OGP（1200 × 630）: 枠は 571.4 × 300、拡大は 210%
      const small = run([{ type: 'loadImage', size: { width: 600, height: 300 } }])
      expect(upscaleOf(small)).toBe(210)
    })

    test('切り抜く範囲が出力サイズ以上なら null', () => {
      expect(upscaleOf(loaded)).toBeNull()
      // 比率で選んだときは、出力サイズが切り抜いたサイズなので拡大しない
      expect(upscaleOf(run([{ type: 'select', selection: { kind: 'ratio', id: '1:1' } }], loaded))).toBeNull()
    })

    test('手で入れた出力サイズが切り抜く範囲より大きければ、その倍率を返す', () => {
      const square = run([{ type: 'select', selection: { kind: 'ratio', id: '1:1' } }], loaded)
      expect(upscaleOf(run([{ type: 'setOutput', axis: 'width', value: 3000 }], square))).toBe(150)
    })

    test('書き出せない出力サイズでは null', () => {
      expect(upscaleOf(run([{ type: 'setOutput', axis: 'width', value: 9000 }], loaded))).toBeNull()
    })
  })
})
