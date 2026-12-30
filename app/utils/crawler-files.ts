import { LANG } from '~/config/consts'
import { PAGES } from '~/config/paths'

// /robots.txt と /sitemap.xml の中身。ルート（app/routes/robots-txt、app/routes/sitemap-xml）が、
// ビルド時の prerender で静的ファイルにする。

/** index させないサイトでは、ページの noindex とそろえて、全体を Disallow にする。 */
export const toRobotsTxt = ({ siteUrl, isIndexable }: { siteUrl: string; isIndexable: boolean }) => {
  return ['User-agent: *', isIndexable ? 'Allow: /' : 'Disallow: /', `Sitemap: ${siteUrl}/sitemap.xml`, ''].join('\n')
}

/** すべてのページを、両方の言語で載せる。hreflang は各ページの head にある（app/utils/meta.ts）。 */
export const toSitemapXml = ({ siteUrl, lastmod }: { siteUrl: string; lastmod: string }) => {
  const urls = Object.values(LANG).flatMap((lang) =>
    Object.values(PAGES).map((page) => `${siteUrl}${page.getUrl({ lang })}`)
  )

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((url) => `  <url><loc>${url}</loc><lastmod>${lastmod}</lastmod></url>`),
    '</urlset>',
    '',
  ].join('\n')
}
