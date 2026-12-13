import { createVar, style } from '@vanilla-extract/css'

import { getRgba } from '~/styles/mixins/color.css'
import { getFontSize } from '~/styles/mixins/font.css'
import { getContainerQuery, getMediaQuery } from '~/styles/mixins/media-query.css'
import { getTransition } from '~/styles/mixins/transition.css'
import { visuallyHidden } from '~/styles/mixins/visually-hidden.css'
import { cssVariables } from '~/styles/variables/css-variables.css'
import { fontCaption, fontMediumBold } from '~/styles/variables/font.css'
import { cssLayerComponentUiMiddle } from '~/styles/variables/layers.css'

export const inputRadio = style({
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

// 横にスクロールする並び（layout="scroll"）を、置いた場所の左右の端まで広げる幅。
// 呼び出し側が、外側の余白と同じ値を入れる（入れなければ広げない）。
export const inputRadioScrollBleed = createVar()

// 並べ方・大きさ・書体の修飾。fieldset に付け、中の要素が `${修飾} &` で受ける
export const inputRadio__grid = style({})
export const inputRadio__grid4 = style({})
export const inputRadio__wrap = style({})
export const inputRadio__scroll = style({
  '@layer': {
    [cssLayerComponentUiMiddle]: {
      vars: {
        [inputRadioScrollBleed]: '0px',
      },
    },
  },
})
export const inputRadio__large = style({})
export const inputRadio__small = style({})
export const inputRadio__mono = style({})
export const inputRadio__text = style({})
export const inputRadio__textBold = style({})
export const inputRadio__centered = style({})

export const inputRadio_legend = style({
  '@layer': {
    [cssLayerComponentUiMiddle]: {
      ...fontMediumBold,
      marginBlockEnd: 8,
      paddingInline: 0,
      color: cssVariables.color.font.white.hex,
    },
  },
})

export const inputRadio_legend__hidden = style({
  '@layer': {
    [cssLayerComponentUiMiddle]: {
      ...visuallyHidden,
    },
  },
})

export const inputRadio_items = style({
  '@layer': {
    [cssLayerComponentUiMiddle]: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: 10,

      selectors: {
        [`${inputRadio__small} &`]: {
          gap: 8,
        },

        [`${inputRadio__wrap} &`]: {
          display: 'flex',
          flexWrap: 'wrap',
        },

        [`${inputRadio__scroll} &`]: {
          display: 'flex',
          overflowX: 'auto',
          marginInline: `calc(${inputRadioScrollBleed} * -1)`,
          paddingInline: inputRadioScrollBleed,
          paddingBlockEnd: 4,
        },
      },

      '@container': {
        [getContainerQuery('md')]: {
          selectors: {
            [`${inputRadio__grid4} &`]: {
              gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            },
          },
        },
      },
    },
  },
})

export const inputRadio_input = style({
  '@layer': {
    [cssLayerComponentUiMiddle]: {
      ...visuallyHidden,
    },
  },
})

// 選択肢全体。未選択は枠も面もなく、選ぶと薄い緑の面を敷く。
// 枠は透明で残し、エラーのときだけ色を付ける。
// ラベルの文字の種類と大きさをここで決め、ラベルと印（_mark）が受け継ぐ。
// 印の高さ 1lh がラベルの 1 行分になるようにするため。
export const inputRadio_item = style({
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
      fontFamily: cssVariables.font.family.mono,
      fontSize: getFontSize(16),
      color: cssVariables.color.font.white.hex,
      cursor: 'pointer',
      transition: getTransition([
        { property: 'border-color', speed: 0.12 },
        { property: 'background-color', speed: 0.12 },
      ]),

      selectors: {
        // 小さめの選択肢は高さ 40px を基準にする。1 行なら中身を縦の中央に置く（印は 1 行目にそろったまま）
        [`${inputRadio__small} &`]: {
          alignContent: 'center',
          columnGap: 8,
          minBlockSize: 40,
          paddingBlock: 8,
          paddingInline: 12,
          fontSize: getFontSize(14),
        },

        [`${inputRadio__wrap} &, ${inputRadio__scroll} &`]: {
          flex: 'none',
          whiteSpace: 'nowrap',
        },

        [`${inputRadio__centered} &`]: {
          gridTemplateColumns: 'auto auto',
          justifyContent: 'center',
        },

        [`${inputRadio__text} &, ${inputRadio__textBold} &`]: {
          fontFamily: cssVariables.font.family.main,
          fontSize: getFontSize(13),
        },

        [`${inputRadio__textBold} &`]: {
          fontWeight: cssVariables.font.weight.bold,
        },

        [`&:has(${inputRadio_input}:checked)`]: {
          backgroundColor: getRgba(cssVariables.color.background.primary.rgb, 0.14),
        },

        [`&:has(${inputRadio_input}:focus-visible)`]: {
          outline: `2px solid ${cssVariables.color.border.accent.hex}`,
          outlineOffset: 3,
        },

        [`&:has(${inputRadio_input}[aria-invalid])`]: {
          borderColor: cssVariables.color.border.error.hex,
        },

        [`&:has(${inputRadio_input}:disabled)`]: {
          cursor: 'not-allowed',
        },
      },

      '@media': {
        [getMediaQuery('hover')]: {
          selectors: {
            [`&:hover:has(${inputRadio_input}:enabled:not(:checked))`]: {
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
export const inputRadio_mark = style({
  '@layer': {
    [cssLayerComponentUiMiddle]: {
      display: 'grid',
      placeItems: 'center',
      inlineSize: 14,
      blockSize: '1lh',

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

        [`${inputRadio_input}:checked + &::after`]: {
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

export const inputRadio_body = style({
  '@layer': {
    [cssLayerComponentUiMiddle]: {
      minInlineSize: 0,
    },
  },
})

export const inputRadio_label = style({
  '@layer': {
    [cssLayerComponentUiMiddle]: {
      display: 'block',
    },
  },
})

export const inputRadio_note = style({
  '@layer': {
    [cssLayerComponentUiMiddle]: {
      ...fontCaption,
      display: 'block',
      marginBlockStart: 4,
      // 選択肢全体の等幅の文字を受け継がず、本文の書体に戻す
      fontFamily: cssVariables.font.family.main,
      color: cssVariables.color.font.pale.hex,

      selectors: {
        // ラベルが本文の書体のときは、添え書き（大きさなどの値）を等幅にする
        [`${inputRadio__text} &, ${inputRadio__textBold} &`]: {
          marginBlockStart: 2,
          fontFamily: cssVariables.font.family.mono,
          fontWeight: cssVariables.font.weight.regular,
          color: cssVariables.color.font.subLight.hex,
        },
      },
    },
  },
})

export const inputRadio_helperText = style({
  '@layer': {
    [cssLayerComponentUiMiddle]: {
      ...fontCaption,
      marginBlockStart: 8,
      color: cssVariables.color.font.pale.hex,
    },
  },
})
