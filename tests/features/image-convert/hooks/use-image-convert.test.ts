import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import type { ImageConvertOptions, ImageConvertRequest, ImageConvertResponse } from '~/features/image-convert/types'

const { sendToolResultMock } = vi.hoisted(() => ({ sendToolResultMock: vi.fn() }))
vi.mock('~/features/analytics/utils/tool-event.client', () => ({ sendToolResult: sendToolResultMock }))

import { useImageConvert } from '~/features/image-convert/hooks/use-image-convert'

// jsdom に Worker はないため置き換える。名前に bad が付くファイルだけ失敗させる。
class FakeWorker {
  onmessage: ((event: MessageEvent<ImageConvertResponse>) => void) | null = null
  terminate() {}
  postMessage({ id, file }: ImageConvertRequest) {
    const data: ImageConvertResponse = file.name.startsWith('bad')
      ? { type: 'error', id, code: 'DECODE_FAILED', message: file.name }
      : { type: 'done', id, blob: new Blob(['ok']) }
    queueMicrotask(() => this.onmessage?.({ data } as MessageEvent<ImageConvertResponse>))
  }
}

const OPTIONS: ImageConvertOptions = { format: 'avif', quality: 60, lossless: false }

beforeEach(() => {
  vi.stubGlobal('Worker', FakeWorker)
  // jsdom の URL には createObjectURL / revokeObjectURL がないため、このテストの間だけ足す
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn(() => 'blob:x') })
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() })
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  sendToolResultMock.mockReset()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  Reflect.deleteProperty(URL, 'createObjectURL')
  Reflect.deleteProperty(URL, 'revokeObjectURL')
})

test.each([
  { names: ['a', 'b'], hasOutput: true, errorCodes: [] },
  { names: ['a', 'bad'], hasOutput: true, errorCodes: ['DECODE_FAILED'] },
  { names: ['bad'], hasOutput: false, errorCodes: ['DECODE_FAILED'] },
])('変換が終わったら、選んだ設定と結果を 1 回だけ計測に送る（$names）', async ({ names, hasOutput, errorCodes }) => {
  const { result } = renderHook(() => useImageConvert())

  await act(() =>
    result.current.convert(
      names.map((name) => new File(['x'], name)),
      OPTIONS
    )
  )

  expect(sendToolResultMock.mock.calls).toEqual([
    [
      { tool: 'image', outputFormat: 'avif' },
      { hasOutput, errorCodes },
    ],
  ])
})
