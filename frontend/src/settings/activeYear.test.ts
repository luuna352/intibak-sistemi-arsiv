// activeYear.ts testleri: Aktif yıl sayfasındaki "İlk yıl" kutusunun anında uyarıları (test planı AY-01…AY-14).
import { describe, expect, it } from 'vitest'
import { yearError } from './activeYear'

describe('yearError', () => {
  it('boş kutuda yıl ister', () => {
    expect(yearError('')).toBe('Yıl girilmeli')
    expect(yearError('   ')).toBe('Yıl girilmeli')
  })

  it('tam sayı olmayanı reddeder: ondalık, virgül, bilimsel yazım, harf', () => {
    for (const text of ['2026.5', '2026,5', '2e3', 'abc', '20a6', '+2026']) {
      expect(yearError(text), text).toBe('Tam sayı olmalı')
    }
  })

  it('aralık dışını sınırlarıyla reddeder (2000-2100)', () => {
    for (const text of ['1999', '2101', '0', '-5', '007']) {
      expect(yearError(text), text).toBe('2000 ile 2100 arasında olmalı')
    }
  })

  it('sınırları ve aradaki yılları kabul eder', () => {
    for (const text of ['2000', '2001', '2026', '2099', '2100', ' 2026 ']) {
      expect(yearError(text), text).toBeNull()
    }
  })
})
