import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { useBatchConvert } from '~/features/file-convert/hooks/use-batch-convert'
import type { ConvertRequest, ConvertResponse } from '~/features/file-convert/types'

type Options = { format: 'webp' }
type Request = ConvertRequest<Options>

// jsdom に Worker はないため、変換の Worker を置き換える。
// 依頼が届いたら behavior の指示どおりに返す（成功・失敗・落ちる・返事をしない）。
type Behavior = 'done' | 'warn' | 'error' | 'crash' | 'hang'

const workers: FakeWorker[] = []
let behaviors: Behavior[] = []

class FakeWorker {
  onmessage: ((event: MessageEvent<ConvertResponse>) => void) | null = null
  onerror: ((event: Event) => void) | null = null
  onmessageerror: ((event: Event) => void) | null = null
  isTerminated = false
  lastRequest: Request | null = null

  constructor() {
    workers.push(this)
  }

  postMessage(request: Request) {
    this.lastRequest = request
    const behavior = behaviors.shift() ?? 'done'
    queueMicrotask(() => {
      if (this.isTerminated) {
        return
      }
      switch (behavior) {
        case 'done':
          this.onmessage?.({ data: { type: 'done', id: request.id, blob: new Blob(['ok']) } } as MessageEvent)
          break
        case 'warn':
          this.onmessage?.({
            data: { type: 'done', id: request.id, blob: new Blob(['ok']), warnings: ['AUDIO_UNENCODABLE'] },
          } as MessageEvent)
          break
        case 'error':
          this.onmessage?.({
            data: { type: 'error', id: request.id, code: 'ENCODE_FAILED', message: 'x' },
          } as MessageEvent)
          break
        case 'crash':
          this.onerror?.(new Event('error'))
          break
        case 'hang':
          break
      }
    })
  }

  terminate() {
    this.isTerminated = true
  }
}

const createFile = (name: string) => new File(['x'], name, { type: 'image/png' })
const OPTIONS: Options = { format: 'webp' }

// 呼び出し元と同じく、Worker を作る関数と拡張子を渡す
const onFinish = vi.fn()
const useTarget = () =>
  useBatchConvert<Options>({
    createWorker: () => new Worker('worker.js'),
    getExtension: (options) => options.format,
    logLabel: 'test',
    onFinish,
  })

describe('useBatchConvert', () => {
  beforeEach(() => {
    workers.length = 0
    behaviors = []
    onFinish.mockReset()
    vi.stubGlobal('Worker', FakeWorker)
    // jsdom の URL には createObjectURL / revokeObjectURL がないため、このテストの間だけ足す
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn(() => 'blob:x') })
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() })
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    Reflect.deleteProperty(URL, 'createObjectURL')
    Reflect.deleteProperty(URL, 'revokeObjectURL')
  })

  test('描画しただけでは Worker を作らない', () => {
    renderHook(() => useTarget())
    expect(workers).toHaveLength(0)
  })

  test('ファイルを 1 つずつ変換し、終わったら結果をまとめて Worker を止める', async () => {
    const { result } = renderHook(() => useTarget())

    await act(() => result.current.convert([createFile('a.png'), createFile('b.png')], OPTIONS))

    expect(result.current.status).toBe('done')
    expect(result.current.progress).toBe(100)
    expect(result.current.groups[0].items.map((item) => item.fileName)).toEqual(['a.webp', 'b.webp'])
    expect(workers).toHaveLength(1)
    expect(workers[0].isTerminated).toBe(true)
  })

  test('変換できなかったファイルは、名前を残して次へ進む', async () => {
    behaviors = ['error', 'done']
    const { result } = renderHook(() => useTarget())

    await act(() => result.current.convert([createFile('a.png'), createFile('b.png')], OPTIONS))

    expect(result.current.groups[0].failures).toEqual([{ name: 'a.png', code: 'ENCODE_FAILED' }])
    expect(result.current.groups[0].items.map((item) => item.sourceName)).toEqual(['b.png'])
  })

  test('最後まで終わったら、その回の結果を onFinish に 1 回だけ渡す', async () => {
    behaviors = ['error', 'done']
    const { result } = renderHook(() => useTarget())

    await act(() => result.current.convert([createFile('a.png'), createFile('b.png')], OPTIONS))

    expect(onFinish).toHaveBeenCalledTimes(1)
    expect(onFinish).toHaveBeenCalledWith(result.current.groups[0])
  })

  test.each(['cancel', 'unmount'] as const)('途中でやめたら（%s）、onFinish を呼ばない', async (how) => {
    behaviors = ['hang']
    const { result, unmount } = renderHook(() => useTarget())

    let converting: Promise<void> | undefined
    act(() => {
      converting = result.current.convert([createFile('a.png')], OPTIONS)
    })
    act(() => (how === 'cancel' ? result.current.cancel() : unmount()))
    await act(() => converting as Promise<void>)

    expect(onFinish).not.toHaveBeenCalled()
  })

  test('変換はできたが知らせることがあれば、結果に残す', async () => {
    behaviors = ['warn']
    const { result } = renderHook(() => useTarget())

    await act(() => result.current.convert([createFile('a.png')], OPTIONS))

    expect(result.current.groups[0].items[0].warnings).toEqual(['AUDIO_UNENCODABLE'])
  })

  test('Worker が 1 回落ちたら、作り直して次のファイルを変換する', async () => {
    behaviors = ['crash', 'done']
    const { result } = renderHook(() => useTarget())

    await act(() => result.current.convert([createFile('a.png'), createFile('b.png')], OPTIONS))

    expect(result.current.status).toBe('done')
    expect(result.current.groups[0].failures.map((failure) => failure.name)).toEqual(['a.png'])
    expect(result.current.groups[0].items.map((item) => item.sourceName)).toEqual(['b.png'])
    expect(workers).toHaveLength(2)
  })

  test('Worker が続けて落ちたら、残りのファイルは変換せずに終える', async () => {
    behaviors = ['crash', 'crash', 'done']
    const { result } = renderHook(() => useTarget())

    await act(() => result.current.convert([createFile('a.png'), createFile('b.png'), createFile('c.png')], OPTIONS))

    expect(result.current.status).toBe('done')
    expect(result.current.groups[0].failures).toEqual([
      { name: 'a.png', code: null },
      { name: 'b.png', code: null },
      { name: 'c.png', code: null },
    ])
    expect(workers).toHaveLength(2)
  })

  test('止めたあとの Worker からエラーが届いても、今の Worker の変換には影響しない', async () => {
    behaviors = ['hang']
    const { result } = renderHook(() => useTarget())

    let first: Promise<void> | undefined
    act(() => {
      first = result.current.convert([createFile('a.png')], OPTIONS)
    })
    await waitFor(() => expect(workers).toHaveLength(1))
    act(() => result.current.cancel())
    await act(() => first)

    // 次の変換の途中で、止めた Worker からエラーが届く
    behaviors = ['hang']
    let second: Promise<void> | undefined
    act(() => {
      second = result.current.convert([createFile('b.png')], OPTIONS)
    })
    await waitFor(() => expect(workers[1]?.lastRequest).not.toBe(null))
    act(() => workers[0].onerror?.(new Event('error')))
    expect(workers[1].isTerminated).toBe(false)

    // 今の Worker の返事で、ふつうに終わる
    const request = workers[1].lastRequest as Request
    act(() =>
      workers[1].onmessage?.({ data: { type: 'done', id: request.id, blob: new Blob(['ok']) } } as MessageEvent)
    )
    await act(() => second)

    expect(result.current.groups[0].items.map((item) => item.sourceName)).toEqual(['b.png'])
    expect(result.current.groups[0].failures).toEqual([])
  })

  test('Worker を作れないときは、変換できなかったものとして終える', async () => {
    vi.stubGlobal(
      'Worker',
      class {
        constructor() {
          throw new Error('blocked by CSP')
        }
      }
    )
    const { result } = renderHook(() => useTarget())

    await act(() => result.current.convert([createFile('a.png'), createFile('b.png')], OPTIONS))

    expect(result.current.status).toBe('done')
    expect(result.current.groups[0].failures.map((failure) => failure.name)).toEqual(['a.png', 'b.png'])
  })

  test('依頼を渡せなかった Worker は止めて、次のファイルでは作り直す', async () => {
    class ThrowingOnceWorker extends FakeWorker {
      postMessage(request: Request) {
        if (workers.length === 1) {
          throw new Error('DataCloneError')
        }
        super.postMessage(request)
      }
    }
    vi.stubGlobal('Worker', ThrowingOnceWorker)
    const { result } = renderHook(() => useTarget())

    await act(() => result.current.convert([createFile('a.png'), createFile('b.png')], OPTIONS))

    expect(workers[0].isTerminated).toBe(true)
    expect(workers).toHaveLength(2)
    expect(result.current.groups[0].failures.map((failure) => failure.name)).toEqual(['a.png'])
    expect(result.current.groups[0].items.map((item) => item.sourceName)).toEqual(['b.png'])
  })

  test('中止すると Worker を止め、結果を残さない', async () => {
    behaviors = ['hang']
    const { result } = renderHook(() => useTarget())

    let converting: Promise<void> | undefined
    act(() => {
      converting = result.current.convert([createFile('a.png')], OPTIONS)
    })
    await waitFor(() => expect(result.current.status).toBe('converting'))

    act(() => result.current.cancel())
    await act(() => converting)

    expect(result.current.status).toBe('idle')
    expect(result.current.groups).toHaveLength(0)
    expect(workers[0].isTerminated).toBe(true)
  })

  test('結果を削除すると、保存用の URL を手放す', async () => {
    const { result } = renderHook(() => useTarget())
    await act(() => result.current.convert([createFile('a.png')], OPTIONS))

    act(() => result.current.removeGroup(result.current.groups[0].id))

    expect(result.current.groups).toHaveLength(0)
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:x')
  })
})
