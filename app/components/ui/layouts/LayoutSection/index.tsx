import { type ReactNode, type JSX } from 'react'

import * as styles from './style.css'

export const LAYOUT_SECTION_COLOR = {
  DEFAULT: 'default',
} as const

export type LayoutSectionColor = (typeof LAYOUT_SECTION_COLOR)[keyof typeof LAYOUT_SECTION_COLOR]

export const LAYOUT_SECTION_TOP_SPACE = {
  NONE: 'topSpaceNone',
  SMALL: 'topSpaceSmall',
  MEDIUM: 'topSpaceMedium',
} as const

export type LayoutSectionTopSpace = (typeof LAYOUT_SECTION_TOP_SPACE)[keyof typeof LAYOUT_SECTION_TOP_SPACE]

export const LAYOUT_SECTION_BOTTOM_SPACE = {
  NONE: 'bottomSpaceNone',
  SMALL: 'bottomSpaceSmall',
  MEDIUM: 'bottomSpaceMedium',
} as const

export type LayoutSectionBottomSpace = (typeof LAYOUT_SECTION_BOTTOM_SPACE)[keyof typeof LAYOUT_SECTION_BOTTOM_SPACE]

export type LayoutSectionProps = {
  children?: ReactNode
  tag?: keyof JSX.IntrinsicElements
  id?: string
  className?: string
  color?: LayoutSectionColor
  topSpace?: LayoutSectionTopSpace
  bottomSpace?: LayoutSectionBottomSpace
}

export const LayoutSection = ({
  children,
  tag = 'section',
  id,
  className,
  color = LAYOUT_SECTION_COLOR.DEFAULT,
  topSpace = LAYOUT_SECTION_TOP_SPACE.MEDIUM,
  bottomSpace = LAYOUT_SECTION_BOTTOM_SPACE.MEDIUM,
}: LayoutSectionProps) => {
  const Tag = tag
  return (
    <Tag
      id={id}
      className={[
        styles.layoutSection,
        styles[`layoutSection__${color}`],
        styles[`layoutSection__${topSpace}`],
        styles[`layoutSection__${bottomSpace}`],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </Tag>
  )
}
