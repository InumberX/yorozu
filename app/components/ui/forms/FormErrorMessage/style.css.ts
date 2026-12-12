import { style } from '@vanilla-extract/css'

import { cssVariables } from '~/styles/variables/css-variables.css'
import { fontSmall } from '~/styles/variables/font.css'
import { cssLayerComponentUiLow } from '~/styles/variables/layers.css'

export const formErrorMessage = style({
  '@layer': {
    [cssLayerComponentUiLow]: {
      ...fontSmall,
      lineHeight: 1.7,
      color: cssVariables.color.font.error.hex,
    },
  },
})

export const formErrorMessage_items = style({
  '@layer': {
    [cssLayerComponentUiLow]: {
      marginBlockStart: 8,
      listStyle: 'none',
    },
  },
})

export const formErrorMessage_item = style({
  '@layer': {
    [cssLayerComponentUiLow]: {
      display: 'grid',
      gridTemplateColumns: 'auto minmax(0, 1fr)',
      alignItems: 'start',
      columnGap: 8,
    },
  },
})

// 印の置き場。高さを文言の 1 行分（1lh）にして中央に置き、1 行目の高さにそろえる。
export const formErrorMessage_mark = style({
  '@layer': {
    [cssLayerComponentUiLow]: {
      display: 'grid',
      placeItems: 'center',
      blockSize: '1lh',
    },
  },
})

// SvgIcon と同じレイヤーなので、置き場の子として指定して大きさを上書きする。
export const formErrorMessage_icon = style({
  '@layer': {
    [cssLayerComponentUiLow]: {
      selectors: {
        [`${formErrorMessage_mark} &`]: {
          display: 'block',
          inlineSize: 16,
        },
      },
    },
  },
})
