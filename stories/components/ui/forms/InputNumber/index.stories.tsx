import type { Meta, StoryObj } from '@storybook/react-vite'

import { InputNumber } from '~/components/ui/forms/InputNumber'

type Args = {
  isInvalid?: boolean
  isDisabled?: boolean
}

const InputNumberStory = ({ isInvalid, isDisabled }: Args) => (
  <div style={{ maxInlineSize: 200 }}>
    <InputNumber
      aria-label="出力の幅"
      defaultValue={1200}
      min={1}
      max={8192}
      aria-invalid={isInvalid}
      disabled={isDisabled}
    />
  </div>
)

const meta: Meta<typeof InputNumberStory> = {
  title: 'components/ui/forms/InputNumber',
  component: InputNumberStory,
}
export default meta

type Story = StoryObj<typeof InputNumberStory>

export const Default: Story = {}

export const Invalid: Story = {
  args: {
    isInvalid: true,
  },
}

export const Disabled: Story = {
  args: {
    isDisabled: true,
  },
}
