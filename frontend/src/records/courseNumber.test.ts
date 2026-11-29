// courseNumber.ts testleri: kredi / AKTS kutusu, sunucudaki kuralla aynı (0 ile 999.9, en fazla 1 ondalık; NUM-01…08).
import { describe, expect, it } from 'vitest'
import { courseNumberError } from './courseNumber'

describe('courseNumberError', () => {
  it('boş, 0, 0.1, 999.9, 1.50 ve virgüllü yazımı kabul eder', () => {
    for (const ok of ['', '  ', '0', '0.1', '999.9', '1.50', '3,5']) expect(courseNumberError(ok)).toBeNull()
  })

  it('negatif, üst sınır üstü, iki ondalık ve sayı olmayanı reddeder', () => {
    expect(courseNumberError('-0.1')).toBe('Negatif olamaz')
    expect(courseNumberError('-3')).toBe('Negatif olamaz')
    expect(courseNumberError('1000')).toBe('En fazla 999.9 olabilir')
    expect(courseNumberError('1.25')).toBe('En fazla 1 ondalık hane')
    expect(courseNumberError('üç')).toBe('Sayı olmalı')
    expect(courseNumberError('1e3')).toBe('Sayı olmalı')
  })
})
