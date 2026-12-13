import { style } from '@vanilla-extract/css'

import { inputRadioScrollBleed } from '~/components/ui/forms/InputRadio/style.css'
import { buttonReset } from '~/styles/mixins/button-reset.css'
import { getLineColor, getRgba } from '~/styles/mixins/color.css'
import { getFontSize } from '~/styles/mixins/font.css'
import { getContainerQuery, getMediaQuery } from '~/styles/mixins/media-query.css'
import { getClampPx } from '~/styles/mixins/size.css'
import { getTransition } from '~/styles/mixins/transition.css'
import { cssVariables } from '~/styles/variables/css-variables.css'
import { fontCaption, fontSmall } from '~/styles/variables/font.css'
import { cssLayerComponentPage } from '~/styles/variables/layers.css'

// プレビューの領域の縦横比。デザインの SP（300 × 240）と PC（700 × 440）
const STAGE_ASPECT_NARROW = '5 / 4'
const STAGE_ASPECT_WIDE = '35 / 22'

const stageBox = {
  inlineSize: '100%',
  aspectRatio: STAGE_ASPECT_NARROW,

  '@container': {
    [getContainerQuery('lg')]: {
      aspectRatio: STAGE_ASPECT_WIDE,
    },
  },
} as const

// lg 以上: ドロップ欄（デザインの PC）。lg 未満は出さない
export const cropStage_drop = style({
  '@layer': {
    [cssLayerComponentPage]: {
      display: 'none',
      ...stageBox,
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 14,
      border: `1px dashed ${getLineColor(0.55)}`,
      textAlign: 'center',
      transition: getTransition([{ property: 'border-color' }, { property: 'background-color' }]),

      '@container': {
        [getContainerQuery('lg')]: {
          display: 'flex',
          aspectRatio: STAGE_ASPECT_WIDE,
        },
      },
    },
  },
})

export const cropStage_drop__dragOver = style({
  '@layer': {
    [cssLayerComponentPage]: {
      borderColor: cssVariables.color.border.primary.hex,
      backgroundColor: getRgba(cssVariables.color.background.primary.rgb, 0.06),
    },
  },
})

export const cropStage_dropIcon = style({
  '@layer': {
    [cssLayerComponentPage]: {
      color: cssVariables.color.font.primary.hex,
    },
  },
})

export const cropStage_dropTitle = style({
  '@layer': {
    [cssLayerComponentPage]: {
      fontSize: getFontSize(16),
      fontWeight: cssVariables.font.weight.bold,
      color: cssVariables.color.font.white.hex,
    },
  },
})

export const cropStage_dropOr = style({
  '@layer': {
    [cssLayerComponentPage]: {
      ...fontSmall,
      color: cssVariables.color.font.pale.hex,
    },
  },
})

// lg 未満: 読み込む前の案内（デザインの SP）。lg 以上はドロップ欄を出す
export const cropStage_empty = style({
  '@layer': {
    [cssLayerComponentPage]: {
      ...fontSmall,
      ...stageBox,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      paddingInline: 24,
      border: `1px dashed ${getLineColor(0.4)}`,
      lineHeight: 1.8,
      textAlign: 'center',
      color: cssVariables.color.font.pale.hex,

      '@container': {
        [getContainerQuery('lg')]: {
          display: 'none',
        },
      },
    },
  },
})

// サイズの切り替え。プレビューを見たまま選べるよう、lg 未満でだけプレビューの上に出す。
// 横にスクロールする行は、手順の左右の余白の分だけ端まで広げる
export const cropStage_quick = style({
  '@layer': {
    [cssLayerComponentPage]: {
      marginBlockEnd: 12,
      vars: {
        [inputRadioScrollBleed]: getClampPx(20, 28),
      },

      '@container': {
        [getContainerQuery('lg')]: {
          display: 'none',
        },
      },
    },
  },
})

export const cropStage_stage = style({
  '@layer': {
    [cssLayerComponentPage]: {
      ...stageBox,
      position: 'relative',
      overflow: 'hidden',
      backgroundColor: cssVariables.color.background.darkest.hex,
      // ドラッグでページがスクロールしたり、文字が選ばれたりしないように
      touchAction: 'none',
      userSelect: 'none',
    },
  },
})

export const cropStage_stage__dragOver = style({
  '@layer': {
    [cssLayerComponentPage]: {
      outline: `1px dashed ${cssVariables.color.border.primary.hex}`,
      outlineOffset: -1,
    },
  },
})

export const cropStage_image = style({
  '@layer': {
    [cssLayerComponentPage]: {
      position: 'absolute',
      display: 'block',
      transformOrigin: 'center',
      pointerEvents: 'none',
    },
  },
})

// 切り抜き枠。外側を暗くし（rgba(2, 4, 5, 0.66)）、1px の主色の線で囲む
export const cropStage_frame = style({
  '@layer': {
    [cssLayerComponentPage]: {
      position: 'absolute',
      border: `1px solid ${cssVariables.color.border.primary.hex}`,
      boxShadow: '0 0 0 9999px rgba(2, 4, 5, 0.66)',
      cursor: 'grab',

      selectors: {
        // 枠の中にフォーカスの輪郭を引く（外に引くと、暗くした部分に隠れて見えにくい）
        '&:focus-visible': {
          outlineOffset: -4,
        },
      },
    },
  },
})

export const cropStage_frame__dragging = style({
  '@layer': {
    [cssLayerComponentPage]: {
      cursor: 'grabbing',
    },
  },
})

// 三分割線
const THIRD_LINE = 'rgba(255, 255, 255, 0.35)'
export const cropStage_grid = style({
  '@layer': {
    [cssLayerComponentPage]: {
      position: 'absolute',
      inset: 0,
      backgroundImage: [
        `linear-gradient(to right, transparent calc(100% / 3), ${THIRD_LINE} calc(100% / 3), ${THIRD_LINE} calc(100% / 3 + 1px), transparent calc(100% / 3 + 1px))`,
        `linear-gradient(to right, transparent calc(200% / 3), ${THIRD_LINE} calc(200% / 3), ${THIRD_LINE} calc(200% / 3 + 1px), transparent calc(200% / 3 + 1px))`,
        `linear-gradient(to bottom, transparent calc(100% / 3), ${THIRD_LINE} calc(100% / 3), ${THIRD_LINE} calc(100% / 3 + 1px), transparent calc(100% / 3 + 1px))`,
        `linear-gradient(to bottom, transparent calc(200% / 3), ${THIRD_LINE} calc(200% / 3), ${THIRD_LINE} calc(200% / 3 + 1px), transparent calc(200% / 3 + 1px))`,
      ].join(', '),
      pointerEvents: 'none',
    },
  },
})

// 四隅のハンドル。見た目は 10px の四角、押せる範囲はその外側に広げる（指で掴みやすいように）
export const cropStage_handle = style({
  '@layer': {
    [cssLayerComponentPage]: {
      position: 'absolute',
      inlineSize: 10,
      blockSize: 10,
      backgroundColor: cssVariables.color.background.primary.hex,

      selectors: {
        '&::before': {
          content: '""',
          position: 'absolute',
          inset: -12,
        },
      },
    },
  },
})

export const cropStage_handle__nw = style({
  '@layer': {
    [cssLayerComponentPage]: {
      insetBlockStart: -5,
      insetInlineStart: -5,
      cursor: 'nwse-resize',
    },
  },
})

export const cropStage_handle__ne = style({
  '@layer': {
    [cssLayerComponentPage]: {
      insetBlockStart: -5,
      insetInlineEnd: -5,
      cursor: 'nesw-resize',
    },
  },
})

export const cropStage_handle__sw = style({
  '@layer': {
    [cssLayerComponentPage]: {
      insetBlockEnd: -5,
      insetInlineStart: -5,
      cursor: 'nesw-resize',
    },
  },
})

export const cropStage_handle__se = style({
  '@layer': {
    [cssLayerComponentPage]: {
      insetBlockEnd: -5,
      insetInlineEnd: -5,
      cursor: 'nwse-resize',
    },
  },
})

// 切り抜く範囲のピクセル数。枠の左上の外側に出す
export const cropStage_size = style({
  '@layer': {
    [cssLayerComponentPage]: {
      position: 'absolute',
      insetBlockEnd: '100%',
      insetInlineStart: -1,
      marginBlockEnd: 4,
      paddingBlock: 2,
      paddingInline: 6,
      backgroundColor: cssVariables.color.background.primary.hex,
      color: cssVariables.color.font.dark.hex,
      fontFamily: cssVariables.font.family.mono,
      fontSize: getFontSize(12),
      lineHeight: 1.4,
      whiteSpace: 'nowrap',
      pointerEvents: 'none',
    },
  },
})

export const cropStage_size__inside = style({
  '@layer': {
    [cssLayerComponentPage]: {
      insetBlockStart: 6,
      insetBlockEnd: 'auto',
      insetInlineStart: 6,
      marginBlockEnd: 0,
    },
  },
})

export const cropStage_slider = style({
  '@layer': {
    [cssLayerComponentPage]: {
      marginBlockStart: 16,
    },
  },
})

export const cropStage_tools = style({
  '@layer': {
    [cssLayerComponentPage]: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 8,
      marginBlockStart: 12,
    },
  },
})

// 回転・反転のボタン。lg 以上 40px、lg 未満は指で押しやすい 44px（デザインの PC / SP）
export const cropStage_tool = style({
  '@layer': {
    [cssLayerComponentPage]: {
      ...buttonReset,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      inlineSize: 44,
      blockSize: 44,
      border: `1px solid ${getLineColor(0.3)}`,
      color: cssVariables.color.font.primary.hex,
      cursor: 'pointer',
      transition: getTransition([{ property: 'background-color' }]),

      selectors: {
        '&[aria-pressed="true"]': {
          backgroundColor: getRgba(cssVariables.color.background.primary.rgb, 0.14),
        },
      },

      '@container': {
        [getContainerQuery('lg')]: {
          inlineSize: 40,
          blockSize: 40,
        },
      },

      '@media': {
        [getMediaQuery('hover')]: {
          selectors: {
            '&:hover': {
              backgroundColor: getRgba(cssVariables.color.background.primary.rgb, 0.12),
            },
          },
        },
      },
    },
  },
})

export const cropStage_center = style({
  '@layer': {
    [cssLayerComponentPage]: {
      ...buttonReset,
      ...fontSmall,
      marginInlineStart: 'auto',
      minBlockSize: 44,
      paddingBlock: 4,
      color: cssVariables.color.font.primary.hex,
      textDecoration: 'underline',
      textUnderlineOffset: 3,
      cursor: 'pointer',
      transition: getTransition([{ property: 'color' }]),

      '@media': {
        [getMediaQuery('hover')]: {
          selectors: {
            '&:hover': {
              color: cssVariables.color.font.primaryLight.hex,
            },
          },
        },
      },
    },
  },
})

export const cropStage_help = style({
  '@layer': {
    [cssLayerComponentPage]: {
      ...fontCaption,
      marginBlockStart: 6,
      lineHeight: 1.7,
      color: cssVariables.color.font.pale.hex,
    },
  },
})
