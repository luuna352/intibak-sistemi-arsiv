// Kayıt türü kutularının kuralları ve formdaki seçim listesi (test planı KT-01, KT-02, KT-08, KT-09, KT-13).
import { describe, expect, it } from 'vitest'
import { selectableTypes, toTypeInput, typeFormErrors, type TransferType } from './transferTypes'

const nameError = (name: string) => typeFormErrors({ name, classRule: 'BY_CREDIT', fixedChoice: '' }).name
const choiceError = (fixedChoice: string) =>
  typeFormErrors({ name: 'DGS', classRule: 'FIXED', fixedChoice }).fixedChoice

const type = (id: number, active: boolean): TransferType => ({
  id, name: `Tür ${id}`, classRule: 'BY_CREDIT', fixedClassLevel: null, fixedSemester: null,
  placementLabel: 'Krediye göre', active, recordCount: 0, createdByName: 'x', createdAt: '', updatedByName: null,
  updatedAt: null,
})

describe('typeFormErrors', () => {
  it('ad zorunlu ve en fazla 100 karakter', () => {
    expect(nameError('  ')).toBe('Tür adı girilmeli')
    expect(nameError('x'.repeat(101))).toContain('en fazla 100')
    expect(nameError('Af')).toBeNull()
  })

  it('sabit sınıfta formdaki üç seçenekten biri seçilmeli', () => {
    expect(choiceError('')).toBe('Sınıf / dönem seçilmeli')
    expect(choiceError('3-6')).toBe('Sınıf / dönem seçilmeli')
    expect(choiceError('3-5')).toBeNull()
  })

  it('ad boş ve sınıf seçilmemişse ikisi ayrı ayrı söylenir (0.5)', () => {
    expect(typeFormErrors({ name: '', classRule: 'FIXED', fixedChoice: '' }))
      .toEqual({ name: 'Tür adı girilmeli', fixedChoice: 'Sınıf / dönem seçilmeli' })
  })
})

describe('toTypeInput', () => {
  it('krediye göre kuralda sınıf ve dönem gönderilmez', () => {
    expect(toTypeInput({ name: ' Af ', classRule: 'BY_CREDIT', fixedChoice: '3-5' }, true))
      .toEqual({ name: 'Af', classRule: 'BY_CREDIT', fixedClassLevel: null, fixedSemester: null, active: true })
    expect(toTypeInput({ name: 'DGS', classRule: 'FIXED', fixedChoice: '3-5' }, false))
      .toEqual({ name: 'DGS', classRule: 'FIXED', fixedClassLevel: 3, fixedSemester: 5, active: false })
  })
})

describe('selectableTypes', () => {
  it('pasif tür sadece kendi kaydında listede kalır', () => {
    const types = [type(1, true), type(2, false)]
    expect(selectableTypes(types, null).map((t) => t.id)).toEqual([1])
    expect(selectableTypes(types, 2).map((t) => t.id)).toEqual([1, 2])
  })
})
