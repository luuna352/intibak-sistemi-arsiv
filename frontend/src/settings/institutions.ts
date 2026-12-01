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

const key = (text: string) => fold(text.trim().replace(/\s+/g, ' '))

/** Kutuya yazılan üniversite listede var mı (harf farkı sayılmaz): "Yalova Üniversitesi" = "YALOVA ÜNİVERSİTESİ". */
export function findUniversity(list: University[], typed: string): University | null {
  const k = key(typed)
  if (k === '') return null
  return list.find((u) => key(u.name) === k) ?? null
}

/**
 * "Geldiği üniversite" değişince "Fakülte / Bölüm" kutusunun yeni değeri: üniversite gerçekten değiştiyse boş (eski
 * üniversitenin bölümü kalmasın), sadece harf / boşluk farkıysa olduğu gibi.
 */
export function departmentAfter(oldUniversity: string, newUniversity: string, facultyDepartment: string): string {
  return key(oldUniversity) === key(newUniversity) ? facultyDepartment : ''
}

/** "Fakülte / Bölüm" kutusunun seçenekleri: "MÜHENDİSLİK FAKÜLTESİ / Bilgisayar Mühendisliği" ve düzeyi. */
export type DepartmentOption = { label: string; levels: string }

export function departmentOptions(faculties: Faculty[]): DepartmentOption[] {
  const byLabel = new Map<string, DepartmentLevel[]>()
  for (const f of faculties) {
    for (const d of f.departments) {
      const label = `${f.name} / ${d.name}`
      byLabel.set(label, [...(byLabel.get(label) ?? []), d.level])
    }
  }
  return [...byLabel].map(([label, levels]) => ({ label, levels: levels.map((l) => LEVEL_LABELS[l]).join(', ') }))
}

/**
 * "Fakülte / Bölüm" önerileri (2.4): fakülte adı ya da bölüm adı yazılan harflerle başlayanlar. "müh" → MÜHENDİSLİK
 * FAKÜLTESİ'nin bölümleri, "bilg" → Bilgisayar ... bölümleri. Boş kutuda öneri yok.
 */
export function suggestDepartments(labels: string[], text: string): string[] {
  const typed = fold(text.trimStart().replace(/\s+/g, ' '))
  if (typed.trim() === '') return []
  return labels.filter((label) => {
    const f = fold(label)
    const department = f.slice(f.indexOf(' / ') + 3)
    return f.startsWith(typed) || department.startsWith(typed)
  })
}
