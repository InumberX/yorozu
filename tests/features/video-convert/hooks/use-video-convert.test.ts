import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import type { VideoConvertOptions, VideoConvertRequest, VideoConvertResponse } from '~/features/video-convert/types'

const { sendToolResultMock } = vi.hoisted(() => ({ sendToolResultMock: vi.fn() }))
vi.mock('~/features/analytics/utils/tool-event.client', () => ({ sendToolResult: sendToolResultMock }))

import { useVideoConvert } from '~/features/video-convert/hooks/use-video-convert'

// jsdom に Worker はないため置き換える。名前に bad が付くファイルだけ失敗させる。
class FakeWorker {
  onmessage: ((event: MessageEvent<VideoConvertResponse>) => void) | null = null
  terminate() {}
  postMessage({ id, file }: VideoConvertRequest) {
    const data: VideoConvertResponse = file.name.startsWith('bad')
      ? { type: 'error', id, code: 'UNSUPPORTED_INPUT', message: file.name }
      : { type: 'done', id, blob: new Blob(['ok']) }
    queueMicrotask(() => this.onmessage?.({ data } as MessageEvent<VideoConvertResponse>))
  }
}

const OPTIONS: VideoConvertOptions = { codec: 'vp8', quality: 3, resolution: 'original' }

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
  { names: ['a', 'bad'], hasOutput: true, errorCodes: ['UNSUPPORTED_INPUT'] },
  { names: ['bad'], hasOutput: false, errorCodes: ['UNSUPPORTED_INPUT'] },
])('変換が終わったら、選んだ設定と結果を 1 回だけ計測に送る（$names）', async ({ names, hasOutput, errorCodes }) => {
  const { result } = renderHook(() => useVideoConvert())

  await act(() =>
    result.current.convert(
      names.map((name) => new File(['x'], name)),
      OPTIONS
    )
  )

  expect(sendToolResultMock.mock.calls).toEqual([
    [
      { tool: 'video', outputFormat: 'webm_vp8' },
      { hasOutput, errorCodes },
    ],
  ])
})
