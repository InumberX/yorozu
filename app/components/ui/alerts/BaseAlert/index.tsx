import { type ReactNode } from 'react'

import * as styles from './style.css'

import { SVG_ICON_VARIANT, SvgIcon } from '~/components/ui/icons/SvgIcon'

export const BASE_ALERT_VARIANT = {
  // 文言だけ。ボタンの下や結果の一覧の中など、周りに枠があるところに置く
  INLINE: 'inline',
  // 枠で囲む。手順の中で、操作できない理由を知らせるときに置く
  BOX: 'box',
} as const

export type BaseAlertVariant = (typeof BASE_ALERT_VARIANT)[keyof typeof BASE_ALERT_VARIANT]

export type BaseAlertProps = {
  children: ReactNode
  variant?: BaseAlertVariant
  // 操作の結果として後から出すものは true（role="alert" で読み上げる）。
  // ページを開いたときから出ているもの（非対応の案内など）は false にする。
  isLive?: boolean
  className?: string
}

// 失敗や、操作できない理由を知らせる文言。
// 文言の左に「!」の印を置く。色だけに頼らずエラーとわかるようにするためで、読み上げからは外す（FormErrorMessage と同じ）。
export const BaseAlert = ({
  children,
  variant = BASE_ALERT_VARIANT.INLINE,
  isLive = true,
  className,
}: BaseAlertProps) => {
  return (
    <div
      role={isLive ? 'alert' : undefined}
      className={[styles.baseAlert, variant === BASE_ALERT_VARIANT.BOX && styles.baseAlert__box, className]
        .filter(Boolean)
        .join(' ')}
    >
      <span className={styles.baseAlert_mark}>
        <SvgIcon variant={SVG_ICON_VARIANT.ERROR} className={styles.baseAlert_icon} />
      </span>
      <p className={styles.baseAlert_text}>{children}</p>
    </div>
  )
}
