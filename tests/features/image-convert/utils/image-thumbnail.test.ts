import { afterEach, describe, expect, it, vi } from 'vitest'

import { loadImageThumbnail } from '~/features/image-convert/utils/image-thumbnail'

const createBitmap = (width: number, height: number) => ({ width, height, close: vi.fn() })

describe('loadImageThumbnail', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('短い辺を side に縮めた bitmap と元の大きさを返し、元の bitmap は閉じる', async () => {
    const original = createBitmap(4000, 3000)
    const thumbnail = createBitmap(149, 112)
    const createImageBitmapMock = vi.fn().mockResolvedValueOnce(original).mockResolvedValueOnce(thumbnail)
    vi.stubGlobal('createImageBitmap', createImageBitmapMock)

    await expect(loadImageThumbnail(new Blob(['x']), 112, new AbortController().signal)).resolves.toEqual({
      bitmap: thumbnail,
      meta: { width: 4000, height: 3000 },
    })
    expect(createImageBitmapMock).toHaveBeenLastCalledWith(original, { resizeHeight: 112, resizeQuality: 'medium' })
    expect(original.close).toHaveBeenCalled()
  })

  it('展開のあいだに中止されたら、縮めずに元の bitmap を閉じて reject する', async () => {
    const original = createBitmap(4000, 3000)
    const controller = new AbortController()
    const createImageBitmapMock = vi.fn(async () => {
      controller.abort(new Error('unmounted'))
      return original
    })
    vi.stubGlobal('createImageBitmap', createImageBitmapMock)

    await expect(loadImageThumbnail(new Blob(['x']), 112, controller.signal)).rejects.toThrow('unmounted')
    expect(createImageBitmapMock).toHaveBeenCalledTimes(1)
    expect(original.close).toHaveBeenCalled()
  })
})
