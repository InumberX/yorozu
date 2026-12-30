import { IS_INDEXABLE, SITE_URL } from '~/config/env'
import { toRobotsTxt } from '~/utils/crawler-files'

export const loader = () => {
  return new Response(toRobotsTxt({ siteUrl: SITE_URL, isIndexable: IS_INDEXABLE }), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
