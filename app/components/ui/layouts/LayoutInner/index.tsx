import { type ReactNode } from 'react'

import * as styles from './style.css'

export const LAYOUT_INNER_SIZE = {
  LARGE: 'large',
  FULL: 'full',
} as const

export type LayoutInnerSize = (typeof LAYOUT_INNER_SIZE)[keyof typeof LAYOUT_INNER_SIZE]

export type LayoutInnerProps = {
  children?: ReactNode
  className?: string
  size?: LayoutInnerSize
}

export const LayoutInner = ({ children, className, size = LAYOUT_INNER_SIZE.LARGE }: LayoutInnerProps) => {
  return (
    <div className={[styles.layoutInner, styles[`layoutInner__${size}`], className].filter(Boolean).join(' ')}>
      {children}
    </div>
  )
}
