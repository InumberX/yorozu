import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

const load = async (gaId: string) => {
  vi.resetModules()
  vi.stubEnv('VITE_GOOGLE_ANALYTICS_ID', gaId)
  return import('~/features/analytics/utils/tool-event.client')
}

describe('tool-event', () => {
  const gtag = vi.fn()

  beforeEach(() => {
    vi.stubGlobal('gtag', gtag)
  })

  afterEach(() => {
    gtag.mockReset()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  test('できたものと、できなかったものがあれば、完了を 1 件と、失敗をエラーの種類ごとに 1 件送る', async () => {
    const { sendToolResult } = await load('G-TEST')
    sendToolResult(
      { tool: 'image', outputFormat: 'webp' },
      { hasOutput: true, errorCodes: ['DECODE_FAILED', 'DECODE_FAILED', null] }
    )
    const target = { tool_name: 'image', output_format: 'webp' }
    expect(gtag.mock.calls).toEqual([
      ['event', 'tool_complete', target],
      ['event', 'tool_fail', { ...target, error_code: 'DECODE_FAILED' }],
      ['event', 'tool_fail', { ...target, error_code: 'UNKNOWN' }],
    ])
  })

  test('1 つもできなければ、完了は送らない', async () => {
    const { sendToolResult } = await load('G-TEST')
    sendToolResult({ tool: 'video', outputFormat: 'webm_vp9' }, { hasOutput: false, errorCodes: ['CONVERT_FAILED'] })
    expect(gtag.mock.calls.map(([, name]) => name)).toEqual(['tool_fail'])
  })

  test('エラーの種類には、決まった値しか渡せない（型チェックで確かめる）', async () => {
    const { sendToolResult } = await load('')
    const message = 'failed to decode secret.png' as string
    // @ts-expect-error エラーメッセージのような、ただの文字列は渡せない
    sendToolResult({ tool: 'image', outputFormat: 'webp' }, { hasOutput: false, errorCodes: [message] })
    expect(gtag).not.toHaveBeenCalled()
  })

  test('保存したことを、保存のしかたと一緒に送る', async () => {
    const { sendToolDownload } = await load('G-TEST')
    sendToolDownload({ tool: 'image', outputFormat: 'avif' }, 'zip')
    expect(gtag.mock.calls).toEqual([
      ['event', 'tool_download', { tool_name: 'image', output_format: 'avif', download_method: 'zip' }],
    ])
  })

  test('測定 ID のないビルドでは、何も送らず警告も出さない', async () => {
    vi.stubGlobal('gtag', undefined)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { sendToolDownload } = await load('')
    sendToolDownload({ tool: 'crop', outputFormat: 'png' }, 'single')
    expect(warn).not.toHaveBeenCalled()
    warn.mockRestore()
  })
})
