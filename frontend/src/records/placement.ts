// Formdaki "Yerleşeceği sınıf / dönem" seçimi (2.5). Kullanıcı sınıfı seçer, ders planı bu sınıfa göre gelir.
import type { TransferType } from '../settings/transferTypes'

export type ClassChoice = { value: string; classLevel: number; semester: number }

const choice = (classLevel: number, semester: number): ClassChoice => ({
  value: `${classLevel}-${semester}`,
  classLevel,
  semester,
})

// Seçenekler: 1. Sınıf / 1. Dönem, 2. Sınıf / 3. Dönem, 3. Sınıf / 5. Dönem.
export const CLASS_CHOICES: ClassChoice[] = [choice(1, 1), choice(2, 3), choice(3, 5)]

export const FIRST_CLASS = CLASS_CHOICES[0].value

// "2-3" -> 2. sınıf 3. dönem; boş ya da bozuksa null.
export function parseChoice(value: string): ClassChoice | null {
  const m = /^(\d)-(\d)$/.exec(value)
  return m ? choice(Number(m[1]), Number(m[2])) : null
}

// Listede gösterilecekler: üç seçenek, artı eski bir kayıtta bunların dışında kalmış seçim (ör. 2. sınıf 4. dönem).
export function choicesWith(current: string): ClassChoice[] {
  const own = parseChoice(current)
  return own && !CLASS_CHOICES.some((c) => c.value === own.value) ? [...CLASS_CHOICES, own] : CLASS_CHOICES
}

// Türün varsayılan sınıfı: sabit sınıflı türde (ör. DGS) türün sınıfı, diğerlerinde 1. sınıf; sınıf krediler
// girildikçe belli olur.
export function defaultChoice(type: TransferType | undefined): string {
  if (type?.classRule === 'FIXED' && type.fixedClassLevel !== null && type.fixedSemester !== null) {
    return choice(type.fixedClassLevel, type.fixedSemester).value
  }
  return FIRST_CLASS
}

// S3: seçilen sınıf sistemin önerisinden (sayılan krediye ya da türün sabit sınıfına göre) farklıysa kırmızı uyarı.
// Kayıt engellenmez; karar komisyonundur.
export function classWarning(
  chosen: ClassChoice | null,
  suggested: { classLevel: number; semester: number } | undefined,
): string | null {
  if (!chosen || !suggested) return null
  if (chosen.classLevel === suggested.classLevel && chosen.semester === suggested.semester) return null
  return (
    `Seçilen sınıf (${chosen.classLevel}. sınıf, ${chosen.semester}. dönem) sistemin önerisinden ` +
    `(${suggested.classLevel}. sınıf, ${suggested.semester}. dönem) farklı.`
  )
}

// Sınıfın ders planı yılı: kaydın yılı 2026 iken 1. sınıf 2026, 2. sınıf 2025, 3. sınıf 2024 girişlilerin planı.
export const planStartYear = (recordYear: number, classLevel: number) => recordYear - (classLevel - 1)
