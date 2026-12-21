import { describe, expect, test } from 'vitest'

import {
  formatFileSize,
  getFileType,
  isAcceptedFile,
  isFileTypeOf,
  isSameFile,
  mergeFiles,
  toAcceptAttribute,
} from '~/utils/file'

const createFile = (name: string, type: string, lastModified = 1) => new File(['x'], name, { type, lastModified })

describe('getFileType', () => {
  test('ブラウザが判断した種類を返す', () => {
    expect(getFileType(createFile('a.png', 'image/png'))).toBe('image/png')
    expect(getFileType(createFile('a.png', 'IMAGE/PNG'))).toBe('image/png')
  })

  test('種類がわからないときは、拡張子から求める', () => {
    expect(getFileType(createFile('a.MOV', ''))).toBe('video/quicktime')
    expect(getFileType(createFile('a.jpg', 'application/octet-stream'))).toBe('image/jpeg')
    expect(getFileType(createFile('a.txt', ''))).toBe('')
    expect(getFileType(createFile('mov', ''))).toBe('')
    expect(getFileType(createFile('a.constructor', ''))).toBe('')
  })
})

describe('isFileTypeOf', () => {
  test('種類が一覧のどれかに当たるかを、拡張子も使って判定する', () => {
    expect(isFileTypeOf(createFile('a.mov', 'video/quicktime'), ['video/mp4', 'video/quicktime'])).toBe(true)
    expect(isFileTypeOf(createFile('a.mov', ''), ['video/mp4', 'video/quicktime'])).toBe(true)
    expect(isFileTypeOf(createFile('a.webm', 'video/webm'), ['video/mp4', 'video/quicktime'])).toBe(false)
  })
})

describe('toAcceptAttribute', () => {
  test('種類に、対応する拡張子を足す', () => {
    expect(toAcceptAttribute(['video/mp4', 'video/quicktime'])).toBe('video/mp4,video/quicktime,.mov,.mp4')
    expect(toAcceptAttribute(['image/png', 'image/jpeg'])).toBe('image/png,image/jpeg,.jpeg,.jpg,.png')
  })
})

describe('isAcceptedFile', () => {
  test('MIME タイプで判定する', () => {
    expect(isAcceptedFile(createFile('a.png', 'image/png'), 'image/png,image/jpeg')).toBe(true)
    expect(isAcceptedFile(createFile('a.gif', 'image/gif'), 'image/png,image/jpeg')).toBe(false)
  })

  test('「image/*」のような書き方と、拡張子で判定する', () => {
    expect(isAcceptedFile(createFile('a.gif', 'image/gif'), 'image/*')).toBe(true)
    expect(isAcceptedFile(createFile('A.JPG', ''), '.jpg')).toBe(true)
    expect(isAcceptedFile(createFile('a.txt', ''), 'image/*')).toBe(false)
  })

  test('種類がわからないファイルは、拡張子から求めた種類で判定する', () => {
    expect(isAcceptedFile(createFile('a.mov', ''), 'video/mp4,video/quicktime')).toBe(true)
    expect(isAcceptedFile(createFile('a.webm', ''), 'video/mp4,video/quicktime')).toBe(false)
  })

  test('accept が空なら、どのファイルも通す', () => {
    expect(isAcceptedFile(createFile('a.txt', 'text/plain'), '')).toBe(true)
  })
})

describe('mergeFiles', () => {
  test('同じファイル（名前・大きさ・更新日時が同じ）は足さない', () => {
    const a = createFile('a.png', 'image/png')
    const b = createFile('b.png', 'image/png')
    const aAgain = createFile('a.png', 'image/png')
    const aNewer = createFile('a.png', 'image/png', 2)

    expect(isSameFile(a, aAgain)).toBe(true)
    expect(mergeFiles([a], [aAgain, b, aNewer])).toEqual([a, b, aNewer])
  })
})

describe('formatFileSize', () => {
  test('単位を切り替え、100 未満は小数第 1 位まで出す', () => {
    expect(formatFileSize(512)).toBe('512B')
    expect(formatFileSize(1536)).toBe('1.5KB')
    expect(formatFileSize(4.2 * 1024 * 1024)).toBe('4.2MB')
    expect(formatFileSize(512 * 1024)).toBe('512KB')
  })
})
