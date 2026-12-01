// Üniversite / fakülte / bölüm listesi (1.6, backend: InstitutionService). Liste YÖK Atlas'tan yüklendi (V25) ve
// ekrandan değiştirilmez; sadece formdaki açılır kutuda kullanılır (2.4).
import { fold } from '../records/matchRows'

export type DepartmentLevel = 'LISANS' | 'ONLISANS'

export type University = { id: number; name: string; facultyCount: number; departmentCount: number }
export type Department = { id: number; name: string; level: DepartmentLevel }
export type Faculty = { id: number; name: string; departments: Department[] }

export const LEVEL_LABELS: Record<DepartmentLevel, string> = { LISANS: 'Lisans', ONLISANS: 'Ön lisans' }

/**
 * Üniversite kutusunda yazılana uyanlar. Büyük-küçük harf ve Türkçe harf farkı sayılmaz: "yalova univ" =
 * "YALOVA ÜNİVERSİTESİ", "istanbul" = "İSTANBUL". Boş kutuda bütün liste.
 */
export function searchUniversities(list: University[], text: string): University[] {
  const typed = fold(text.trim().replace(/\s+/g, ' '))
  if (typed === '') return list
  return list.filter((u) => fold(u.name).includes(typed))
}
