import { cleanup, fireEvent } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'

import { renderWithProviders } from '../../../../test-utils'

import { InputNumber } from '~/components/ui/forms/InputNumber'

describe('InputNumber', () => {
  afterEach(() => {
    cleanup()
  })

  test('数値の欄として出し、スマホでは数字のキーボードを出す', () => {
    const result = renderWithProviders(<InputNumber aria-label="出力の幅" defaultValue={1200} />)
    const input = result.getByRole('spinbutton', { name: '出力の幅' })
    expect(input.getAttribute('type')).toBe('number')
    expect(input.getAttribute('inputmode')).toBe('numeric')
    expect(input).toHaveProperty('value', '1200')
  })

  test('渡した属性と class をそのまま付ける', () => {
    const onChange = vi.fn()
    const result = renderWithProviders(
      <InputNumber aria-label="高さ" aria-invalid className="extra" min={1} onChange={onChange} />
    )
    const input = result.getByRole('spinbutton', { name: '高さ' })
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(input.getAttribute('min')).toBe('1')
    expect(input.className).toContain('extra')
    fireEvent.change(input, { target: { value: '5' } })
    expect(onChange).toHaveBeenCalled()
  })
})
