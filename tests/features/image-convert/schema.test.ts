import { describe, expect, test } from 'vitest'

import { testI18n } from '../../test-utils'

import { LANG } from '~/config/consts'
import { MAX_FILE_SIZE, MAX_FILE_SIZE_LABEL, MAX_PIXELS, MAX_SIDE } from '~/features/image-convert/limits'
import { createImageConvertSchema } from '~/features/image-convert/schema'

// 見本から大きさがわかった画像（ファイル名で引く）。ないものは、まだわからない
const sizes = new Map<string, { width: number; height: number }>([
  ['side.png', { width: MAX_SIDE, height: 1000 }],
  ['wide.png', { width: MAX_SIDE + 1, height: 100 }],
  ['tall.png', { width: 100, height: MAX_SIDE + 1 }],
  ['pixels.png', { width: 10000, height: MAX_PIXELS / 10000 }],
  ['many.png', { width: 10001, height: MAX_PIXELS / 10000 }],
])

const schema = createImageConvertSchema(testI18n.getFixedT(LANG.JA, 'pages/YZ20_100'), (file) => sizes.get(file.name))

const createFile = (size: number, type = 'image/png', name = 'a.png') =>
  new File([new Uint8Array(size)], name, { type, lastModified: 1 })

const parse = (files: File[]) => schema.safeParse({ files, format: 'webp', quality: 80 })

describe('createImageConvertSchema', () => {
  test('1 ファイルの上限は 20MB', () => {
    expect(MAX_FILE_SIZE_LABEL).toBe('20MB')
    expect(parse([createFile(MAX_FILE_SIZE)]).success).toBe(true)
  })

  test('上限を超えるファイルは、上限を添えたエラーにする', () => {
    const result = parse([createFile(MAX_FILE_SIZE + 1)])
    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.path).toEqual(['files', 0])
    expect(result.error?.issues[0]?.message).toBe('1ファイル 20MB までです。')
  })

  test('PNG・JPEG 以外と、ファイルなしはエラーにする', () => {
    expect(parse([createFile(10, 'image/gif')]).error?.issues[0]?.message).toBe(
      'PNG か JPEG のファイルを読み込んでください。'
    )
    expect(parse([]).error?.issues[0]?.message).toBe('ファイルを読み込んでください。')
  })

  test('種類がわからないファイルは、拡張子で判断する', () => {
    expect(parse([createFile(10, '', 'a.jpeg')]).success).toBe(true)
    expect(parse([createFile(10, '', 'a.gif')]).success).toBe(false)
  })

  test('1 辺 16383px・100 メガピクセルまでの画像と、大きさがまだわからない画像は通す', () => {
    expect(parse([createFile(10, 'image/png', 'side.png')]).success).toBe(true)
    expect(parse([createFile(10, 'image/png', 'pixels.png')]).success).toBe(true)
    expect(parse([createFile(10, 'image/png', 'unknown.png')]).success).toBe(true)
  })

  test('1 辺か画素数が上限を超える画像は、上限を添えたエラーにする', () => {
    for (const name of ['wide.png', 'tall.png', 'many.png']) {
      const result = parse([createFile(10, 'image/png', 'side.png'), createFile(10, 'image/png', name)])
      expect(result.success).toBe(false)
      expect(result.error?.issues[0]?.path).toEqual(['files', 1])
      expect(result.error?.issues[0]?.message).toBe('1辺 16383px・100メガピクセル までです。')
    }
  })
})
