import { style } from '@vanilla-extract/css'

import { getLineColor } from '~/styles/mixins/color.css'
import { getCornerMark } from '~/styles/mixins/corner-mark.css'
import { getFontSize } from '~/styles/mixins/font.css'
import { getContainerQuery } from '~/styles/mixins/media-query.css'
import { getClampPx } from '~/styles/mixins/size.css'
import { cssVariables } from '~/styles/variables/css-variables.css'
import { fontMedium, fontSmall } from '~/styles/variables/font.css'
import { cssLayerComponentPage } from '~/styles/variables/layers.css'

const LINE = `1px solid ${getLineColor(0.3)}`

export const cropPanel = style({
  '@layer': {
    [cssLayerComponentPage]: {},
  },
})

// 選んだファイルを受けるだけの input。操作は見えている「画像を選択」で受ける
export const cropPanel_fileInput = style({
  '@layer': {
    [cssLayerComponentPage]: {
      display: 'none',
    },
  },
})

// lg 以上: 左の列（幅 380px）に STEP 01・02、右の列に STEP 03・04（デザインの PC）
// lg 未満: STEP 01〜04 を縦に積む（デザインの SP）
export const cropPanel_columns = style({
  '@layer': {
    [cssLayerComponentPage]: {
      display: 'grid',

      '@container': {
        [getContainerQuery('lg')]: {
          gridTemplateColumns: '380px minmax(0, 1fr)',
        },
      },
    },
  },
})

export const cropPanel_column = style({
  '@layer': {
    [cssLayerComponentPage]: {
      position: 'relative',
      minInlineSize: 0,

      selectors: {
        '& + &': {
          borderBlockStart: LINE,
        },
      },

      '@container': {
        [getContainerQuery('lg')]: {
          selectors: {
            '& + &': {
              borderBlockStart: 'none',
              borderInlineStart: LINE,
            },

            // 列の境目と上の罫線が交わるところに「＋」を置く
            '& + &::before': getCornerMark({ shape: 'cross', corners: ['topLeft'] }),
          },
        },
      },
    },
  },
})

// 出典: yorozu アーティファクトの手順の余白（PC 26px 28px 28px / SP 22px 20px 24px）
export const cropPanel_step = style({
  '@layer': {
    [cssLayerComponentPage]: {
      minInlineSize: 0,
      paddingBlock: `${getClampPx(22, 26)} ${getClampPx(24, 28)}`,
      paddingInline: getClampPx(20, 28),

      selectors: {
        '& + &': {
          borderBlockStart: LINE,
        },
      },
    },
  },
})

export const cropPanel_help = style({
  '@layer': {
    [cssLayerComponentPage]: {
      ...fontMedium,
      marginBlockEnd: 14,
      lineHeight: 1.8,
      color: cssVariables.color.font.pale.hex,
    },
  },
})

// 読み込みの案内。ドロップ欄が右にあるとき（lg 以上）だけドロップに触れる
export const cropPanel_helpWide = style({
  '@layer': {
    [cssLayerComponentPage]: {
      display: 'none',

      '@container': {
        [getContainerQuery('lg')]: {
          display: 'inline',
        },
      },
    },
  },
})

export const cropPanel_helpNarrow = style({
  '@layer': {
    [cssLayerComponentPage]: {
      '@container': {
        [getContainerQuery('lg')]: {
          display: 'none',
        },
      },
    },
  },
})

// 「画像を選択」。lg 未満は幅いっぱいにする（デザインの SP）
export const cropPanel_pick = style({
  '@layer': {
    [cssLayerComponentPage]: {
      inlineSize: '100%',

      '@container': {
        [getContainerQuery('lg')]: {
          inlineSize: 'auto',
        },
      },
    },
  },
})

export const cropPanel_limit = style({
  '@layer': {
    [cssLayerComponentPage]: {
      ...fontSmall,
      marginBlockStart: 14,
      lineHeight: 1.8,
      color: cssVariables.color.font.pale.hex,
    },
  },
})

export const cropPanel_accept = style({
  '@layer': {
    [cssLayerComponentPage]: {
      fontFamily: cssVariables.font.family.mono,
      fontSize: getFontSize(12),
      color: cssVariables.color.font.subLight.hex,
    },
  },
})

export const cropPanel_controls = style({
  '@layer': {
    [cssLayerComponentPage]: {},
  },
})

// 画像を読み込むまでの操作部（デザインの opacity 0.4）
export const cropPanel_controls__inactive = style({
  '@layer': {
    [cssLayerComponentPage]: {
      opacity: cssVariables.opacity.disabled,
    },
  },
})
