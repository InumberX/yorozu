import type { Meta, StoryObj } from '@storybook/react-vite'
import { createRoutesStub } from 'react-router'

import { BASE_BUTTON_SIZE, BASE_BUTTON_VARIANT, BaseButton } from '~/components/ui/buttons/BaseButton'

const meta: Meta<typeof BaseButton> = {
  title: 'components/ui/buttons/BaseButton',
  component: BaseButton,
  decorators: [
    (Story) => {
      const RemixStub = createRoutesStub([
        {
          path: '/*',
          Component() {
            return <Story />
          },
        },
      ])

      return <RemixStub />
    },
  ],
}
export default meta

type Story = StoryObj<typeof BaseButton>

export const Large: Story = {
  args: {
    children: 'LARGE',
    size: BASE_BUTTON_SIZE.LARGE,
    onClick: () => {
      alert('onClick')
    },
  },
}

export const Medium: Story = {
  args: {
    children: 'MEDIUM',
    size: BASE_BUTTON_SIZE.MEDIUM,
    url: 'https://www.google.com',
    target: '_blank',
  },
}

export const Small: Story = {
  args: {
    children: 'SMALL',
    size: BASE_BUTTON_SIZE.SMALL,
    url: '/',
  },
}

export const Disabled: Story = {
  args: {
    children: 'DISABLED',
    size: BASE_BUTTON_SIZE.LARGE,
    isDisabled: true,
    onClick: () => {
      alert('onClick')
    },
  },
}

export const OutlinedLarge: Story = {
  args: {
    children: 'OUTLINED LARGE',
    size: BASE_BUTTON_SIZE.LARGE,
    variant: BASE_BUTTON_VARIANT.OUTLINED,
    onClick: () => {
      alert('onClick')
    },
  },
}

export const OutlinedMedium: Story = {
  args: {
    children: 'OUTLINED MEDIUM',
    size: BASE_BUTTON_SIZE.MEDIUM,
    variant: BASE_BUTTON_VARIANT.OUTLINED,
    onClick: () => {
      alert('onClick')
    },
  },
}

export const OutlinedSmall: Story = {
  args: {
    children: 'OUTLINED SMALL',
    size: BASE_BUTTON_SIZE.SMALL,
    variant: BASE_BUTTON_VARIANT.OUTLINED,
    onClick: () => {
      alert('onClick')
    },
  },
}

export const OutlinedDisabled: Story = {
  args: {
    children: 'OUTLINED DISABLED',
    size: BASE_BUTTON_SIZE.LARGE,
    variant: BASE_BUTTON_VARIANT.OUTLINED,
    isDisabled: true,
    onClick: () => {
      alert('onClick')
    },
  },
}
