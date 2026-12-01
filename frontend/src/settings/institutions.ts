// Üniversite / fakülte / bölüm listesi (1.6, backend: InstitutionService). Liste YÖK Atlas'tan yüklendi (V25) ve
// ekrandan değiştirilmez; sadece formdaki açılır kutuda kullanılır (2.4).
import { fold } from '../records/matchRows'

export type DepartmentLevel = 'LISANS' | 'ONLISANS'

export type University = { id: number; name: string; facultyCount: number; departmentCount: number }
export type Department = { id: number; name: string; level: DepartmentLevel }
export type Faculty = { id: number; name: string; departments: Department[] }

export const LEVEL_LABELS: Record<DepartmentLevel, string> = { LISANS: 'Lisans', ONLISANS: 'Ön lisans' }

/**
 * Formdaki "Geldiği üniversite" kutusunun önerileri (2.4): adı yazılan harflerle başlayan üniversiteler. "o" → O ile
 * başlayanlar, "on" → ONDOKUZ MAYIS ... Büyük-küçük harf ve Türkçe harf farkı sayılmaz. Boş kutuda öneri yok.
 */
export function suggestUniversities(names: string[], text: string): string[] {
  const typed = fold(text.trimStart().replace(/\s+/g, ' '))
  if (typed.trim() === '') return []
  return names.filter((name) => fold(name).startsWith(typed))
}
