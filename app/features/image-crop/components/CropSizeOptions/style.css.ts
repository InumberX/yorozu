import { style } from '@vanilla-extract/css'

import { getFontSize } from '~/styles/mixins/font.css'
import { cssVariables } from '~/styles/variables/css-variables.css'
import { fontCaption, fontMediumBold } from '~/styles/variables/font.css'
import { cssLayerComponentPage } from '~/styles/variables/layers.css'

// 出典: yorozu アーティファクト「yorozu-cyber-net-crop」の STEP 02（項目の間 22px）
export const cropSizeOptions = style({
  '@layer': {
    [cssLayerComponentPage]: {
      display: 'grid',
      gap: 22,
    },
  },
})

// 2 つの数値の入力を「幅 × 高さ px」「横 : 縦」の形に並べる。
// 入力を先に書いて（Tab で続けて移れるように）、区切りの記号は間の列へ置く
export const cropSizeOptions_pair = style({
  '@layer': {
    [cssLayerComponentPage]: {
      display: 'grid',
      gridTemplateAreas: '"first separator second"',
      gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)',
      alignItems: 'center',
      gap: 8,
      marginBlockStart: 10,
    },
  },
})

export const cropSizeOptions_pair__unit = style({
  '@layer': {
    [cssLayerComponentPage]: {
      gridTemplateAreas: '"first separator second unit"',
      gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr) auto',
      marginBlockStart: 0,
    },
  },
})

export const cropSizeOptions_second = style({
  '@layer': {
    [cssLayerComponentPage]: {
      gridArea: 'second',
    },
  },
})

export const cropSizeOptions_separator = style({
  '@layer': {
    [cssLayerComponentPage]: {
      gridArea: 'separator',
      fontFamily: cssVariables.font.family.mono,
      fontSize: getFontSize(16),
      color: cssVariables.color.font.subLight.hex,
    },
  },
})

export const cropSizeOptions_unit = style({
  '@layer': {
    [cssLayerComponentPage]: {
      gridArea: 'unit',
      fontFamily: cssVariables.font.family.mono,
      fontSize: getFontSize(13),
      color: cssVariables.color.font.subLight.hex,
    },
  },
})

export const cropSizeOptions_outputHeader = style({
  '@layer': {
    [cssLayerComponentPage]: {
      display: 'flex',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      gap: 12,
      marginBlockEnd: 8,
    },
  },
})

export const cropSizeOptions_outputLabel = style({
  '@layer': {
    [cssLayerComponentPage]: {
      ...fontMediumBold,
      color: cssVariables.color.font.white.hex,
    },
  },
})

export const cropSizeOptions_outputSource = style({
  '@layer': {
    [cssLayerComponentPage]: {
      ...fontCaption,
      color: cssVariables.color.font.pale.hex,
    },
  },
})

// 拡大して書き出すことの知らせ。書き出しは止めないので、エラーではなく差し色で出す
export const cropSizeOptions_upscale = style({
  '@layer': {
    [cssLayerComponentPage]: {
      ...fontCaption,
      marginBlockStart: 8,
      lineHeight: 1.7,
      color: cssVariables.color.font.accent.hex,
    },
  },
})

export const cropSizeOptions_help = style({
  '@layer': {
    [cssLayerComponentPage]: {
      ...fontCaption,
      marginBlockStart: 8,
      lineHeight: 1.7,
      color: cssVariables.color.font.pale.hex,
    },
  },
})
