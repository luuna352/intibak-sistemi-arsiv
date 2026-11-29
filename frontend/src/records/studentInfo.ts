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

/** Kayıt tarihi bugünden ileri olamaz; boş tarih uyarı vermez. Tarihler "yyyy-aa-gg" metni, sırası metinle aynı. */
export function registrationDateError(date: string, today: string): string | null {
  return date !== '' && date > today ? 'Kayıt tarihi bugünden ileri olamaz' : null
}

export const MAX_FULL_NAME = 200

export function fullNameError(name: string): string | null {
  if (name.trim() === '') return 'Ad-soyad girilmeli'
  if (name.trim().length > MAX_FULL_NAME) return `En fazla ${MAX_FULL_NAME} karakter olabilir`
  return null
}
