import { describe, expect, test } from 'vitest'

import config from '../../react-router.config'

import { toRobotsTxt, toSitemapXml } from '~/utils/crawler-files'

const siteUrl = 'https://yorozu.test'

describe('toRobotsTxt', () => {
  test('index させるサイトは許可し、サイトマップを示す', () => {
    expect(toRobotsTxt({ siteUrl, isIndexable: true })).toBe(
      'User-agent: *\nAllow: /\nSitemap: https://yorozu.test/sitemap.xml\n'
    )
  })

  test('index させないサイトは全体を拒否する', () => {
    expect(toRobotsTxt({ siteUrl, isIndexable: false })).toContain('\nDisallow: /\n')
  })
})

describe('toSitemapXml', () => {
  const xml = toSitemapXml({ siteUrl, lastmod: '2026-12-30T00:00:00.000Z' })

  test('prerender するすべてのページを、末尾スラッシュなしで載せる', () => {
    const paths = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map(([, loc]) => loc.slice(siteUrl.length))
    const pages = (config.prerender as string[]).filter((path) => !/\.(?:txt|xml)$/.test(path))
    expect(paths.sort()).toEqual([...pages].sort())
  })

  test('XML として読め、lastmod を持つ', () => {
    const document = new DOMParser().parseFromString(xml, 'application/xml')
    expect(document.querySelector('parsererror')).toBe(null)
    expect(document.querySelector('lastmod')?.textContent).toBe('2026-12-30T00:00:00.000Z')
  })
})
