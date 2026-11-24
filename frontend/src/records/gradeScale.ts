// Öğrencinin geldiği üniversitenin not tablosu (harf -> puan aralığı, V16). Kayda aittir, transkriptten okunur.
// Hesap backend'de: harf -> aralığın üst puanı (öğrenci lehine) -> seçilen PT tablosu -> Yalova harfi.

/** Backend'den gelen satır. */
export type ScaleView = { letter: string; minScore: number | null; maxScore: number }

/** Ekranda düzenlenen satır: kutular metin; key React listesi için. */
export type EditScale = { key: string; letter: string; minScore: string; maxScore: string }

let nextKey = 0
const newKey = () => `scale-${nextKey++}`

export const emptyScaleRow = (): EditScale => ({ key: newKey(), letter: '', minScore: '', maxScore: '' })

export const toEditScale = (s: ScaleView): EditScale => ({
  key: newKey(),
  letter: s.letter,
  minScore: s.minScore === null ? '' : String(s.minScore),
  maxScore: String(s.maxScore),
})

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
    .filter((r) => r.letter.trim() !== '' || r.minScore.trim() !== '' || r.maxScore.trim() !== '')
    .map((r) => ({ letter: r.letter.trim(), minScore: numberOf(r.minScore), maxScore: numberOf(r.maxScore) }))
}

/**
 * Öğrencinin ders listesinde geçen ama tabloda olmayan harf notları (okuma ya da yazma eksikliği olabilir). Sayı
 * notları (85) ve tablo boşken bir şey döndürmez: tablo yoksa not doğrudan PT tablosunda aranır.
 */
export function lettersMissingFromScale(rows: EditScale[], grades: (string | null)[]): string[] {
  const inScale = new Set(rows.map((r) => r.letter.trim().toLocaleUpperCase('tr')).filter((l) => l !== ''))
  if (inScale.size === 0) return []
  const missing = new Set<string>()
  for (const grade of grades) {
    const g = (grade ?? '').trim().toLocaleUpperCase('tr')
    if (g !== '' && numberOf(g) === null && !inScale.has(g)) missing.add(g)
  }
  return [...missing].sort()
}
