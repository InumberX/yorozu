import { type ReactNode, useMemo } from 'react'

import * as styles from './style.css'

import { PrimitiveButton, type PrimitiveButtonProps } from '~/components/primitives/buttons/PrimitiveButton'

export const BASE_BUTTON_SIZE = {
  LARGE: 'large',
  MEDIUM: 'medium',
  SMALL: 'small',
} as const

export type BaseButtonSize = (typeof BASE_BUTTON_SIZE)[keyof typeof BASE_BUTTON_SIZE]

export const BASE_BUTTON_VARIANT = {
  CONTAINED: 'contained',
  OUTLINED: 'outlined',
} as const

export type BaseButtonVariant = (typeof BASE_BUTTON_VARIANT)[keyof typeof BASE_BUTTON_VARIANT]

export const BASE_BUTTON_COLOR = {
  PRIMARY: 'primary',
} as const

export type BaseButtonColor = (typeof BASE_BUTTON_COLOR)[keyof typeof BASE_BUTTON_COLOR]

export type BaseButtonProps = PrimitiveButtonProps & {
  size?: BaseButtonSize
  variant?: BaseButtonVariant
  color?: BaseButtonColor
  leftElm?: ReactNode
  rightElm?: ReactNode
  children?: ReactNode
}

export const BaseButton = ({
  isDisabled,
  className,
  children,
  leftElm,
  rightElm,
  size = BASE_BUTTON_SIZE.MEDIUM,
  variant = BASE_BUTTON_VARIANT.CONTAINED,
  color = BASE_BUTTON_COLOR.PRIMARY,
  ...props
}: BaseButtonProps) => {
  const baseButtonClassName = useMemo(() => {
    return [
      styles.baseButton,
      isDisabled && styles.baseButton__disabled,
      className,
      styles[`baseButton__${size}`],
      styles[`baseButton__${variant}`],
      styles[`baseButton__${color}`],
    ]
      .filter(Boolean)
      .join(' ')
  }, [isDisabled, className, size, variant, color])

  return (
    <PrimitiveButton {...props} className={baseButtonClassName} isDisabled={isDisabled}>
      <span aria-hidden="true" className={styles.baseButton_corner} />
      <span className={styles.baseButton_container}>
        {leftElm}
        <span className={styles.baseButton_text}>{children}</span>
        {rightElm}
      </span>
    </PrimitiveButton>
  )
}
