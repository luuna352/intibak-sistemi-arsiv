// Öğrenci bilgileri formunun anında uyarıları. Aynı kurallar sunucuda da var (RecordService.validate, TcNo);
// buradaki kontrol yazarken uyarmak içindir, sunucu yine reddeder.

/** TC Kimlik No için uyarı; geçerliyse null. Resmi algoritma: 11 hane, ilk hane 0 değil, 10. ve 11. hane kontrol hanesi. */
export function tcError(tc: string): string | null {
  if (tc === '') return 'TC Kimlik No girilmeli'
  // Sadece 0-9 (Arapça vb. rakamlar da reddedilir; sunucudaki kural da böyle).
  if (!/^[0-9]*$/.test(tc)) return 'Sadece rakam girilmeli'
  if (tc.length !== 11) return `11 hane olmalı (şu an ${tc.length})`
  if (tc[0] === '0') return 'İlk hane 0 olamaz'
  const d = [...tc].map(Number)
  const odd = d[0] + d[2] + d[4] + d[6] + d[8]
  const even = d[1] + d[3] + d[5] + d[7]
  // ((x % 10) + 10) % 10: negatif sonuçta da 0-9 verir.
  const tenth = (((odd * 7 - even) % 10) + 10) % 10
  const eleventh = (odd + even + d[9]) % 10
  return d[9] === tenth && d[10] === eleventh ? null : 'TC Kimlik No geçersiz: kontrol haneleri tutmuyor'
}

/** Türkiye saatine göre bugünün tarihi, "2026-11-29" biçiminde (<input type="date"> ile aynı). */
export function todayInTurkey(now: Date = new Date()): string {
  // en-CA biçimi yıl-ay-gün verir.
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(now)
}

/** En eski kayıt tarihi (sunucudaki sınırla aynı). */
export const MIN_REGISTRATION_DATE = '2010-01-01'

/**
 * Kayıt tarihi zorunlu; 2010'dan eski ve bugünden ileri olamaz. Tarihler "yyyy-aa-gg" metni, sırası metinle aynı.
 */
export function registrationDateError(date: string, today: string): string | null {
  if (date === '') return 'Kayıt tarihi girilmeli'
  if (date < MIN_REGISTRATION_DATE) return "Kayıt tarihi 2010'dan eski olamaz"
  if (date > today) return 'Kayıt tarihi bugünden ileri olamaz'
  return null
}

export const MAX_FULL_NAME = 200
export const MAX_UNIVERSITY = 200
export const MAX_FACULTY_DEPARTMENT = 300

/** Zorunlu metin alanı (üniversite, fakülte / bölüm): boş olamaz, uzunluk sınırı sunucuyla aynı. */
export function requiredTextError(value: string, label: string, max: number): string | null {
  if (value.trim() === '') return `${label} girilmeli`
  if (value.trim().length > max) return `En fazla ${max} karakter olabilir`
  return null
}

export function fullNameError(name: string): string | null {
  if (name.trim() === '') return 'Ad-soyad girilmeli'
  if (name.trim().length > MAX_FULL_NAME) return `En fazla ${MAX_FULL_NAME} karakter olabilir`
  return null
}
