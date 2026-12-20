import { getCollectionProps, getFormProps, useForm } from '@conform-to/react'
import { parseWithZod } from '@conform-to/zod/v4'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { z } from 'zod'

import { INPUT_RADIO_LAYOUT, INPUT_RADIO_SIZE, InputRadio } from '~/components/ui/forms/InputRadio'

const FORMATS = ['webp', 'avif'] as const

const schema = z.object({
  format: z.enum(FORMATS, { error: '出力形式を選んでください。' }),
})

type Args = {
  legend: string
  helperText?: string
  isDisabled?: boolean
  defaultFormat?: (typeof FORMATS)[number]
}

const InputRadioStory = ({ legend, helperText, isDisabled, defaultFormat }: Args) => {
  const [form, fields] = useForm({
    id: 'story-input-radio',
    defaultValue: { format: defaultFormat },
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
    onValidate: ({ formData }) => parseWithZod(formData, { schema }),
    onSubmit: (event) => event.preventDefault(),
  })

  return (
    <form {...getFormProps(form)} style={{ maxInlineSize: 400 }}>
      <InputRadio
        id={fields.format.id}
        inputProps={getCollectionProps(fields.format, { type: 'radio', options: [...FORMATS] })}
        options={[
          { label: 'WebP', note: '幅広く対応' },
          { label: 'AVIF', note: '最も小さい' },
        ]}
        legend={legend}
        errors={fields.format.errors}
        helperText={helperText}
        isDisabled={isDisabled}
      />
      <button type="submit">送信して検証する</button>
    </form>
  )
}

const meta: Meta<typeof InputRadioStory> = {
  title: 'components/ui/forms/InputRadio',
  component: InputRadioStory,
  args: {
    legend: '出力形式',
    defaultFormat: 'webp',
  },
}
export default meta

type Story = StoryObj<typeof InputRadioStory>

export const Default: Story = {}

export const NoSelection: Story = {
  args: {
    defaultFormat: undefined,
  },
}

export const Disabled: Story = {
  args: {
    isDisabled: true,
  },
}

// Conform を使わない、小さい選択肢の並べ方（画像切り抜きの比率と、スマホのサイズの切り替え）
const RATIOS = ['自由', '1:1', '4:3', '3:2', '16:9', '9:16', '4:5']

const SmallRadioStory = ({ layout }: { layout: typeof INPUT_RADIO_LAYOUT.WRAP | typeof INPUT_RADIO_LAYOUT.SCROLL }) => (
  <div style={{ maxInlineSize: 320 }}>
    <InputRadio
      id={`story-input-radio-${layout}`}
      legend="比率で選ぶ"
      layout={layout}
      size={INPUT_RADIO_SIZE.SMALL}
      inputProps={RATIOS.map((ratio, index) => ({
        id: `story-input-radio-${layout}-${index}`,
        name: `story-input-radio-${layout}`,
        value: ratio,
        defaultChecked: index === 0,
      }))}
      options={RATIOS.map((ratio) => ({ label: ratio }))}
    />
  </div>
)

export const SmallWrap: StoryObj<typeof SmallRadioStory> = {
  render: () => <SmallRadioStory layout={INPUT_RADIO_LAYOUT.WRAP} />,
}

export const SmallScroll: StoryObj<typeof SmallRadioStory> = {
  render: () => <SmallRadioStory layout={INPUT_RADIO_LAYOUT.SCROLL} />,
}
