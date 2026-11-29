// Kayıt türü kutularının kuralları ve formdaki seçim listesi (test planı KT-01, KT-02, KT-08, KT-09).
import { describe, expect, it } from 'vitest'
import { selectableTypes, toTypeInput, typeFormError, type TransferType } from './transferTypes'

const type = (id: number, active: boolean): TransferType => ({
  id, name: `Tür ${id}`, classRule: 'BY_CREDIT', fixedClassLevel: null, fixedSemester: null,
  placementLabel: 'Krediye göre', active, recordCount: 0, createdByName: 'x', createdAt: '', updatedByName: null,
  updatedAt: null,
})

describe('typeFormError', () => {
  it('ad zorunlu ve en fazla 100 karakter', () => {
    expect(typeFormError({ name: '  ', classRule: 'BY_CREDIT', fixedClassLevel: '', fixedSemester: '' }))
      .toBe('Tür adı girilmeli')
    expect(typeFormError({ name: 'x'.repeat(101), classRule: 'BY_CREDIT', fixedClassLevel: '', fixedSemester: '' }))
      .toContain('en fazla 100')
    expect(typeFormError({ name: 'Af', classRule: 'BY_CREDIT', fixedClassLevel: '', fixedSemester: '' })).toBeNull()
  })

  it('sabit sınıfta sınıf ve o sınıfın dönemi seçilmeli', () => {
    expect(typeFormError({ name: 'DGS', classRule: 'FIXED', fixedClassLevel: '', fixedSemester: '' }))
      .toBe('Sınıf seçilmeli')
    expect(typeFormError({ name: 'DGS', classRule: 'FIXED', fixedClassLevel: '3', fixedSemester: '4' }))
      .toBe('Dönem seçilmeli')
    expect(typeFormError({ name: 'DGS', classRule: 'FIXED', fixedClassLevel: '3', fixedSemester: '6' })).toBeNull()
  })
})

describe('toTypeInput', () => {
  it('krediye göre kuralda sınıf ve dönem gönderilmez', () => {
    expect(toTypeInput({ name: ' Af ', classRule: 'BY_CREDIT', fixedClassLevel: '3', fixedSemester: '5' }, true))
      .toEqual({ name: 'Af', classRule: 'BY_CREDIT', fixedClassLevel: null, fixedSemester: null, active: true })
    expect(toTypeInput({ name: 'DGS', classRule: 'FIXED', fixedClassLevel: '3', fixedSemester: '5' }, false))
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
