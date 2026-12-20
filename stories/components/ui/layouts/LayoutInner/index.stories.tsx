import type { Meta, StoryObj } from '@storybook/react-vite'

import { LAYOUT_INNER_SIZE, LayoutInner } from '~/components/ui/layouts/LayoutInner'

const meta: Meta<typeof LayoutInner> = {
  title: 'components/ui/layouts/LayoutInner',
  component: LayoutInner,
}
export default meta

type Story = StoryObj<typeof LayoutInner>

export const Large: Story = {
  args: {
    size: LAYOUT_INNER_SIZE.LARGE,
    children: (
      <p>
        コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。
      </p>
    ),
  },
}

export const Full: Story = {
  args: {
    size: LAYOUT_INNER_SIZE.FULL,
    children: (
      <p>
        コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。コンテンツが入ります。
      </p>
    ),
  },
}
