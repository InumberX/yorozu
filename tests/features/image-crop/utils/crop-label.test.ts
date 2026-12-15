import { describe, expect, test } from 'vitest'

import { testI18n } from '../../../test-utils'

import { LANG } from '~/config/consts'
import { toCropFileName, toCropSummary, toTransformNote } from '~/features/image-crop/utils/crop-label'

const ja = testI18n.getFixedT(LANG.JA, 'pages/YZ40_100')
const en = testI18n.getFixedT(LANG.EN, 'pages/YZ40_100')
const SIZE = { width: 1200, height: 630 }

describe('crop-label', () => {
  test('ファイル名は元の拡張子を外して、大きさと新しい拡張子を付ける', () => {
    expect(toCropFileName('hero-photo-01.png', SIZE, 'webp')).toBe('hero-photo-01-1200x630.webp')
    expect(toCropFileName('a.b.png', SIZE, 'jpeg')).toBe('a.b-1200x630.jpg')
    expect(toCropFileName('noext', SIZE, 'png')).toBe('noext-1200x630.png')
    expect(toCropFileName('.png', SIZE, 'avif')).toBe('.png-1200x630.avif')
  })

  test('ファイル名に使えない文字は _ にし、空なら image にする', () => {
    expect(toCropFileName('a/b:c*?.png', SIZE, 'png')).toBe('a_b_c__-1200x630.png')
    expect(toCropFileName(' .png', SIZE, 'png')).toBe('image-1200x630.png')
  })

  test('要約は PNG では品質を出さない', () => {
    expect(toCropSummary(ja, { size: SIZE, format: 'webp', quality: 85 })).toBe('1200 × 630 px / WebP / 品質 85')
    expect(toCropSummary(ja, { size: SIZE, format: 'png', quality: 85 })).toBe('1200 × 630 px / PNG')
    expect(toCropSummary(en, { size: SIZE, format: 'avif', quality: 60 })).toBe('1200 × 630 px / AVIF / Quality 60')
  })

  test('回転・反転の状態を、していないものは出さずに並べる', () => {
    const none = { rotation: 0, flipHorizontal: false, flipVertical: false } as const
    expect(toTransformNote(ja, none)).toBe('')
    expect(toTransformNote(ja, { ...none, rotation: 90, flipHorizontal: true })).toBe('回転 90° / 反転 左右。')
    expect(toTransformNote(ja, { ...none, flipHorizontal: true, flipVertical: true })).toBe('反転 左右・上下。')
    expect(toTransformNote(ja, { ...none, rotation: 180 })).toBe('回転 180°。')
    expect(toTransformNote(en, { rotation: 270, flipHorizontal: true, flipVertical: true })).toBe(
      'Rotated 270° / Flipped horizontally and vertically. '
    )
  })
})
