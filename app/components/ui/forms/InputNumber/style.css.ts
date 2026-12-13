import { style } from '@vanilla-extract/css'

import { getFontSize } from '~/styles/mixins/font.css'
import { getFormField } from '~/styles/mixins/form-field.css'
import { cssVariables } from '~/styles/variables/css-variables.css'
import { cssLayerComponentUiMiddle } from '~/styles/variables/layers.css'

// 出典: yorozu アーティファクト「yorozu-cyber-net-crop」の出力サイズの入力（高さ 44px 以上、等幅 16px）。
// 枠と面は getFormField。16px 未満にすると iOS Safari が入力時に画面を拡大する。
export const inputNumber = style({
  '@layer': {
    [cssLayerComponentUiMiddle]: {
      display: 'block',
      inlineSize: '100%',
      minInlineSize: 0,
      minBlockSize: 44,
      paddingBlock: 0,
      paddingInline: 10,
      ...getFormField({
        '&:disabled': {
          cursor: 'not-allowed',
        },
      }),
      color: cssVariables.color.font.white.hex,
      fontFamily: cssVariables.font.family.mono,
      fontSize: getFontSize(16),
    },
  },
})
