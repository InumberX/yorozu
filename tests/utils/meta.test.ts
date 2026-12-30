import type { MetaArgs, MetaDescriptor } from 'react-router'
import { describe, expect, test, vi } from 'vitest'

import { meta as metaHome } from '~/routes/YZ10_100/route'
import { meta as metaImage } from '~/routes/YZ20_100/route'
import { meta as metaVideo } from '~/routes/YZ30_100/route'
import { meta as metaCrop } from '~/routes/YZ40_100/route'
import { getMetadata } from '~/utils/meta'

const SITE_URL = 'https://yorozu.test'

// SITE_URL はビルド時に埋め込む値で、テストでは undefined になる。
vi.mock('~/config/env', async (importOriginal) => ({
  ...(await importOriginal<typeof import('~/config/env')>()),
  SITE_URL: 'https://yorozu.test',
}))

const toArgs = (pathname: string, lang: string) =>
  ({ matches: [{ id: 'root', loaderData: { lang } }], location: { pathname } }) as unknown as MetaArgs

const find = (metadata: MetaDescriptor[], key: string, value: string) =>
  metadata.filter((item) => (item as Record<string, unknown>)[key] === value) as Record<string, string>[]

const alternatesOf = (metadata: MetaDescriptor[]) =>
  find(metadata, 'rel', 'alternate').map(({ hrefLang, href }) => `${hrefLang} ${href.slice(SITE_URL.length)}`)

describe('getMetadata', () => {
  // prerender 中の location は末尾にスラッシュが付く。
  test.each([
    ['/image/', 'ja', '/image'],
    ['/image', 'ja', '/image'],
    ['/en/image/', 'en', '/en/image'],
  ])('%s の canonical・og:url・hreflang を末尾スラッシュなしで出す', (pathname, lang, expected) => {
    const metadata = getMetadata({ args: toArgs(pathname, lang) })
    expect(find(metadata, 'rel', 'canonical')[0].href).toBe(`${SITE_URL}${expected}`)
    expect(find(metadata, 'property', 'og:url')[0].content).toBe(`${SITE_URL}${expected}`)
    expect(alternatesOf(metadata)).toEqual(['ja /image', 'en /en/image', 'x-default /image'])
  })

  test.each([
    ['/', 'ja'],
    ['/en/', 'en'],
  ])('トップ %s の hreflang', (pathname, lang) => {
    expect(alternatesOf(getMetadata({ args: toArgs(pathname, lang) }))).toEqual(['ja /', 'en /en', 'x-default /'])
  })

  test('og:locale は表示中の言語、alternate はもう一方の言語', () => {
    const metadata = getMetadata({ args: toArgs('/en', 'en') })
    expect(find(metadata, 'property', 'og:locale')[0].content).toBe('en_US')
    expect(find(metadata, 'property', 'og:locale:alternate')[0].content).toBe('ja_JP')
  })

  test('og:image の大きさは、サイト共通の画像にだけ付ける', () => {
    const args = toArgs('/', 'ja')
    expect(find(getMetadata({ args }), 'property', 'og:image:width')[0].content).toBe('1200')
    expect(find(getMetadata({ args, ogImage: 'https://example.com/a.png' }), 'property', 'og:image:width')).toEqual([])
  })
})

describe('ページごとの description', () => {
  test('全ページ・全言語で異なる', () => {
    const descriptions = [metaHome, metaImage, metaVideo, metaCrop].flatMap((meta) =>
      ['ja', 'en'].map((lang) => {
        const metadata = meta(toArgs('/', lang) as Parameters<typeof meta>[0]) as MetaDescriptor[]
        return find(metadata, 'name', 'description')[0].content
      })
    )
    expect(new Set(descriptions).size).toBe(8)
  })
})
