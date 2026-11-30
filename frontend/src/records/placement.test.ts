// Sınıf seçimi ve sınıfın plan yılı (test planı AC-03, IT-09).
import { describe, expect, it } from 'vitest'
import { choicesWith, defaultChoice, parseChoice, planStartYear } from './placement'
import type { TransferType } from '../settings/transferTypes'

const type = (fixed: [number, number] | null): TransferType => ({
  id: 1, name: 'x', classRule: fixed ? 'FIXED' : 'BY_CREDIT', fixedClassLevel: fixed?.[0] ?? null,
  fixedSemester: fixed?.[1] ?? null, placementLabel: '', active: true, recordCount: 0, createdByName: '',
  createdAt: '', updatedByName: null, updatedAt: null,
})

describe('sınıf seçimi', () => {
  it('üç seçenek; eski kaydın başka seçimi listeye eklenir', () => {
    expect(choicesWith('2-3').map((c) => c.value)).toEqual(['1-1', '2-3', '3-5'])
    expect(choicesWith('2-4').map((c) => c.value)).toEqual(['1-1', '2-3', '3-5', '2-4'])
    expect(choicesWith('').map((c) => c.value)).toEqual(['1-1', '2-3', '3-5'])
  })

  it('DGS gibi sabit sınıflı tür kendi sınıfıyla, diğerleri 1. sınıfla başlar', () => {
    expect(defaultChoice(type([3, 5]))).toBe('3-5')
    expect(defaultChoice(type(null))).toBe('1-1')
    expect(defaultChoice(undefined)).toBe('1-1')
  })

  it('seçim metni', () => {
    expect(parseChoice('3-5')).toEqual({ value: '3-5', classLevel: 3, semester: 5 })
    expect(parseChoice('')).toBeNull()
  })

  it('plan yılı: kaydın yılı 2026 iken 3. sınıf 2024 planına tabi', () => {
    expect(planStartYear(2026, 1)).toBe(2026)
    expect(planStartYear(2026, 3)).toBe(2024)
  })
})
