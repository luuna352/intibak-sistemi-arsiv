// Üniversite listesinde Türkçe arama (1.6).
import { describe, expect, it } from 'vitest'
import { searchUniversities, type University } from './institutions'

const uni = (id: number, name: string): University => ({ id, name, facultyCount: 0, departmentCount: 0 })

describe('searchUniversities', () => {
  const list = [uni(1, 'YALOVA ÜNİVERSİTESİ'), uni(2, 'İSTANBUL ÜNİVERSİTESİ'), uni(3, 'IŞIK ÜNİVERSİTESİ (İSTANBUL)')]

  it('boş kutuda bütün liste', () => {
    expect(searchUniversities(list, '  ')).toHaveLength(3)
  })

  it('büyük-küçük harf ve Türkçe harf farkı sayılmaz', () => {
    expect(searchUniversities(list, 'yalova  univ').map((u) => u.id)).toEqual([1])
    expect(searchUniversities(list, 'istanbul').map((u) => u.id)).toEqual([2, 3])
    expect(searchUniversities(list, 'ışık').map((u) => u.id)).toEqual([3])
    expect(searchUniversities(list, 'isik').map((u) => u.id)).toEqual([3])
  })
})
