import type { Meta, StoryObj } from '@storybook/react-vite'

import {
  LAYOUT_SECTION_BOTTOM_SPACE,
  LAYOUT_SECTION_TOP_SPACE,
  LayoutSection,
} from '~/components/ui/layouts/LayoutSection'

const meta: Meta<typeof LayoutSection> = {
  title: 'components/ui/layouts/LayoutSection',
  component: LayoutSection,
}
export default meta

type Story = StoryObj<typeof LayoutSection>

export const SpaceMedium: Story = {
  args: {
    topSpace: LAYOUT_SECTION_TOP_SPACE.MEDIUM,
    bottomSpace: LAYOUT_SECTION_BOTTOM_SPACE.MEDIUM,
    children: (
      <p>
        コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。
      </p>
    ),
  },
}

export const SpaceSmall: Story = {
  args: {
    tag: 'div',
    topSpace: LAYOUT_SECTION_TOP_SPACE.SMALL,
    bottomSpace: LAYOUT_SECTION_BOTTOM_SPACE.SMALL,
    children: (
      <p>
        コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。
      </p>
    ),
  },
}

export const SpaceNone: Story = {
  args: {
    topSpace: LAYOUT_SECTION_TOP_SPACE.NONE,
    bottomSpace: LAYOUT_SECTION_BOTTOM_SPACE.NONE,
    children: (
      <p>
        コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。
      </p>
    ),
  },
}
