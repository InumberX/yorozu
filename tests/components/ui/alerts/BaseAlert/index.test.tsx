import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'

import { BASE_ALERT_VARIANT, BaseAlert } from '~/components/ui/alerts/BaseAlert'

describe('BaseAlert', () => {
  afterEach(() => {
    cleanup()
  })

  test('既定は文言だけで、role="alert" で読み上げる', () => {
    const result = render(<BaseAlert>失敗しました</BaseAlert>)
    const alert = result.getByRole('alert')
    expect(alert.textContent).toBe('失敗しました')
    expect(alert.className).not.toContain('baseAlert__box')
  })

  test('box は枠で囲む', () => {
    const result = render(<BaseAlert variant={BASE_ALERT_VARIANT.BOX}>対応していません</BaseAlert>)
    expect(result.getByRole('alert').className).toContain('baseAlert__box')
  })

  test('isLive が false なら role を付けない', () => {
    const result = render(<BaseAlert isLive={false}>対応していません</BaseAlert>)
    expect(result.queryByRole('alert')).toBe(null)
    expect(result.getByText('対応していません')).not.toBe(null)
  })

  test('文言の左に、読み上げから外した「!」の印を置く', () => {
    const result = render(<BaseAlert>失敗しました</BaseAlert>)
    const icon = result.container.querySelector('i')
    expect(icon?.className).toContain('svgIcon__error')
    expect(icon?.getAttribute('aria-hidden')).toBe('true')
  })
})
