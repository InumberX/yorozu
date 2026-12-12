import { style } from '@vanilla-extract/css'

import { getRgba } from '~/styles/mixins/color.css'
import { getFontSize } from '~/styles/mixins/font.css'
import { getMediaQuery } from '~/styles/mixins/media-query.css'
import { getTransition } from '~/styles/mixins/transition.css'
import { visuallyHidden } from '~/styles/mixins/visually-hidden.css'
import { cssVariables } from '~/styles/variables/css-variables.css'
import { fontCaption, fontMediumBold } from '~/styles/variables/font.css'
import { cssLayerComponentUiMiddle } from '~/styles/variables/layers.css'

export const inputRadioCard = style({
  '@layer': {
    [cssLayerComponentUiMiddle]: {
      minInlineSize: 0,
      marginInline: 0,
      paddingBlock: 0,
      paddingInline: 0,
      border: 'none',

      selectors: {
        '&:disabled': {
          opacity: cssVariables.opacity.disabled,
        },
      },
    },
  },
})

export const inputRadioCard_legend = style({
  '@layer': {
    [cssLayerComponentUiMiddle]: {
      ...fontMediumBold,
      marginBlockEnd: 8,
      paddingInline: 0,
      color: cssVariables.color.font.white.hex,
    },
  },
})

export const inputRadioCard_items = style({
  '@layer': {
    [cssLayerComponentUiMiddle]: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: 10,
    },
  },
})

export const inputRadioCard_input = style({
  '@layer': {
    [cssLayerComponentUiMiddle]: {
      ...visuallyHidden,
    },
  },
})

// 選択肢全体。未選択は枠も面もなく、選ぶと薄い緑の面を敷く。
// 枠は透明で残し、エラーのときだけ色を付ける。
export const inputRadioCard_item = style({
  '@layer': {
    [cssLayerComponentUiMiddle]: {
      position: 'relative',
      display: 'grid',
      gridTemplateColumns: 'auto minmax(0, 1fr)',
      alignItems: 'start',
      columnGap: 10,
      paddingBlock: 12,
      paddingInline: 14,
      border: '1px solid transparent',
      backgroundColor: 'transparent',
      color: cssVariables.color.font.white.hex,
      cursor: 'pointer',
      transition: getTransition([
        { property: 'border-color', speed: 0.12 },
        { property: 'background-color', speed: 0.12 },
      ]),

      selectors: {
        [`&:has(${inputRadioCard_input}:checked)`]: {
          backgroundColor: getRgba(cssVariables.color.background.primary.rgb, 0.14),
        },

        [`&:has(${inputRadioCard_input}:focus-visible)`]: {
          outline: `2px solid ${cssVariables.color.border.accent.hex}`,
          outlineOffset: 3,
        },

        [`&:has(${inputRadioCard_input}[aria-invalid])`]: {
          borderColor: cssVariables.color.border.error.hex,
        },

        [`&:has(${inputRadioCard_input}:disabled)`]: {
          cursor: 'not-allowed',
        },
      },

      '@media': {
        [getMediaQuery('hover')]: {
          selectors: {
            [`&:hover:has(${inputRadioCard_input}:enabled:not(:checked))`]: {
              backgroundColor: getRgba(cssVariables.color.background.primary.rgb, 0.1),
            },
          },
        },
      },
    },
  },
})

// 印（直径 14px の円と、選ぶと現れる直径 6px の点）。
// 高さをラベルの 1 行分（1lh）にして中央に置くので、ラベルの 1 行目の高さにそろう
// （1 行のラベルでは縦の中央、添え書きのある 2 行では左上になる）。
export const inputRadioCard_mark = style({
  '@layer': {
    [cssLayerComponentUiMiddle]: {
      display: 'grid',
      placeItems: 'center',
      inlineSize: 14,
      blockSize: '1lh',
      // 1lh をラベルの行の高さにするため、ラベルと同じ文字の大きさにする
      fontFamily: cssVariables.font.family.mono,
      fontSize: getFontSize(16),

      selectors: {
        '&::before, &::after': {
          content: '""',
          gridArea: '1 / 1',
          borderRadius: '50%',
        },

        '&::before': {
          inlineSize: 14,
          blockSize: 14,
          border: `1px solid ${cssVariables.color.border.primary.hex}`,
        },

        '&::after': {
          inlineSize: 6,
          blockSize: 6,
          backgroundColor: cssVariables.color.background.primary.hex,
          transform: 'scale(0)',
          transition: getTransition([{ property: 'transform', speed: 0.12 }]),
        },

        [`${inputRadioCard_input}:checked + &::after`]: {
          transform: 'scale(1)',
        },
      },

      '@media': {
        [getMediaQuery('reduced-motion')]: {
          selectors: {
            '&::after': {
              transition: 'none',
            },
          },
        },
      },
    },
  },
})

export const inputRadioCard_body = style({
  '@layer': {
    [cssLayerComponentUiMiddle]: {
      minInlineSize: 0,
    },
  },
})

export const inputRadioCard_label = style({
  '@layer': {
    [cssLayerComponentUiMiddle]: {
      display: 'block',
      fontFamily: cssVariables.font.family.mono,
      fontSize: getFontSize(16),
    },
  },
})

export const inputRadioCard_note = style({
  '@layer': {
    [cssLayerComponentUiMiddle]: {
      ...fontCaption,
      display: 'block',
      marginBlockStart: 4,
      color: cssVariables.color.font.pale.hex,
    },
  },
})

export const inputRadioCard_helperText = style({
  '@layer': {
    [cssLayerComponentUiMiddle]: {
      ...fontCaption,
      marginBlockStart: 8,
      color: cssVariables.color.font.pale.hex,
    },
  },
})
