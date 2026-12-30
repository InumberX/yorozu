import type { MetaArgs } from 'react-router'
import { afterEach, describe, expect, test, vi } from 'vitest'

// ビルド時に埋め込む値を差し替えてから、ルートを読み込み直す。
const stubBuildEnv = (env: Record<string, string>) => {
  vi.resetModules()
  vi.stubEnv('VITE_SITE_URL', 'https://yorozu.test')
  Object.entries(env).forEach(([key, value]) => vi.stubEnv(key, value))
}

const getRobotsTxt = async () => {
  const { loader } = await import('~/routes/robots-txt/route')
  return loader()
}

const hasNoindex = async () => {
  const { getMetadata } = await import('~/utils/meta')
  const args = { matches: [], location: { pathname: '/' } } as unknown as MetaArgs
  return getMetadata({ args }).some((item) => 'name' in item && item.name === 'robots')
}

describe('画面を持たないルート', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  test.each([
    { nodeEnv: 'production', noIndex: '', isIndexable: true },
    { nodeEnv: 'production', noIndex: 'false', isIndexable: true },
    { nodeEnv: 'production', noIndex: 'true', isIndexable: false },
    { nodeEnv: 'development', noIndex: '', isIndexable: false },
  ])(
    'NODE_ENV=$nodeEnv, NO_INDEX=$noIndex の robots.txt とページの noindex がそろう（index 可: $isIndexable）',
    async ({ nodeEnv, noIndex, isIndexable }) => {
      stubBuildEnv({ VITE_NODE_ENV: nodeEnv, VITE_NO_INDEX: noIndex })
      const response = await getRobotsTxt()
      expect(response.headers.get('Content-Type')).toBe('text/plain; charset=utf-8')
      expect(await response.text()).toBe(
        `User-agent: *\n${isIndexable ? 'Allow' : 'Disallow'}: /\nSitemap: https://yorozu.test/sitemap.xml\n`
      )
      expect(await hasNoindex()).toBe(!isIndexable)
    }
  )

  test('sitemap.xml は、サイトの URL とビルドした日時を載せる', async () => {
    stubBuildEnv({ VITE_LASTMOD: '2026-12-30T00:00:00.000Z' })
    const { loader } = await import('~/routes/sitemap-xml/route')
    const response = loader()
    expect(response.headers.get('Content-Type')).toBe('application/xml; charset=utf-8')
    expect(await response.text()).toContain(
      '<url><loc>https://yorozu.test/image</loc><lastmod>2026-12-30T00:00:00.000Z</lastmod></url>'
    )
  })
})
