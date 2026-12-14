import { type InputHTMLAttributes } from 'react'

import * as styles from './style.css'

export type InputNumberProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>

// 数値を入れる欄。見出しや並べ方は使う側が決める（幅 × 高さ のように並べることが多いため）。
// 名前は aria-label か、外の label で付ける。エラーは aria-invalid と aria-describedby で結び付ける。
export const InputNumber = ({ className, ...props }: InputNumberProps) => (
  <input
    {...props}
    type="number"
    inputMode="numeric"
    className={[styles.inputNumber, className].filter(Boolean).join(' ')}
  />
)
