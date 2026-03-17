import { formatPrice, formatCountdown } from '../format'

describe('formatPrice', () => {
  it('formats CNY price with ¥ symbol', () => {
    expect(formatPrice(899, 'CNY')).toBe('¥899')
  })

  it('formats large number with commas', () => {
    expect(formatPrice(12800, 'JPY')).toBe('¥12,800')
  })

  it('formats USD with $ symbol', () => {
    expect(formatPrice(99, 'USD')).toBe('$99')
  })

  it('uses currency code as fallback symbol', () => {
    expect(formatPrice(100, 'GBP')).toBe('GBP100')
  })

  it('defaults to CNY when no currency provided', () => {
    expect(formatPrice(500)).toBe('¥500')
  })
})

describe('formatCountdown', () => {
  it('returns formatted time for future timestamp', () => {
    const future = Date.now() + 5 * 60 * 1000 + 30 * 1000
    const result = formatCountdown(future)
    expect(result).toMatch(/^5:3[0-1]$/)
  })

  it('returns expired for past timestamp', () => {
    const past = Date.now() - 1000
    expect(formatCountdown(past)).toBe('已过期')
  })
})
