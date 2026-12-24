import { LANG } from '~/config/consts'
import enCommon from '~/locales/en/common.json'
import enPagesYZ10_100 from '~/locales/en/pages/YZ10_100.json'
import enPagesYZ20_100 from '~/locales/en/pages/YZ20_100.json'
import enPagesYZ30_100 from '~/locales/en/pages/YZ30_100.json'
import enPagesYZ40_100 from '~/locales/en/pages/YZ40_100.json'
import jaCommon from '~/locales/ja/common.json'
import jaPagesYZ10_100 from '~/locales/ja/pages/YZ10_100.json'
import jaPagesYZ20_100 from '~/locales/ja/pages/YZ20_100.json'
import jaPagesYZ30_100 from '~/locales/ja/pages/YZ30_100.json'
import jaPagesYZ40_100 from '~/locales/ja/pages/YZ40_100.json'

export const i18n = {
  supportedLngs: [LANG.EN, LANG.JA],
  fallbackLng: LANG.JA,
  // 空の文言は「出さない」の意味で使う（英語版のタグライン）。false だと日本語の文言が代わりに出る
  returnEmptyString: true,
  defaultNS: 'common',
  // React が描画するときにエスケープするため、i18next ではエスケープしない。
  // エスケープすると、差し込んだ値の「/」などが「&#x2F;」のまま画面や aria-label に出る。
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
  resources: {
    en: {
      common: enCommon,
      'pages/YZ10_100': enPagesYZ10_100,
      'pages/YZ20_100': enPagesYZ20_100,
      'pages/YZ30_100': enPagesYZ30_100,
      'pages/YZ40_100': enPagesYZ40_100,
    },
    ja: {
      common: jaCommon,
      'pages/YZ10_100': jaPagesYZ10_100,
      'pages/YZ20_100': jaPagesYZ20_100,
      'pages/YZ30_100': jaPagesYZ30_100,
      'pages/YZ40_100': jaPagesYZ40_100,
    },
  },
}

// All namespaces bundled in the i18n resources. Resources are provided inline
// (no backend), so the full set is always available in the store regardless of
// which subset is requested at init time.
export const i18nNamespaces = Object.keys(i18n.resources[LANG.JA])
