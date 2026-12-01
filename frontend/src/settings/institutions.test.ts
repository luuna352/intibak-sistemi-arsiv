// Ayarlar > Üniversiteler (1.6): ad kuralları, Türkçe arama ve silme onayındaki metin.
import { describe, expect, it } from 'vitest'
import {
  cascadeText,
  cleanName,
  deleteDepartmentQuestion,
  deleteFacultyQuestion,
  deleteUniversityQuestion,
  nameError,
  searchUniversities,
  type University,
} from './institutions'

const uni = (id: number, name: string, facultyCount = 0, departmentCount = 0): University =>
  ({ id, name, facultyCount, departmentCount })

describe('nameError', () => {
  it('ad zorunlu, kırpılır ve en fazla 200 karakter', () => {
    expect(nameError('   ', 'Üniversite')).toBe('Üniversite adı girilmeli')
    expect(nameError(` ${'Ü'.repeat(200)} `, 'Fakülte')).toBeNull()
    expect(nameError('Ç'.repeat(201), 'Bölüm')).toBe('Bölüm adı en fazla 200 karakter olabilir')
    expect(cleanName('  Deneme   Üniversitesi ')).toBe('Deneme Üniversitesi')
  })
})

describe('searchUniversities', () => {
  const list = [uni(1, 'YALOVA ÜNİVERSİTESİ'), uni(2, 'İSTANBUL ÜNİVERSİTESİ'), uni(3, 'IŞIK ÜNİVERSİTESİ (İSTANBUL)')]

  it('boş kutuda bütün liste', () => {
    expect(searchUniversities(list, '  ')).toHaveLength(3)
  })

  it('büyük-küçük harf ve Türkçe harf farkı sayılmaz', () => {
    expect(searchUniversities(list, 'yalova univ').map((u) => u.id)).toEqual([1])
    expect(searchUniversities(list, 'istanbul').map((u) => u.id)).toEqual([2, 3])
    expect(searchUniversities(list, 'ışık').map((u) => u.id)).toEqual([3])
    expect(searchUniversities(list, 'isik').map((u) => u.id)).toEqual([3])
  })
})

describe('silme onayı', () => {
  it('altındakilerin de silineceğini ve kayıtların değişmediğini söyler', () => {
    const q = deleteUniversityQuestion(uni(1, 'DENEME ÜNİVERSİTESİ', 3, 12))
    expect(q).toContain('"DENEME ÜNİVERSİTESİ" silinsin mi?')
    expect(q).toContain('3 fakülte ve 12 bölüm de silinir.')
    expect(q).toContain('Kayıtlardaki üniversite ve bölüm yazıları değişmez.')
  })

  it('boş olanda "de silinir" demez', () => {
    expect(cascadeText(0, 0)).toBe('')
    expect(deleteFacultyQuestion({ id: 1, name: 'F', departments: [] })).not.toContain('de silinir')
    expect(deleteFacultyQuestion({ id: 1, name: 'F', departments: [{ id: 2, name: 'B', level: 'LISANS' }] }))
      .toContain('1 bölüm de silinir.')
    expect(deleteDepartmentQuestion({ id: 2, name: 'B', level: 'ONLISANS' })).toContain('değişmez')
  })
})
