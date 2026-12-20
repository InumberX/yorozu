import { style } from '@vanilla-extract/css'

import { cssVariables } from '~/styles/variables/css-variables.css'
import { fontSmall } from '~/styles/variables/font.css'
import { cssLayerComponentUiLow } from '~/styles/variables/layers.css'

export const baseAlert = style({
  '@layer': {
    [cssLayerComponentUiLow]: {
      ...fontSmall,
      display: 'grid',
      gridTemplateColumns: 'auto minmax(0, 1fr)',
      alignItems: 'start',
      columnGap: 8,
      lineHeight: 1.8,
      color: cssVariables.color.font.error.hex,
      textAlign: 'start',
    },
  },
})

export const baseAlert__inline = style({
  '@layer': {
    [cssLayerComponentUiLow]: {},
  },
})

export const baseAlert__box = style({
  '@layer': {
    [cssLayerComponentUiLow]: {
      paddingBlock: 10,
      paddingInline: 12,
      border: `1px solid ${cssVariables.color.border.error.hex}`,
    },
  },
})

// 印の置き場。高さを文言の 1 行分（1lh）にして中央に置き、1 行目の高さにそろえる。
export const baseAlert_mark = style({
  '@layer': {
    [cssLayerComponentUiLow]: {
      display: 'grid',
      placeItems: 'center',
      blockSize: '1lh',
    },
  },
})

// SvgIcon と同じレイヤーなので、置き場の子として指定して大きさを上書きする。
export const baseAlert_icon = style({
  '@layer': {
    [cssLayerComponentUiLow]: {
      selectors: {
        [`${baseAlert_mark} &`]: {
          display: 'block',
          inlineSize: 16,
        },
      },
    },
  },
})

export const baseAlert_text = style({
  '@layer': {
    [cssLayerComponentUiLow]: {
      minInlineSize: 0,
      overflowWrap: 'anywhere',
    },
  },
})
