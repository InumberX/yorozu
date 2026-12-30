export const NODE_ENV = import.meta.env.VITE_NODE_ENV
export const NO_INDEX = import.meta.env.VITE_NO_INDEX
// 検索エンジンに載せてよいビルドか。ページの noindex と robots.txt の両方が、これで決まる。
export const IS_INDEXABLE = NODE_ENV === 'production' && NO_INDEX !== 'true'
export const SITE_URL = import.meta.env.VITE_SITE_URL
export const SITE_NAME = import.meta.env.VITE_SITE_NAME
export const GOOGLE_ANALYTICS_ID = import.meta.env.VITE_GOOGLE_ANALYTICS_ID
export const CACHE_BUSTER = import.meta.env.VITE_CACHE_BUSTER
export const LASTMOD = import.meta.env.VITE_LASTMOD
