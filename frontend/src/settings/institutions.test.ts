// Formdaki "Geldiği üniversite" önerileri (2.4).
import { describe, expect, it } from 'vitest'
import { suggestUniversities } from './institutions'

describe('suggestUniversities', () => {
  const names = ['ONDOKUZ MAYIS ÜNİVERSİTESİ (SAMSUN)', 'ORDU ÜNİVERSİTESİ', 'OSTİM TEKNİK ÜNİVERSİTESİ (ANKARA)',
    'İSTANBUL ÜNİVERSİTESİ', 'KOCAELİ ÜNİVERSİTESİ']

  it('yazılan harflerle başlayanları önerir', () => {
    expect(suggestUniversities(names, 'o')).toEqual(names.slice(0, 3))
    expect(suggestUniversities(names, 'on')).toEqual(['ONDOKUZ MAYIS ÜNİVERSİTESİ (SAMSUN)'])
    expect(suggestUniversities(names, 'Ondokuz mayıs')).toEqual(['ONDOKUZ MAYIS ÜNİVERSİTESİ (SAMSUN)'])
  })

  it('adın ortasındaki harflere bakmaz; Türkçe harf farkı sayılmaz', () => {
    expect(suggestUniversities(names, 'mayıs')).toEqual([])
    expect(suggestUniversities(names, 'istanbul')).toEqual(['İSTANBUL ÜNİVERSİTESİ'])
  })

  it('boş kutuda ve listede olmayan adda öneri yok', () => {
    expect(suggestUniversities(names, '  ')).toEqual([])
    expect(suggestUniversities(names, 'Uydurma Üniversitesi')).toEqual([])
  })
})
