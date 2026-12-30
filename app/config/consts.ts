import { SITE_NAME } from '~/config/env'

export const SITE_NAME_JA = SITE_NAME
export const BASE_DESCRIPTION_JA =
  'yorozu（万）は、開発・web制作の「あると嬉しい」便利ツールを集めた Webツールハブです。画像・動画のフォーマット変換など、すべてブラウザ内で完結し、ファイルをサーバーにアップロードせずに処理します。'
export const BASE_TITLE_NOTE_JA = 'ブラウザ完結の便利ツールハブ'

export const SITE_NAME_EN = SITE_NAME
export const BASE_DESCRIPTION_EN =
  'yorozu is a hub of handy tools for developers and web creators. Convert images and videos and more — everything runs in your browser, with no file uploads to any server.'
export const BASE_TITLE_NOTE_EN = 'Browser-based web tool hub'

export const LANG = {
  JA: 'ja',
  EN: 'en',
} as const

// og:locale の値
export const OG_LOCALE = {
  [LANG.JA]: 'ja_JP',
  [LANG.EN]: 'en_US',
} as const

// サイト共通の OGP 画像（1200x630）。画像の文字は日本語なので、代替テキストだけ言語で分ける。
export const OG_IMAGE = {
  PATH: '/assets/img/img-ogp.jpg',
  WIDTH: 1200,
  HEIGHT: 630,
} as const

export const PAGE_INFO = {
  JA: {
    YZ10_100: {
      NAME: 'ホーム',
    },
    YZ20_100: {
      NAME: '画像変換',
      DESCRIPTION:
        'PNG・JPEG の画像を、WebP または AVIF に変換する無料ツールです。品質の調整やロスレスでの書き出しに対応。変換はブラウザ内で完結し、画像をサーバーにアップロードしません。',
    },
    YZ30_100: {
      NAME: '動画変換',
      DESCRIPTION:
        'MP4・MOV の動画を、WebM（VP9 / VP8）に変換する無料ツールです。画質と解像度を選べます。変換はブラウザ内で完結し、動画をサーバーにアップロードしません。',
    },
    YZ40_100: {
      NAME: '画像切り抜き',
      DESCRIPTION:
        '画像を比率や用途に合わせて切り抜き、回転・反転して書き出す無料ツールです。処理はブラウザ内で完結し、画像をサーバーにアップロードしません。',
    },
  },
  EN: {
    YZ10_100: {
      NAME: 'Home',
    },
    YZ20_100: {
      NAME: 'Image Converter',
      DESCRIPTION:
        'A free tool that converts PNG and JPEG images to WebP or AVIF, with adjustable quality and lossless export. Everything runs in your browser, with no uploads.',
    },
    YZ30_100: {
      NAME: 'Video Converter',
      DESCRIPTION:
        'A free tool that converts MP4 and MOV videos to WebM (VP9 or VP8), with a choice of quality and resolution. Everything runs in your browser, with no uploads.',
    },
    YZ40_100: {
      NAME: 'Image Cropper',
      DESCRIPTION:
        'A free tool that crops images to a ratio or a preset size, then rotates, flips and exports them. Everything runs in your browser, with no uploads.',
    },
  },
} as const

export const SITE_INFO = {
  JA: {
    SITE_NAME: SITE_NAME_JA,
    BASE_TITLE_NOTE: BASE_TITLE_NOTE_JA,
    BASE_DESCRIPTION: BASE_DESCRIPTION_JA,
    OG_IMAGE_ALT: 'あらゆるものが揃う器。開発・制作のためのツール集 yorozu',
  },
  EN: {
    SITE_NAME: SITE_NAME_EN,
    BASE_TITLE_NOTE: BASE_TITLE_NOTE_EN,
    BASE_DESCRIPTION: BASE_DESCRIPTION_EN,
    OG_IMAGE_ALT: 'yorozu, a vessel that holds everything: tools for development and web production',
  },
} as const

// 外部サイトへのリンク先。REQUEST はフッターとトップの両方で使う。
export const EXTERNAL_LINKS = {
  // ツールの要望は GitHub の issue で受け付ける（docs/design-guideline.md「デザインの正」）。
  REQUEST: 'https://github.com/InumberX/yorozu/issues',
  GITHUB: 'https://github.com/InumberX',
  AFTERWORKS: 'https://afterworks.jp',
} as const
