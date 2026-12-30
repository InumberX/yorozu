import { LASTMOD, SITE_URL } from '~/config/env'
import { toSitemapXml } from '~/utils/crawler-files'

export const loader = () => {
  return new Response(toSitemapXml({ siteUrl: SITE_URL, lastmod: LASTMOD }), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  })
}
