import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'

import { MAX_PIXELS, MAX_SIDE } from '~/features/image-convert/limits'
import type { ImageConvertRequest, ImageConvertResponse } from '~/features/image-convert/types'

// jsdom には createImageBitmap・OffscreenCanvas がなく、jSquash の WASM も読めない。Worker が見る部分だけを差し替える。
const mocks = vi.hoisted(() => ({
  bitmap: { width: 0, height: 0, close: () => {} } as { width: number; height: number; close: () => void },
  encode: async (): Promise<ArrayBuffer> => new ArrayBuffer(8),
}))

vi.mock('~/libs/jsquash/encode-image', () => ({
  JSQUASH_MIME_TYPES: { webp: 'image/webp', avif: 'image/avif' },
  encodeWithJsquash: () => mocks.encode(),
}))

const request: ImageConvertRequest = {
  type: 'convert',
  id: 'file-1',
  file: new File(['x'], 'a.png', { type: 'image/png' }),
  options: { format: 'webp', quality: 80, lossless: false },
}

const ctx = globalThis as unknown as {
  onmessage: ((event: MessageEvent<ImageConvertRequest>) => Promise<void>) | null
  postMessage: (message: ImageConvertResponse) => void
}

// 最後に送った返事（progress 以外）を返す
const convert = async (): Promise<ImageConvertResponse | undefined> => {
  const posted: ImageConvertResponse[] = []
  ctx.postMessage = (message) => {
    posted.push(message)
  }
  await ctx.onmessage?.({ data: request } as MessageEvent<ImageConvertRequest>)
  return posted.filter((message) => message.type !== 'progress').at(-1)
}

describe('image-convert.worker', () => {
  const originalPostMessage = ctx.postMessage
  const canvasCreated = vi.fn()

  beforeAll(async () => {
    await import('~/features/image-convert/worker/image-convert.worker')
  })

  beforeEach(() => {
    mocks.encode = async () => new ArrayBuffer(8)
    vi.stubGlobal('createImageBitmap', async () => mocks.bitmap)
    vi.stubGlobal(
      'OffscreenCanvas',
      class {
        width: number
        height: number
        constructor(width: number, height: number) {
          this.width = width
          this.height = height
          canvasCreated()
        }
        getContext = () => ({
          drawImage: () => {},
          getImageData: (_x: number, _y: number, width: number, height: number) => ({ width, height }),
        })
      }
    )
  })

  afterEach(() => {
    ctx.postMessage = originalPostMessage
    vi.unstubAllGlobals()
    canvasCreated.mockClear()
  })

  const setBitmap = (width: number, height: number) => {
    const close = vi.fn()
    mocks.bitmap = { width, height, close }
    return close
  }

  test('上限の内の画像は書き出す', async () => {
    setBitmap(MAX_SIDE, 1000)
    expect(await convert()).toMatchObject({ type: 'done' })
  })

  test.each([
    ['1 辺', MAX_SIDE + 1, 100],
    ['画素数', 10001, MAX_PIXELS / 10000],
  ])('%sが上限を超える画像は、キャンバスを作らずに TOO_LARGE', async (_label, width, height) => {
    const close = setBitmap(width, height)
    expect(await convert()).toMatchObject({ type: 'error', code: 'TOO_LARGE' })
    expect(close).toHaveBeenCalled()
    expect(canvasCreated).not.toHaveBeenCalled()
  })

  test('展開できなければ DECODE_FAILED', async () => {
    vi.stubGlobal('createImageBitmap', async () => {
      throw new Error('broken')
    })
    expect(await convert()).toMatchObject({ type: 'error', code: 'DECODE_FAILED' })
  })

  test('書き出せなければ ENCODE_FAILED', async () => {
    setBitmap(100, 100)
    mocks.encode = async () => {
      throw new Error('oom')
    }
    expect(await convert()).toMatchObject({ type: 'error', code: 'ENCODE_FAILED' })
  })
})
