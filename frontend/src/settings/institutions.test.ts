// Formdaki "Geldiği üniversite" önerileri (2.4).
import { describe, expect, it } from 'vitest'
import {
  departmentAfter,
  departmentOptions,
  findUniversity,
  suggestDepartments,
  suggestUniversities,
  type Faculty,
  type University,
} from './institutions'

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

describe('findUniversity / departmentOptions / suggestDepartments', () => {
  const list: University[] = [{ id: 7, name: 'YALOVA ÜNİVERSİTESİ', facultyCount: 2, departmentCount: 3 }]

  it('yazılan üniversite listede mi (harf ve boşluk farkı sayılmaz)', () => {
    expect(findUniversity(list, '  yalova   üniversitesi ')?.id).toBe(7)
    expect(findUniversity(list, 'Yalova')).toBeNull()
    expect(findUniversity(list, '')).toBeNull()
  })

  it('seçenekler "FAKÜLTE / Bölüm"; aynı ad iki düzeyde varsa tek seçenek, iki düzey yazılır', () => {
    const faculties: Faculty[] = [
      { id: 1, name: 'MÜHENDİSLİK FAKÜLTESİ', departments: [
        { id: 1, name: 'Bilgisayar Mühendisliği', level: 'LISANS' },
        { id: 2, name: 'Bilgisayar Mühendisliği', level: 'ONLISANS' }] },
      { id: 2, name: 'MESLEK YÜKSEKOKULU', departments: [{ id: 3, name: 'Elektrik', level: 'ONLISANS' }] },
    ]
    expect(departmentOptions(faculties)).toEqual([
      { label: 'MÜHENDİSLİK FAKÜLTESİ / Bilgisayar Mühendisliği', levels: 'Lisans, Ön lisans' },
      { label: 'MESLEK YÜKSEKOKULU / Elektrik', levels: 'Ön lisans' },
    ])
  })

  it('fakülte adının ya da bölüm adının başına bakar', () => {
    const labels = ['MÜHENDİSLİK FAKÜLTESİ / Bilgisayar Mühendisliği', 'MESLEK YÜKSEKOKULU / Elektrik']
    expect(suggestDepartments(labels, 'me')).toEqual([labels[1]])
    expect(suggestDepartments(labels, 'elek')).toEqual([labels[1]])
    expect(suggestDepartments(labels, 'muhendislik fakultesi / bil')).toEqual([labels[0]])
    expect(suggestDepartments(labels, 'mühendisliği')).toEqual([])
    expect(suggestDepartments(labels, ' ')).toEqual([])
  })
})

describe('departmentAfter', () => {
  it('üniversite değişince bölüm boşalır, sadece harf / boşluk farkında kalır', () => {
    const dept = 'MÜHENDİSLİK FAKÜLTESİ / Bilgisayar Mühendisliği'
    expect(departmentAfter('YALOVA ÜNİVERSİTESİ', 'ORDU ÜNİVERSİTESİ', dept)).toBe('')
    expect(departmentAfter('YALOVA ÜNİVERSİTESİ', 'YALOVA ÜNİVERSİTES', dept)).toBe('')
    expect(departmentAfter('YALOVA ÜNİVERSİTESİ', 'Yalova  Üniversitesi ', dept)).toBe(dept)
  })
})
