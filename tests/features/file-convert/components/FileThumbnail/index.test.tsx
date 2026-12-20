import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  FILE_THUMBNAIL_ICON,
  FileThumbnail,
  type FileThumbnailLoadResult,
} from '~/features/file-convert/components/FileThumbnail'
import { MAX_CONCURRENT_THUMBNAILS } from '~/features/file-convert/consts'

type Load = (file: Blob, side: number, signal: AbortSignal) => Promise<FileThumbnailLoadResult<string>>

// 外から結果を決められる load。呼ばれた順に calls に積む
const createControlledLoad = () => {
  const calls: {
    signal: AbortSignal
    resolve: (result: FileThumbnailLoadResult<string>) => void
    reject: (reason: unknown) => void
  }[] = []
  const load: Load = (_file, _side, signal) =>
    new Promise((resolve, reject) => {
      calls.push({ signal, resolve, reject })
    })
  return { calls, load }
}

const createBitmap = () =>
  ({ width: 112, height: 112, close: vi.fn() }) as unknown as ImageBitmap & {
    close: ReturnType<typeof vi.fn>
  }

const flush = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)))

describe('FileThumbnail', () => {
  const drawImage = vi.fn()

  beforeEach(() => {
    vi.stubGlobal('createImageBitmap', vi.fn())
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage,
    } as unknown as CanvasRenderingContext2D)
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    drawImage.mockClear()
  })

  it('描いたら bitmap を閉じ、アイコンを消して onLoad を呼ぶ', async () => {
    const { calls, load } = createControlledLoad()
    const onLoad = vi.fn()
    const { container } = render(
      <FileThumbnail file={new Blob(['x'])} load={load} icon={FILE_THUMBNAIL_ICON.IMAGE} onLoad={onLoad} />
    )
    await flush()

    const bitmap = createBitmap()
    calls[0].resolve({ bitmap, meta: 'meta' })
    await flush()

    expect(drawImage).toHaveBeenCalledWith(bitmap, 0, 0)
    expect(bitmap.close).toHaveBeenCalled()
    expect(onLoad).toHaveBeenCalledWith('meta')
    expect(container.querySelector('svg')).toBeNull()
  })

  it('読めないファイルはアイコンのままにする', async () => {
    const { calls, load } = createControlledLoad()
    const { container } = render(<FileThumbnail file={new Blob(['x'])} load={load} icon={FILE_THUMBNAIL_ICON.VIDEO} />)
    await flush()

    calls[0].reject(new Error('cannot play'))
    await flush()

    expect(drawImage).not.toHaveBeenCalled()
    expect(container.querySelector('svg')).not.toBeNull()
  })

  it('アンマウントしたら load を中止し、あとから来た bitmap は描かずに閉じる', async () => {
    const { calls, load } = createControlledLoad()
    const onLoad = vi.fn()
    const { unmount } = render(
      <FileThumbnail file={new Blob(['x'])} load={load} icon={FILE_THUMBNAIL_ICON.IMAGE} onLoad={onLoad} />
    )
    await flush()

    unmount()
    expect(calls[0].signal.aborted).toBe(true)

    const bitmap = createBitmap()
    calls[0].resolve({ bitmap, meta: 'meta' })
    await flush()

    expect(bitmap.close).toHaveBeenCalled()
    expect(drawImage).not.toHaveBeenCalled()
    expect(onLoad).not.toHaveBeenCalled()
  })

  it(`同時に作る見本は ${MAX_CONCURRENT_THUMBNAILS} 個までにし、終わったものから次を作る`, async () => {
    const { calls, load } = createControlledLoad()
    const count = MAX_CONCURRENT_THUMBNAILS + 2
    const { unmount } = render(
      <>
        {Array.from({ length: count }, (_, index) => (
          <FileThumbnail key={index} file={new Blob([String(index)])} load={load} icon={FILE_THUMBNAIL_ICON.IMAGE} />
        ))}
      </>
    )
    await flush()
    expect(calls).toHaveLength(MAX_CONCURRENT_THUMBNAILS)

    calls[0].resolve({ bitmap: createBitmap(), meta: 'meta' })
    calls[1].reject(new Error('cannot read'))
    await flush()
    expect(calls).toHaveLength(count)

    // 後のテストに枠を残さない
    unmount()
    calls.slice(2).forEach((call) => call.reject(new Error('done')))
    await flush()
  })

  it('アンマウントした見本は、待ち行列から外して作らない', async () => {
    const { calls, load } = createControlledLoad()
    const running = Array.from({ length: MAX_CONCURRENT_THUMBNAILS }, (_, index) =>
      render(<FileThumbnail file={new Blob([String(index)])} load={load} icon={FILE_THUMBNAIL_ICON.IMAGE} />)
    )
    const waiting = render(<FileThumbnail file={new Blob(['waiting'])} load={load} icon={FILE_THUMBNAIL_ICON.IMAGE} />)
    await flush()
    expect(calls).toHaveLength(MAX_CONCURRENT_THUMBNAILS)

    waiting.unmount()
    calls.forEach((call) => call.reject(new Error('done')))
    await flush()

    expect(calls).toHaveLength(MAX_CONCURRENT_THUMBNAILS)
    running.forEach((result) => result.unmount())
  })
})
