import { cleanup, type RenderResult } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'

import { renderWithProviders } from '../../../../test-utils'

import { ImageCropper } from '~/components/pages/YZ40_100/ImageCropper'

// 操作パネルは Worker を使うため、ここでは置き換える（パネル自体のテストは features 側にある）。
vi.mock('~/features/image-crop/components/CropPanel', () => ({
  CropPanel: () => <div data-testid="panel" />,
}))

describe('ImageCropper', () => {
  let result: RenderResult

  afterEach(() => {
    cleanup()
  })

  describe('日本語', () => {
    test('見出し・リード・パンくずリストを出す', () => {
      result = renderWithProviders(<ImageCropper lang="ja" />)

      expect(result.getByRole('heading', { level: 1, name: '画像を切り抜く' })).not.toBe(null)
      expect(result.getByText('比率や用途に合わせて画像を切り抜き、回転・反転して書き出します。')).not.toBe(null)

      const breadcrumb = result.getByRole('navigation', { name: 'パンくずリスト' })
      expect(breadcrumb.querySelector('a')?.getAttribute('href')).toBe('/')
      expect(breadcrumb.querySelector('[aria-current="page"]')?.textContent).toBe('画像を切り抜く')
    })

    test('操作パネルと注記を出す', () => {
      result = renderWithProviders(<ImageCropper lang="ja" />)

      expect(result.getByTestId('panel')).not.toBe(null)
      expect(result.getByRole('heading', { level: 2, name: '対応形式と上限' })).not.toBe(null)
      expect(
        result.getByText(
          'PNG・JPEG・WebP・AVIF・GIF を読み込めます。1ファイル 50MB までで、1度に扱えるのは1枚です。GIF アニメーションは最初のコマを切り抜きます。'
        )
      ).not.toBe(null)
      expect(result.getByRole('heading', { level: 2, name: 'プライバシー' })).not.toBe(null)
    })
  })

  describe('英語', () => {
    test('パンくずリストの「ホーム」が英語のトップを指す', () => {
      result = renderWithProviders(<ImageCropper lang="en" />, { route: '/en/crop' })

      const breadcrumb = result.getByRole('navigation', { name: 'パンくずリスト' })
      expect(breadcrumb.querySelector('a')?.getAttribute('href')).toBe('/en')
      expect(breadcrumb.querySelector('a')?.textContent).toBe('Home')
    })
  })
})
