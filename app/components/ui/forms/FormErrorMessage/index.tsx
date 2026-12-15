import * as styles from './style.css'

import { SVG_ICON_VARIANT, SvgIcon } from '~/components/ui/icons/SvgIcon'

export type FormErrorMessageProps = {
  // 入力の aria-describedby から指す ID。Conform の `field.errorId` を渡す。
  id: string
  errors?: string[]
  className?: string
}

// 入力の下に出すエラーメッセージ。
// エラーがないときも要素は残し、隠さない（aria-describedby の参照先が消えないように、また
// aria-live の領域が最初からあることで、後から入った文言を読み上げさせるため）。
// 中身がないときは高さが 0 になる。エラーとの間の余白は、エラーの一覧の側に付ける。
// 文言の左に「!」の印を置く。色だけに頼らずエラーとわかるようにするためで、読み上げからは外す。
export const FormErrorMessage = ({ id, errors, className }: FormErrorMessageProps) => {
  const hasErrors = !!errors?.length

  return (
    <div id={id} aria-live="polite" className={[styles.formErrorMessage, className].filter(Boolean).join(' ')}>
      {hasErrors && (
        <ul className={styles.formErrorMessage_items}>
          {errors.map((error, i) => (
            <li key={`${i}-${error}`} className={styles.formErrorMessage_item}>
              <span className={styles.formErrorMessage_mark}>
                <SvgIcon variant={SVG_ICON_VARIANT.ERROR} className={styles.formErrorMessage_icon} />
              </span>
              <span>{error}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
