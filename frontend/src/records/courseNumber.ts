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

// Öğrencinin not kutusu için anında biçim uyarısı. Notun tabloda olup olmadığına sunucu bakar (MatchCalculator);
// burada sadece hiçbir tabloda olamayacak yazım yakalanır: harf notu (BA, B+, YT gibi 1-3 harf ve isteğe bağlı +/-)
// ya da 0 ile 100 arası sayı (100'lük ya da 4'lük not, "3,5" de olur).
const LETTER_GRADE = /^\p{L}{1,3}[+-]?$/u
const NUMBER_GRADE = /^\d+(?:[.,]\d+)?$/

/** Sorun yoksa null. Boş kutu uyarı vermez (not girilmediğini sunucu satır uyarısında söyler). */
export function gradeError(text: string): string | null {
  const t = text.trim()
  if (t === '' || LETTER_GRADE.test(t)) return null
  if (NUMBER_GRADE.test(t) && Number(t.replace(',', '.')) <= 100) return null
  return 'Not harf (BA, B+ gibi) ya da 0-100 arası sayı olmalı.'
}
