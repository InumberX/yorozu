import { createInstance } from 'i18next'
import { describe, expect, it } from 'vitest'

import { i18n } from '~/i18n'

describe('i18n', () => {
  it('空にした英語の文言を、日本語で埋めない', async () => {
    const instance = createInstance()
    await instance.init({ ...i18n, lng: 'en' })

    expect(instance.t('mainVisual.tagline', { ns: 'pages/YZ10_100' })).toBe('')
    expect(instance.t('mainVisual.cta', { ns: 'pages/YZ10_100' })).toBe('Browse tools')
  })
})
