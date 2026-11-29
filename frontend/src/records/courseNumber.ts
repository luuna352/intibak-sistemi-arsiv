// Ders kredisi / AKTS / saat kutusu için anında uyarı. Sunucudaki kural (RecordService ve CurriculumService
// checkNumber) ile aynı: 0 ile 999.9 arası, virgülden sonra en fazla 1 hane. "3,5" (Türkçe yazım) da kabul edilir.
const NUMBER = /^\d+(?:[.,]\d+)?$|^-\d+(?:[.,]\d+)?$/

/** Sorun yoksa null. Boş kutu uyarı vermez (değer yok demek; zorunluysa sunucu ayrıca söyler). */
export function courseNumberError(text: string): string | null {
  const t = text.trim()
  if (t === '') return null
  if (!NUMBER.test(t)) return 'Sayı olmalı'
  const n = Number(t.replace(',', '.'))
  if (n < 0) return 'Negatif olamaz'
  if (n > 999.9) return 'En fazla 999.9 olabilir'
  const decimals = t.replace(',', '.').split('.')[1] ?? ''
  if (decimals.replace(/0+$/, '').length > 1) return 'En fazla 1 ondalık hane'
  return null
}
