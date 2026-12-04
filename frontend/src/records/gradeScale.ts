// Öğrencinin geldiği üniversitenin not tablosu (harf -> puan aralığı, V16). Kayda aittir, transkriptten okunur.
// Hesap backend'de: harf -> aralığın üst puanı (öğrenci lehine) -> seçilen PT tablosu -> Yalova harfi.

import type { GradeRow } from '../grades/gradeTable'

/** Backend'den gelen satır. */
export type ScaleView = { letter: string; minScore: number | null; maxScore: number }

/** Ekranda düzenlenen satır: kutular metin; key React listesi için. */
export type EditScale = { key: string; letter: string; minScore: string; maxScore: string }

let nextKey = 0
const newKey = () => `scale-${nextKey++}`

export const emptyScaleRow = (): EditScale => ({ key: newKey(), letter: '', minScore: '', maxScore: '' })

const formatScaleRow = (s: ScaleView, key: string): EditScale => ({
  key,
  letter: s.letter,
  minScore: s.minScore === null ? '' : String(s.minScore),
  maxScore: String(s.maxScore),
})

export const toEditScale = (s: ScaleView): EditScale => formatScaleRow(s, newKey())

// PT1'de puan aralığı olmayan özel notları atla.
export function yalovaScaleRows(rows: GradeRow[]): EditScale[] {
  return rows.flatMap(({ sourceMin, sourceMax, targetLetter }, i) =>
    sourceMin === null || sourceMax === null
      ? []
      : [formatScaleRow({ letter: targetLetter, minScore: sourceMin, maxScore: sourceMax }, `yalova-scale-${i}`)],
  )
}

export const hasScaleInput = (row: EditScale): boolean =>
  row.letter.trim() !== '' || row.minScore.trim() !== '' || row.maxScore.trim() !== ''

// "72,5" -> 72.5; boş ya da sayı değilse null.
function numberOf(text: string): number | null {
  const value = Number(text.trim().replace(',', '.'))
  return text.trim() === '' || Number.isNaN(value) ? null : value
}

/**
 * Backend'e gidecek satırlar. Tamamen boş satır gönderilmez (yeni eklenmiş, henüz yazılmamış). Yarım satır gider:
 * önizleme onu yok sayar, kaydetme hangi satırın eksik olduğunu söyler.
 */
export function scaleToSend(rows: EditScale[]) {
  return rows
    .filter(hasScaleInput)
    .map((r) => ({ letter: r.letter.trim(), minScore: numberOf(r.minScore), maxScore: numberOf(r.maxScore) }))
}

/**
 * Öğrencinin ders listesinde geçen ama tabloda olmayan harf notları (okuma ya da yazma eksikliği olabilir). Sayı
 * notları (85) ve tablo boşken bir şey döndürmez: tablo yoksa not doğrudan PT tablosunda aranır. DZ (devamsız) ve
 * BL (notsuz başarılı) puan karşılığı olan not değildir, not tablosunda aranmaz.
 */
const NOT_A_GRADE = new Set(['DZ', 'DEVAMSIZ', 'BL'])

export function lettersMissingFromScale(rows: EditScale[], grades: (string | null)[]): string[] {
  const inScale = new Set(rows.map((r) => r.letter.trim().toLocaleUpperCase('tr')).filter((l) => l !== ''))
  if (inScale.size === 0) return []
  const missing = new Set<string>()
  for (const grade of grades) {
    const g = (grade ?? '').trim().toLocaleUpperCase('tr')
    if (g !== '' && numberOf(g) === null && !NOT_A_GRADE.has(g) && !inScale.has(g)) missing.add(g)
  }
  return [...missing].sort()
}
