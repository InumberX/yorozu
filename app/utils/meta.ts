import type { MetaDescriptor } from 'react-router'
import type { MetaArgs } from 'react-router'

import type { Route } from '~/+types/root'
import { LANG, OG_IMAGE, OG_LOCALE } from '~/config/consts'
import { NO_INDEX, NODE_ENV, SITE_URL } from '~/config/env'
import { getLocalePath, getSiteInfo, normalizePath } from '~/utils/locale'

type Props = {
  args: MetaArgs
  title?: string
  description?: string
  ogImage?: string
  ogType?: 'website' | 'article'
  twitterCard?: 'summary_large_image' | 'summary' | 'player' | 'app'
  canonical?: string
  robots?: 'noindex' | 'nofollow' | 'noindex, nofollow'
  prev?: string
  next?: string
}

export const getMetadata = ({
  args,
  title,
  ogImage,
  ogType = 'website',
  twitterCard = 'summary_large_image',
  canonical,
  robots,
  prev,
  next,
  ...props
}: Props): MetaDescriptor[] => {
  const { matches, location } = args
  const matchData = matches.find((match) => {
    return match.id === 'root'
  })?.loaderData as Route.ComponentProps['loaderData'] | undefined
  const lang = matchData?.lang ?? LANG.JA
  const siteInfo = getSiteInfo({ lang })
  const { SITE_NAME, BASE_TITLE_NOTE, BASE_DESCRIPTION, OG_IMAGE_ALT } = siteInfo
  const baseTitle = `${SITE_NAME} | ${BASE_TITLE_NOTE}`
  const titleText = title ? `${title} | ${SITE_NAME}` : baseTitle
  const description = props.description ?? BASE_DESCRIPTION
  const canonicalUrl = canonical ?? `${SITE_URL}${normalizePath(location.pathname)}`
  const ogImageUrl = ogImage ?? `${SITE_URL}${OG_IMAGE.PATH}`
  // 大きさと代替テキストが分かるのは、サイト共通の画像だけ。
  const ogImageMetadata: MetaDescriptor[] = ogImage
    ? []
    : [
        { property: 'og:image:width', content: String(OG_IMAGE.WIDTH) },
        { property: 'og:image:height', content: String(OG_IMAGE.HEIGHT) },
        { property: 'og:image:alt', content: OG_IMAGE_ALT },
      ]
  // どのページも日英の両方があるので、常に両方を名乗る。x-default は日本語。
  const alternates: MetaDescriptor[] = [
    { hrefLang: LANG.JA, lang: LANG.JA },
    { hrefLang: LANG.EN, lang: LANG.EN },
    { hrefLang: 'x-default', lang: LANG.JA },
  ].map(({ hrefLang, lang: alternateLang }) => ({
    tagName: 'link',
    rel: 'alternate',
    hrefLang,
    href: `${SITE_URL}${getLocalePath({ pathname: location.pathname, lang: alternateLang })}`,
  }))

  const metadata: MetaDescriptor[] = [
    {
      title: titleText,
    },
    {
      name: 'description',
      content: description,
    },
    {
      tagName: 'link',
      rel: 'canonical',
      href: canonicalUrl,
    },
    ...alternates,
    {
      property: 'og:title',
      content: titleText,
    },
    {
      property: 'og:description',
      content: description,
    },
    {
      property: 'og:url',
      content: canonicalUrl,
    },
    {
      property: 'og:site_name',
      content: SITE_NAME,
    },
    {
      property: 'og:locale',
      content: OG_LOCALE[lang],
    },
    {
      property: 'og:locale:alternate',
      content: OG_LOCALE[lang === LANG.EN ? LANG.JA : LANG.EN],
    },
    {
      property: 'og:image',
      content: ogImageUrl,
    },
    ...ogImageMetadata,
    {
      property: 'og:type',
      content: ogType,
    },
    {
      name: 'twitter:card',
      content: twitterCard,
    },
    {
      name: 'twitter:title',
      content: titleText,
    },
    {
      name: 'twitter:description',
      content: description,
    },
    {
      name: 'twitter:image',
      content: ogImageUrl,
    },
  ]

  if (NODE_ENV !== 'production' || NO_INDEX === 'true') {
    metadata.push({
      name: 'robots',
      content: 'noindex, nofollow',
    })
  } else if (robots) {
    metadata.push({
      name: 'robots',
      content: robots,
    })
  }

  if (prev) {
    metadata.push({
      tagName: 'link',
      rel: 'prev',
      href: prev,
    })
  }

  if (next) {
    metadata.push({
      tagName: 'link',
      rel: 'next',
      href: next,
    })
  }

  return metadata
}
