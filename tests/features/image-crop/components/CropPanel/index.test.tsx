import { act, cleanup, fireEvent, type RenderResult, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { renderWithProviders } from '../../../../test-utils'

import type { CropImage } from '~/features/image-crop/hooks/use-crop-image'

// 画像を読む hook と Worker で書き出す hook は置き換える（jsdom には createImageBitmap も Worker もないため）。
const { imageState, exportState, downloadBlobMock } = vi.hoisted(() => ({
  imageState: {
    image: null as CropImage | null,
    error: null as null | 'type' | 'size' | 'decode',
    isLoading: false,
    load: vi.fn(),
    clear: vi.fn(),
  },
  exportState: {
    status: 'idle' as 'idle' | 'exporting' | 'failed',
    exportImage: vi.fn(),
    clearFailed: vi.fn(),
  },
  downloadBlobMock: vi.fn(),
}))
vi.mock('~/features/image-crop/hooks/use-crop-image', () => ({ useCropImage: () => imageState }))
vi.mock('~/features/image-crop/hooks/use-crop-export', () => ({ useCropExport: () => exportState }))
vi.mock('~/utils/download', () => ({ downloadBlob: downloadBlobMock }))
const { sendToolDownloadMock } = vi.hoisted(() => ({ sendToolDownloadMock: vi.fn() }))
vi.mock('~/features/analytics/utils/tool-event.client', () => ({ sendToolDownload: sendToolDownloadMock }))

import { CropPanel } from '~/features/image-crop/components/CropPanel'

// プレビューの領域は大きさを測ってから枠を描く。jsdom には ResizeObserver がないので、700 × 440 と答えるものに置き換える
class StageResizeObserver {
  constructor(private readonly callback: ResizeObserverCallback) {}
  observe() {
    this.callback(
      [{ contentRect: { width: 700, height: 440 } } as ResizeObserverEntry],
      this as unknown as ResizeObserver
    )
  }
  disconnect() {}
  unobserve() {}
}
vi.stubGlobal('ResizeObserver', StageResizeObserver)

const LOADED: CropImage = {
  file: new File(['x'], 'hero.photo.png', { type: 'image/png' }),
  size: { width: 3000, height: 2000 },
  preview: { width: 300, height: 200, close: vi.fn() } as unknown as ImageBitmap,
}

const load = async (result: RenderResult) => {
  imageState.load.mockImplementation(async () => {
    imageState.image = LOADED
    return LOADED
  })
  const input = result.container.querySelector<HTMLInputElement>('input[type="file"]')
  await act(async () => {
    fireEvent.change(input as HTMLInputElement, { target: { files: [LOADED.file] } })
  })
}

describe('CropPanel', () => {
  let result: RenderResult

  beforeEach(() => {
    imageState.image = null
    imageState.error = null
    exportState.status = 'idle'
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  test('読み込む前は、サイズと書き出しを操作できず、ダウンロードできない', () => {
    result = renderWithProviders(<CropPanel />)
    expect(result.getByRole('radiogroup', { name: '用途から選ぶ' }).closest('[inert]')).not.toBe(null)
    expect(result.getByRole('radiogroup', { name: '出力形式' }).closest('[inert]')).not.toBe(null)
    expect(result.getByRole('button', { name: /ダウンロード/ }).hasAttribute('disabled')).toBe(true)
    // 読み込む前も、選んでいる用途のサイズを見せる
    expect(result.getByRole('spinbutton', { name: '出力の幅' })).toHaveProperty('value', '1200')
  })

  test('読み込むと操作でき、ファイル名と設定の要約を出す', async () => {
    result = renderWithProviders(<CropPanel />)
    await load(result)

    expect(result.getByRole('radiogroup', { name: '用途から選ぶ' }).closest('[inert]')).toBe(null)
    expect(result.getByText('hero.photo-1200x630.webp')).not.toBe(null)
    expect(result.getByText('1200 × 630 px / WebP / 品質 85')).not.toBe(null)
    expect(result.getByRole('group', { name: /切り抜き枠 3000 × 1575/ })).not.toBe(null)
  })

  test('用途と比率は 1 つの選択を共有し、スマホのサイズの切り替えも同じものを選ぶ', async () => {
    result = renderWithProviders(<CropPanel />)
    await load(result)

    fireEvent.click(result.getAllByRole('radio', { name: '1:1' })[0])
    const presets = result.getAllByRole('radio', { name: /OGP/ })
    presets.forEach((radio) => expect(radio).toHaveProperty('checked', false))
    result.getAllByRole('radio', { name: '1:1' }).forEach((radio) => expect(radio).toHaveProperty('checked', true))
    expect(result.getByText('切り抜いたサイズ')).not.toBe(null)
    expect(result.getByRole('group', { name: /切り抜き枠 2000 × 2000/ })).not.toBe(null)
  })

  test('出力サイズが範囲外なら、入力欄を誤りにしてダウンロードできなくする', async () => {
    result = renderWithProviders(<CropPanel />)
    await load(result)

    const width = result.getByRole('spinbutton', { name: '出力の幅' })
    fireEvent.change(width, { target: { value: '9000' } })
    expect(width.getAttribute('aria-invalid')).toBe('true')
    expect(result.getByText('幅と高さは 1〜8192px で指定してください。')).not.toBe(null)
    expect(result.getByRole('button', { name: /ダウンロード/ }).hasAttribute('disabled')).toBe(true)
  })

  test('切り抜く範囲より大きく書き出すときは、拡大を知らせ、ダウンロードは止めない', async () => {
    result = renderWithProviders(<CropPanel />)
    await load(result)

    fireEvent.click(result.getAllByRole('radio', { name: '1:1' })[0])
    expect(result.queryByText(/に拡大して書き出します/)).toBe(null)
    // 知らせの aria-live の領域は、知らせが出る前からある（後から入った文言を読み上げさせるため）
    const width = result.getByRole('spinbutton', { name: '出力の幅' })
    const liveRegions = [...result.container.querySelectorAll('[aria-live="polite"]')]

    fireEvent.change(width, { target: { value: '3000' } })
    const notice = result.getByText('切り抜く範囲が出力サイズより小さいため、150% に拡大して書き出します。')
    const region = notice.closest('[aria-live="polite"]')
    expect(liveRegions).toContain(region)
    expect(width.getAttribute('aria-describedby')?.split(' ')).toContain(region?.id)
    expect(result.getByText('2000 × 2000 → 3000 × 3000')).not.toBe(null)
    expect(result.getByRole('button', { name: /ダウンロード/ }).hasAttribute('disabled')).toBe(false)
  })

  test('PNG では品質を出さない', async () => {
    result = renderWithProviders(<CropPanel />)
    await load(result)

    fireEvent.click(result.getByRole('radio', { name: 'PNG' }))
    expect(result.queryByRole('slider', { name: '品質' })).toBe(null)
    expect(result.getByText('1200 × 630 px / PNG')).not.toBe(null)
  })

  test('回転・反転すると、補足文の先頭に状態を出す', async () => {
    result = renderWithProviders(<CropPanel />)
    await load(result)

    fireEvent.click(result.getByRole('button', { name: '右に90°回転' }))
    fireEvent.click(result.getByRole('button', { name: '左右反転' }))
    expect(result.getByRole('button', { name: '左右反転' }).getAttribute('aria-pressed')).toBe('true')
    expect(result.getByText(/^回転 90° \/ 反転 左右。枠をドラッグして/)).not.toBe(null)
  })

  test('枠は矢印キーで動き、Alt と矢印キーで大きさが変わる', async () => {
    result = renderWithProviders(<CropPanel />)
    await load(result)
    fireEvent.click(result.getAllByRole('radio', { name: '1:1' })[0])

    const frame = result.getByRole('group', { name: /切り抜き枠/ })
    fireEvent.keyDown(frame, { key: 'ArrowLeft', altKey: true })
    expect(frame.getAttribute('aria-label')).not.toContain('2000 × 2000')
  })

  test('ダウンロードで、選んだ設定のまま書き出して保存する', async () => {
    const blob = new Blob(['x'], { type: 'image/webp' })
    exportState.exportImage.mockResolvedValue(blob)
    result = renderWithProviders(<CropPanel />)
    await load(result)

    fireEvent.click(result.getByRole('button', { name: /ダウンロード/ }))
    await waitFor(() => expect(downloadBlobMock).toHaveBeenCalledWith(blob, 'hero.photo-1200x630.webp'))
    expect(sendToolDownloadMock.mock.calls).toEqual([[{ tool: 'crop', outputFormat: 'webp' }, 'single']])
    expect(exportState.exportImage).toHaveBeenCalledWith(
      expect.objectContaining({
        rotation: 0,
        frame: { x: 0, y: 212.5, width: 3000, height: 1575 },
        output: { width: 1200, height: 630 },
        format: 'webp',
        quality: 85,
      })
    )
  })

  test('書き出せなかったら、保存も計測もしない', async () => {
    exportState.exportImage.mockResolvedValue(null)
    result = renderWithProviders(<CropPanel />)
    await load(result)

    fireEvent.click(result.getByRole('button', { name: /ダウンロード/ }))
    await waitFor(() => expect(exportState.exportImage).toHaveBeenCalled())
    await act(async () => undefined)
    expect(downloadBlobMock).not.toHaveBeenCalled()
    expect(sendToolDownloadMock).not.toHaveBeenCalled()
  })

  test('書き出せなかったら知らせ、設定を変えたら知らせを消す', async () => {
    exportState.status = 'failed'
    result = renderWithProviders(<CropPanel />)
    await load(result)
    expect(result.getByRole('alert').textContent).toContain('書き出せませんでした')

    exportState.clearFailed.mockClear()
    fireEvent.click(result.getByRole('radio', { name: 'PNG' }))
    expect(exportState.clearFailed).toHaveBeenCalled()
  })

  test('読み込んだあとにプレビューへドロップすると、画像を差し替える', async () => {
    result = renderWithProviders(<CropPanel />)
    await load(result)

    const next = new File(['y'], 'next.png', { type: 'image/png' })
    const stage = result.getByRole('img', { name: '読み込んだ画像のプレビュー' }).parentElement as HTMLElement
    await act(async () => {
      fireEvent.drop(stage, { dataTransfer: { files: [next] } })
    })
    expect(imageState.load).toHaveBeenLastCalledWith(next)
  })

  test('ドロップを受ける場所の外に落としたファイルは、ブラウザに開かせない', async () => {
    result = renderWithProviders(<CropPanel />)
    await load(result)

    const outside = result.getByRole('radiogroup', { name: '用途から選ぶ' })
    expect(fireEvent.dragOver(outside)).toBe(false)
    expect(fireEvent.drop(outside, { dataTransfer: { files: [] } })).toBe(false)
  })
})
