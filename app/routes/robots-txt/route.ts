import { NO_INDEX, NODE_ENV, SITE_URL } from '~/config/env'
import { toRobotsTxt } from '~/utils/crawler-files'

export const loader = () => {
  return new Response(
    toRobotsTxt({ siteUrl: SITE_URL, isIndexable: NODE_ENV === 'production' && NO_INDEX !== 'true' }),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
  )
}
