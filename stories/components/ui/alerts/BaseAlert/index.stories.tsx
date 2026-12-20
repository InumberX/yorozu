import type { Meta, StoryObj } from '@storybook/react-vite'

import { BASE_ALERT_VARIANT, BaseAlert } from '~/components/ui/alerts/BaseAlert'

const meta: Meta<typeof BaseAlert> = {
  title: 'components/ui/alerts/BaseAlert',
  component: BaseAlert,
  args: {
    children: '変換できなかったファイル: a.png（画像を読み出せません）',
  },
}
export default meta

type Story = StoryObj<typeof BaseAlert>

export const Inline: Story = {}

export const Box: Story = {
  args: {
    variant: BASE_ALERT_VARIANT.BOX,
    isLive: false,
    children:
      'このブラウザは画像の変換に必要な機能（Web Worker・OffscreenCanvas・createImageBitmap・WebAssembly）に対応していません。最新の Chrome・Edge・Safari・Firefox でお試しください。',
  },
}
