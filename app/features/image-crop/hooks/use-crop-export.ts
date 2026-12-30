import { useCallback, useEffect, useRef, useState } from 'react'

import { sendToolResult } from '~/features/analytics/utils/tool-event.client'
import type { CropExportErrorCode, CropExportRequest, CropExportResponse } from '~/features/image-crop/types'

export type CropExportStatus = 'idle' | 'exporting' | 'failed'

const createWorker = () =>
  // Vite が Worker を解決できるよう、new URL には相対パスを渡す（エイリアスは使えない）。
  new Worker(new URL('../worker/image-crop.worker.ts', import.meta.url), {
    type: 'module',
  })

// 切り抜いた画像を Worker で書き出す。Worker は書き出すたびに作り、終わったら止める
// （エンコーダーの WASM が使うメモリは、大きい画像のあとも縮まないことがあるため。画像変換と同じ）。
export const useCropExport = () => {
  const workerRef = useRef<Worker | null>(null)
  const sequenceRef = useRef(0)
  const [status, setStatus] = useState<CropExportStatus>('idle')

  const stop = useCallback(() => {
    workerRef.current?.terminate()
    workerRef.current = null
  }, [])

  useEffect(() => stop, [stop])

  // 書き出せたら Blob、書き出せなければ null を返す
  const exportImage = useCallback(
    (request: Omit<CropExportRequest, 'type' | 'id'>) =>
      new Promise<Blob | null>((resolve) => {
        stop()
        sequenceRef.current = sequenceRef.current + 1
        const id = `${sequenceRef.current}`
        setStatus('exporting')

        // errorCode は、Worker が返したエラーの種類。Worker ごと落ちたなど、わからなければ null
        const finish = (blob: Blob | null, errorCode: CropExportErrorCode | null = null) => {
          stop()
          setStatus(blob ? 'idle' : 'failed')
          sendToolResult(
            { tool: 'crop', outputFormat: request.format },
            { hasOutput: !!blob, errorCodes: blob ? [] : [errorCode] }
          )
          resolve(blob)
        }

        let worker: Worker
        try {
          worker = createWorker()
        } catch (error) {
          console.error('[image-crop] failed to start worker', error)
          finish(null)
          return
        }
        workerRef.current = worker

        worker.onmessage = (event: MessageEvent<CropExportResponse>) => {
          if (event.data.id !== id) {
            return
          }
          if (event.data.type === 'error') {
            console.error(`[image-crop] ${event.data.code}: ${event.data.message}`)
            finish(null, event.data.code)
            return
          }
          finish(event.data.blob)
        }
        // Worker のスクリプトが読めない、捕まえられない例外が起きた（メモリが足りないなど）
        const handleCrash = (event: Event) => {
          event.preventDefault()
          if (workerRef.current !== worker) {
            return
          }
          console.error('[image-crop] worker crashed', event)
          finish(null)
        }
        worker.onerror = handleCrash
        worker.onmessageerror = handleCrash

        worker.postMessage({ type: 'export', id, ...request } satisfies CropExportRequest)
      }),
    [stop]
  )

  // 書き出せなかったことの知らせを消す（設定を変えたとき。今の設定で失敗したように見えないように）
  const clearFailed = useCallback(() => {
    setStatus((current) => (current === 'failed' ? 'idle' : current))
  }, [])

  return { status, exportImage, clearFailed }
}
