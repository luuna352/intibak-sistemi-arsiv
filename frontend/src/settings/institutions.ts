// Ayarlar > Üniversiteler (1.6, backend: InstitutionService). Liste YÖK Atlas'tan yüklendi (V25); kapanmış
// programlar ve YÖS ile gelinen yabancı üniversiteler buradan elle eklenir. Kayıtlar bu listeye bağlı değildir:
// kayıttaki üniversite ve fakülte / bölüm yazı olarak durur, listeden silmek kayıtları değiştirmez.
import { fold } from '../records/matchRows'

export type DepartmentLevel = 'LISANS' | 'ONLISANS'

export type University = { id: number; name: string; facultyCount: number; departmentCount: number }
export type Department = { id: number; name: string; level: DepartmentLevel }
export type Faculty = { id: number; name: string; departments: Department[] }

export const MAX_INSTITUTION_NAME = 200

export const LEVEL_LABELS: Record<DepartmentLevel, string> = { LISANS: 'Lisans', ONLISANS: 'Ön lisans' }

// Backend'deki gibi: baştaki / sondaki boşluk silinir, aradaki boşluklar teke iner.
export const cleanName = (name: string) => name.trim().replace(/\s+/g, ' ')

/** Backend'in kurallarıyla aynı (InstitutionService.name); ad tekrarını backend denetler. what: "Üniversite" ... */
export function nameError(name: string, what: string): string | null {
  const clean = cleanName(name)
  if (clean === '') return `${what} adı girilmeli`
  if ([...clean].length > MAX_INSTITUTION_NAME) return `${what} adı en fazla ${MAX_INSTITUTION_NAME} karakter olabilir`
  return null
}

/**
 * Üniversite seçme kutusunda yazılana uyanlar. Büyük-küçük harf ve Türkçe harf farkı sayılmaz: "yalova univ" =
 * "YALOVA ÜNİVERSİTESİ", "istanbul" = "İSTANBUL". Boş kutuda bütün liste.
 */
export function searchUniversities(list: University[], text: string): University[] {
  const typed = fold(cleanName(text))
  if (typed === '') return list
  return list.filter((u) => fold(u.name).includes(typed))
}

const countText = (n: number, what: string) => `${n} ${what}`

/** Silme onayında ne gideceği: "3 fakülte ve 12 bölüm de silinir." (boşsa hiçbir şey). */
export function cascadeText(faculties: number, departments: number): string {
  const parts = [
    ...(faculties > 0 ? [countText(faculties, 'fakülte')] : []),
    ...(departments > 0 ? [countText(departments, 'bölüm')] : []),
  ]
  return parts.length === 0 ? '' : ` ${parts.join(' ve ')} de silinir.`
}

const RECORDS_SAFE = ' Kayıtlardaki üniversite ve bölüm yazıları değişmez. Bu işlem geri alınamaz.'

export const deleteUniversityQuestion = (u: University) =>
  `"${u.name}" silinsin mi?${cascadeText(u.facultyCount, u.departmentCount)}${RECORDS_SAFE}`

export const deleteFacultyQuestion = (f: Faculty) =>
  `"${f.name}" silinsin mi?${cascadeText(0, f.departments.length)}${RECORDS_SAFE}`

export const deleteDepartmentQuestion = (d: Department) => `"${d.name}" silinsin mi?${RECORDS_SAFE}`
