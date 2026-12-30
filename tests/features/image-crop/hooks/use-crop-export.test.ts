import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import type { CropExportRequest, CropExportResponse } from '~/features/image-crop/types'

const { sendToolResultMock } = vi.hoisted(() => ({ sendToolResultMock: vi.fn() }))
vi.mock('~/features/analytics/utils/tool-event.client', () => ({ sendToolResult: sendToolResultMock }))

import { useCropExport } from '~/features/image-crop/hooks/use-crop-export'

// jsdom に Worker はないため置き換える。依頼が届いたら behavior の指示どおりに返す。
let behavior: 'done' | 'error' | 'crash' = 'done'

class FakeWorker {
  onmessage: ((event: MessageEvent<CropExportResponse>) => void) | null = null
  onerror: ((event: Event) => void) | null = null
  onmessageerror: ((event: Event) => void) | null = null
  terminate() {}
  postMessage({ id }: CropExportRequest) {
    queueMicrotask(() => {
      if (behavior === 'crash') {
        this.onerror?.(new Event('error'))
        return
      }
      const data: CropExportResponse =
        behavior === 'done'
          ? { type: 'done', id, blob: new Blob(['ok']) }
          : { type: 'error', id, code: 'ENCODE_FAILED', message: 'secret.png' }
      this.onmessage?.({ data } as MessageEvent<CropExportResponse>)
    })
  }
}

const REQUEST: Omit<CropExportRequest, 'type' | 'id'> = {
  file: new File(['x'], 'secret.png'),
  rotation: 0,
  flipHorizontal: false,
  flipVertical: false,
  frame: { x: 0, y: 0, width: 10, height: 10 },
  output: { width: 10, height: 10 },
  format: 'jpeg',
  quality: 80,
}

describe('useCropExport', () => {
  beforeEach(() => {
    vi.stubGlobal('Worker', FakeWorker)
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    sendToolResultMock.mockReset()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  test.each([
    { name: 'done', status: 'idle', hasOutput: true, errorCodes: [] },
    { name: 'error', status: 'failed', hasOutput: false, errorCodes: ['ENCODE_FAILED'] },
    { name: 'crash', status: 'failed', hasOutput: false, errorCodes: [null] },
  ] as const)('書き出しの結果（$name）を 1 回だけ計測に送る', async ({ name, status, hasOutput, errorCodes }) => {
    behavior = name
    const { result } = renderHook(() => useCropExport())

    const blob = await act(() => result.current.exportImage(REQUEST))

    expect(!!blob).toBe(hasOutput)
    expect(result.current.status).toBe(status)
    expect(sendToolResultMock.mock.calls).toEqual([
      [
        { tool: 'crop', outputFormat: 'jpeg' },
        { hasOutput, errorCodes },
      ],
    ])
  })
})
