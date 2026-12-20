import { describe, expect, it } from 'vitest'

import { createConcurrencyLimit } from '~/features/file-convert/utils/concurrency-limit'

// 外から resolve / reject できる処理
const createDeferred = <T>() => {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('createConcurrencyLimit', () => {
  it('同時に走らせる数を max までにし、終わったものから順に次を始める', async () => {
    const limit = createConcurrencyLimit(2)
    const deferreds = [0, 1, 2, 3].map(() => createDeferred<number>())
    const started: number[] = []
    const results = deferreds.map((deferred, index) =>
      limit(() => {
        started.push(index)
        return deferred.promise
      }, new AbortController().signal)
    )
    // reject するものを後で確かめるまで、未処理の reject として扱わせない
    results[0].catch(() => undefined)

    await flush()
    expect(started).toEqual([0, 1])

    deferreds[1].resolve(1)
    await flush()
    expect(started).toEqual([0, 1, 2])

    deferreds[0].reject(new Error('failed'))
    await flush()
    expect(started).toEqual([0, 1, 2, 3])

    deferreds[2].resolve(2)
    deferreds[3].resolve(3)
    await expect(results[0]).rejects.toThrow('failed')
    await expect(Promise.all(results.slice(1))).resolves.toEqual([1, 2, 3])
  })

  it('始まる前に中止されたものは走らせずに reject し、後ろのものを先に始める', async () => {
    const limit = createConcurrencyLimit(1)
    const first = createDeferred<string>()
    const started: string[] = []
    const run = (name: string, signal: AbortSignal, promise: Promise<string> = Promise.resolve(name)) =>
      limit(() => {
        started.push(name)
        return promise
      }, signal)

    const a = run('a', new AbortController().signal, first.promise)
    const controller = new AbortController()
    const b = run('b', controller.signal)
    const c = run('c', new AbortController().signal)

    controller.abort(new Error('aborted'))
    await expect(b).rejects.toThrow('aborted')

    first.resolve('a')
    await expect(Promise.all([a, c])).resolves.toEqual(['a', 'c'])
    expect(started).toEqual(['a', 'c'])
  })

  it('中止済みの signal で呼ぶと、走らせずに reject する', async () => {
    const limit = createConcurrencyLimit(1)
    const controller = new AbortController()
    controller.abort(new Error('aborted'))
    let isStarted = false

    await expect(
      limit(async () => {
        isStarted = true
      }, controller.signal)
    ).rejects.toThrow('aborted')
    expect(isStarted).toBe(false)
  })

  it('走り出したものは中止されても、終わるまで枠を返さない', async () => {
    const limit = createConcurrencyLimit(1)
    const first = createDeferred<void>()
    const controller = new AbortController()
    let receivedSignal: AbortSignal | undefined
    const started: string[] = []

    const a = limit((signal) => {
      receivedSignal = signal
      started.push('a')
      return first.promise
    }, controller.signal)
    const b = limit(async () => {
      started.push('b')
    }, new AbortController().signal)

    await flush()
    controller.abort()
    expect(receivedSignal?.aborted).toBe(true)
    await flush()
    expect(started).toEqual(['a'])

    first.resolve()
    await Promise.all([a, b])
    expect(started).toEqual(['a', 'b'])
  })

  it('同期で投げる処理も reject にして、枠を返す', async () => {
    const limit = createConcurrencyLimit(1)

    await expect(
      limit(() => {
        throw new Error('sync')
      }, new AbortController().signal)
    ).rejects.toThrow('sync')
    await expect(limit(async () => 'next', new AbortController().signal)).resolves.toBe('next')
  })
})
