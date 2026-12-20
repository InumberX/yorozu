import { type InputHTMLAttributes, type ReactNode } from 'react'

import * as styles from './style.css'

import { FormErrorMessage } from '~/components/ui/forms/FormErrorMessage'
import { getDescriptionId, getErrorId, joinIds } from '~/utils/form'

export type InputRadioOption = {
  label: ReactNode
  // ラベルの下に添える短い説明
  note?: ReactNode
}

// 1 つの選択肢の input に渡すもの。Conform の `getCollectionProps` の戻り値の 1 件をそのまま渡せる。
// Conform を使わないときは、id・name・value と checked を渡す（変更は onChange で受ける）。
export const INPUT_RADIO_LAYOUT = {
  GRID: 'grid',
  GRID4: 'grid4',
  WRAP: 'wrap',
  SCROLL: 'scroll',
} as const

export type InputRadioLayout = (typeof INPUT_RADIO_LAYOUT)[keyof typeof INPUT_RADIO_LAYOUT]

export const INPUT_RADIO_SIZE = {
  LARGE: 'large',
  SMALL: 'small',
} as const

export type InputRadioSize = (typeof INPUT_RADIO_SIZE)[keyof typeof INPUT_RADIO_SIZE]

export const INPUT_RADIO_FONT = {
  MONO: 'mono',
  TEXT: 'text',
  TEXT_BOLD: 'textBold',
} as const

export type InputRadioFont = (typeof INPUT_RADIO_FONT)[keyof typeof INPUT_RADIO_FONT]

export type InputRadioInputProps = InputHTMLAttributes<HTMLInputElement> & {
  key?: string
  id: string
  value: string
}

export type InputRadioProps = {
  // フィールドの id（`fields.x.id`）。エラーと説明の ID をここから求める。
  id: string
  // 選択肢ごとの input の props。`getCollectionProps(fields.x, { type: 'radio', options })` の戻り値を渡せる
  inputProps: InputRadioInputProps[]
  // `inputProps` と同じ並びの、各選択肢の表示
  options: InputRadioOption[]
  // 選択肢のまとまりの名前（fieldset の legend）
  legend: ReactNode
  // legend を見せずに、読み上げだけに使う（見出しが別にあるときなど）
  isLegendHidden?: boolean
  // 並べ方。grid: 2 列 / grid4: 2 列、コンテナが md 以上で 4 列 / wrap: 折り返して横に並べる / scroll: 1 行で横にスクロール
  layout?: InputRadioLayout
  // large: 余白が広く、ラベルが大きい / small: 高さ 40px を基準にした小さめの選択肢
  size?: InputRadioSize
  // ラベルの書体。mono: 等幅（形式や比率） / text: 本文の書体 / textBold: 本文の書体の太字
  font?: InputRadioFont
  // 選択肢の中身を中央にそろえる
  isCentered?: boolean
  errors?: string[]
  helperText?: ReactNode
  isDisabled?: boolean
  className?: string
  onChange?: (event: React.ChangeEvent<HTMLInputElement>, newValue: string) => void
}

// 選択肢から 1 つを選ぶラジオボタン。選択肢全体が label なので、どこを押しても選べる。
// 本物の radio を見えない形で重ね、印（円と点）と面は radio の状態から描く。
// 矢印キーでの移動はネイティブの radio の動きのまま。
export const InputRadio = ({
  id,
  inputProps,
  options,
  legend,
  isLegendHidden,
  layout = INPUT_RADIO_LAYOUT.GRID,
  size = INPUT_RADIO_SIZE.LARGE,
  font = INPUT_RADIO_FONT.MONO,
  isCentered,
  errors,
  helperText,
  isDisabled,
  className,
  onChange,
}: InputRadioProps) => {
  const hasErrors = !!errors?.length
  const describedBy = joinIds(hasErrors && getErrorId(id), !!helperText && getDescriptionId(id))

  const legendId = `${id}-legend`

  return (
    // fieldset のままラジオボタンのグループとして読ませる。名前は見えている legend から取る。
    <fieldset
      role="radiogroup"
      className={[
        styles.inputRadio,
        layout !== INPUT_RADIO_LAYOUT.GRID && styles[`inputRadio__${layout}`],
        size !== INPUT_RADIO_SIZE.LARGE && styles[`inputRadio__${size}`],
        font !== INPUT_RADIO_FONT.MONO && styles[`inputRadio__${font}`],
        isCentered && styles.inputRadio__centered,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      aria-labelledby={legendId}
      aria-describedby={describedBy}
      disabled={isDisabled}
    >
      <legend
        id={legendId}
        className={[styles.inputRadio_legend, isLegendHidden && styles.inputRadio_legend__hidden]
          .filter(Boolean)
          .join(' ')}
      >
        {legend}
      </legend>

      <div className={styles.inputRadio_items}>
        {inputProps.map(({ key, ...props }, i) => {
          const option = options[i]
          // 添え書きはラジオボタンの名前に混ぜず、説明として読ませる
          const labelId = `${props.id}-label`
          const noteId = option?.note ? `${props.id}-note` : undefined

          return (
            <label key={key ?? props.id} className={styles.inputRadio_item}>
              <input
                {...props}
                type="radio"
                className={styles.inputRadio_input}
                aria-invalid={hasErrors || undefined}
                aria-labelledby={labelId}
                aria-describedby={noteId}
                onChange={(event) => {
                  onChange?.(event, event.currentTarget.value)
                }}
              />
              <span aria-hidden="true" className={styles.inputRadio_mark} />
              <span className={styles.inputRadio_body}>
                <span id={labelId} className={styles.inputRadio_label}>
                  {option?.label}
                </span>
                {option?.note && (
                  <span id={noteId} className={styles.inputRadio_note}>
                    {option.note}
                  </span>
                )}
              </span>
            </label>
          )
        })}
      </div>

      {helperText && (
        <p id={getDescriptionId(id)} className={styles.inputRadio_helperText}>
          {helperText}
        </p>
      )}

      <FormErrorMessage id={getErrorId(id)} errors={errors} />
    </fieldset>
  )
}
