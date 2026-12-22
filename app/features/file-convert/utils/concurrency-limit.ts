export type LimitedTask<T> = (signal: AbortSignal) => Promise<T>

// 同時に走らせる処理の数を max までに絞る。あふれた分は、来た順に待たせる。
// - 始まる前に signal が中止されたものは、待ち行列から外し、走らせずに reject する。
// - 走り出したものの枠は、その処理が終わる（resolve か reject する）まで返さない。中止された処理も、
//   実際に止まるまでは資源を使い続けるため。処理の側で signal を見て、早く終わらせること。
export const createConcurrencyLimit = (max: number) => {
  let running = 0
  const waiting: (() => void)[] = []

  const next = () => {
    if (running < max) {
      waiting.shift()?.()
    }
  }

  return <T>(task: LimitedTask<T>, signal: AbortSignal): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      const start = () => {
        signal.removeEventListener('abort', handleAbort)
        running += 1
        // 同期で投げる処理も、枠を返せるよう Promise の中で呼ぶ
        Promise.resolve()
          .then(() => task(signal))
          .then(resolve, reject)
          .finally(() => {
            running -= 1
            next()
          })
      }
      const handleAbort = () => {
        const index = waiting.indexOf(start)
        if (index !== -1) {
          waiting.splice(index, 1)
        }
        reject(signal.reason)
      }

      if (signal.aborted) {
        reject(signal.reason)
        return
      }
      waiting.push(start)
      signal.addEventListener('abort', handleAbort, { once: true })
      next()
    })
}
