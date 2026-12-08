// Plan ekranındaki ders satırının tipi ve konu yardımcıları (PlansPage ve PlanCourseRow birlikte kullanır).
import { guessLanguage } from '../records/courseLanguage'

// Ekranda düzenlenen ders: kutular metin tutar, kaydederken sayıya çevrilir. key: React'in satırları ayırt etmesi
// için sabit numara (satır silinince/eklenince kutuların karışmaması için dizideki sıra kullanılmaz).
export type EditRow = {
  key: number
  semester: string
  groupName: string
  code: string
  name: string
  zs: 'Z' | 'S'
  language: 'TR' | 'EN'
  theory: string
  practice: string
  credit: string
  ects: string
  content: string
  // Seçmeli havuzu dersinin türü (hangi sekmede görüneceği); yarıyıl dersinde boş.
  electiveType: ElectiveType | ''
}

export type ElectiveType = 'TEKNIK' | 'SOSYAL'

// İçerikteki konular: her satır bir konu, boş satırlar atlanır.
export const topicsOf = (content: string) => content.split('\n').map((x) => x.trim()).filter((x) => x !== '')
// İçerik kutusundaki konu sayısı (boş satırlar sayılmaz).
export const topicCount = (content: string) => topicsOf(content).length

// Sayı kutuları (saat, kredi, AKTS): kutunun id'si ve hata özetindeki adı (0.5).
export const NUMBER_FIELDS = ['theory', 'practice', 'credit', 'ects'] as const
export type NumberField = (typeof NUMBER_FIELDS)[number]
export const NUMBER_NAMES: Record<NumberField, string> = {
  theory: 'T (teorik saat)', practice: 'U (uygulama saati)', credit: 'Kredi', ects: 'AKTS',
}
export const numberFieldId = (key: number, field: NumberField) => `plan-${key}-${field}`

/**
 * Adı bir dilde görünüp Dil sütunu öbür dilde olan dersler (ör. adı İngilizce, dili TR). Kural 1 dile bakar: dil
 * yanlışsa Türkçe derse yanlış "sayılmaz" uyarısı çıkar. Sadece uyarı içindir; ad belirsizse ders listelenmez.
 */
export function languageMismatches(rows: EditRow[]): { row: EditRow; looksLike: 'TR' | 'EN' }[] {
  return rows.flatMap((row) => {
    const looksLike = guessLanguage(row.name)
    return looksLike !== null && looksLike !== row.language ? [{ row, looksLike }] : []
  })
}
