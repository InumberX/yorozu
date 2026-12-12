import { type StyleRule } from '@vanilla-extract/css'

import { getLineColor } from '~/styles/mixins/color.css'
import { getTransition } from '~/styles/mixins/transition.css'
import { cssVariables } from '~/styles/variables/css-variables.css'

// テキスト入力・プルダウンの枠と面。入力中（:focus）は枠を主色に、面を薄い緑に変える。
// フォーカスはこの枠の変化で示すので、ほかの部品のアンバーの輪郭は出さない（docs/design-guideline.md）。
// 部品が自分の selectors を持つときは引数で渡す。スタイルの側で selectors を書くと、ここの
// selectors がまるごと置き換わり、フォーカスとエラーの見た目が消えるため。
export const getFormField = (selectors: NonNullable<StyleRule['selectors']> = {}): StyleRule => {
  return {
    border: `1px solid ${getLineColor(0.3)}`,
    backgroundColor: cssVariables.color.background.base.hex,
    transition: getTransition([
      { property: 'border-color', speed: 0.12 },
      { property: 'background-color', speed: 0.12 },
    ]),

    selectors: {
      '&:focus': {
        outline: 'none',
        borderColor: cssVariables.color.border.primary.hex,
        backgroundColor: cssVariables.color.background.field.hex,
      },

      // 入力中もエラーの色を保つ
      '&[aria-invalid="true"], &[aria-invalid="true"]:focus': {
        borderColor: cssVariables.color.border.error.hex,
      },

      ...selectors,
    },
  }
}
