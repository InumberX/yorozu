import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { VIDEO_THUMBNAIL_TIMEOUT } from '~/features/video-convert/limits'
import { loadVideoThumbnail } from '~/features/video-convert/utils/video-thumbnail'

// jsdom の <video> は読み込まないので、イベントはテストから送る
describe('loadVideoThumbnail', () => {
  let video: HTMLVideoElement
  const createObjectURL = vi.fn(() => 'blob:video')
  const revokeObjectURL = vi.fn()

  beforeEach(() => {
    vi.useFakeTimers()
    // jsdom の URL には createObjectURL が無いので、テストの間だけ足す
    Object.assign(URL, { createObjectURL, revokeObjectURL })
    const createElement = document.createElement.bind(document)
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      const element = createElement(tagName)
      if (tagName === 'video') {
        video = element as HTMLVideoElement
        vi.spyOn(video, 'load').mockImplementation(() => undefined)
      }
      return element
    })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    Reflect.deleteProperty(URL, 'createObjectURL')
    Reflect.deleteProperty(URL, 'revokeObjectURL')
    createObjectURL.mockClear()
    revokeObjectURL.mockClear()
  })

  const expectReleased = () => {
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:video')
    expect(video.hasAttribute('src')).toBe(false)
    expect(video.load).toHaveBeenCalled()
  }

  it('長さも大きさも読めないまま時間切れになったら reject し、<video> と URL を手放す', async () => {
    const result = loadVideoThumbnail(new Blob(['x']), 112, new AbortController().signal)
    const rejected = expect(result).rejects.toMatchObject({ name: 'TimeoutError' })

    await vi.advanceTimersByTimeAsync(VIDEO_THUMBNAIL_TIMEOUT)

    await rejected
    expectReleased()
  })

  it('場面の移動が終わらないまま時間切れになっても reject し、手放す', async () => {
    const result = loadVideoThumbnail(new Blob(['x']), 112, new AbortController().signal)
    const rejected = expect(result).rejects.toMatchObject({ name: 'TimeoutError' })

    video.dispatchEvent(new Event('loadedmetadata'))
    await vi.advanceTimersByTimeAsync(VIDEO_THUMBNAIL_TIMEOUT)

    await rejected
    expectReleased()
  })

  it('中止されたら、時間切れを待たずに reject し、手放す', async () => {
    const controller = new AbortController()
    const result = loadVideoThumbnail(new Blob(['x']), 112, controller.signal)
    const rejected = expect(result).rejects.toThrow('unmounted')

    controller.abort(new Error('unmounted'))

    await rejected
    expectReleased()
  })

  it('読めた動画は見本と長さを返し、手放す', async () => {
    const bitmap = { width: 199, height: 112, close: vi.fn() }
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(async () => bitmap)
    )
    const result = loadVideoThumbnail(new Blob(['x']), 112, new AbortController().signal)

    Object.defineProperties(video, {
      videoWidth: { value: 1920 },
      videoHeight: { value: 1080 },
      duration: { value: 30 },
    })
    video.dispatchEvent(new Event('loadedmetadata'))
    await vi.advanceTimersByTimeAsync(0)
    video.dispatchEvent(new Event('seeked'))

    await expect(result).resolves.toEqual({ bitmap, meta: { width: 1920, height: 1080, duration: 30 } })
    expectReleased()
  })
})
