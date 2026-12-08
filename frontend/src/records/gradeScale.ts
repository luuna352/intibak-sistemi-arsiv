// Öğrencinin geldiği üniversitenin not tablosu (harf -> puan aralığı, V16). Kayda aittir, transkriptten okunur.
// Hesap backend'de: harf -> aralığın üst puanı (öğrenci lehine) -> seçilen PT tablosu -> Yalova harfi.

import type { Problem } from '../components/problems'
import type { GradeRow } from '../grades/gradeTable'

export const MAX_SCALE_ROWS = 40
export const scaleFieldId = (key: string, field: 'letter' | 'minScore' | 'maxScore') => `not-tablosu-${key}-${field}`

export type ScaleRowErrors = { letter: string | null; minScore: string | null; maxScore: string | null }
export type ScaleValidation = {
  rowErrors: Map<string, ScaleRowErrors>
  tooManyRows: string | null
}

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

// "72,5" -> 72.5, "89.95" -> 89.95; bilimsel gösterim (1e2) veya 2'den fazla ondalık reddedilir.
const SCORE_NUMBER = /^-?\d+(?:[.,]\d{1,2})?$/

function numberOf(text: string): number | null {
  const trimmed = text.trim()
  if (trimmed === '' || !SCORE_NUMBER.test(trimmed)) return null
  const value = Number(trimmed.replace(',', '.'))
  return Number.isFinite(value) ? value : null
}

/**
 * Öğrencinin not tablosu doğrulaması: boş satırlar yok sayılır; dolu satırlarda harf ve üst puan zorunlu, puanlar
 * 0-100 arasında, alt puan üstten büyük olamaz, aynı harf iki kez yazılamaz, en fazla 40 satır.
 */
export function validateGradeScale(rows: EditScale[]): ScaleValidation {
  const filled = rows.filter(hasScaleInput)
  const tooManyRows =
    filled.length > MAX_SCALE_ROWS ? `Öğrencinin not tablosuna en fazla ${MAX_SCALE_ROWS} satır girilebilir.` : null

  const letterCounts = new Map<string, number>()
  for (const r of filled) {
    const key = r.letter.trim().toLocaleUpperCase('tr')
    if (key !== '') letterCounts.set(key, (letterCounts.get(key) ?? 0) + 1)
  }

  const rowErrors = new Map<string, ScaleRowErrors>()

  for (const r of rows) {
    if (!hasScaleInput(r)) continue

    const trimmedLetter = r.letter.trim()
    let letter: string | null = null
    if (trimmedLetter === '') letter = 'Harf girilmeli'
    else if (trimmedLetter.length > 10) letter = 'En fazla 10 karakter olabilir'
    else if ((letterCounts.get(trimmedLetter.toLocaleUpperCase('tr')) ?? 0) > 1) {
      letter = 'Bu harf tabloda birden fazla kez yazılmış'
    }

    const trimmedMin = r.minScore.trim()
    const minVal = numberOf(r.minScore)
    let minScore: string | null = null
    if (trimmedMin !== '') {
      if (minVal === null) minScore = 'Geçerli bir sayı girin'
      else if (minVal < 0 || minVal > 100) minScore = '0-100 arasında olmalı'
    }

    const trimmedMax = r.maxScore.trim()
    const maxVal = numberOf(r.maxScore)
    let maxScore: string | null = null
    if (trimmedMax === '') maxScore = 'Üst puan girilmeli'
    else if (maxVal === null) maxScore = 'Geçerli bir sayı girin'
    else if (maxVal < 0 || maxVal > 100) maxScore = '0-100 arasında olmalı'

    if (minScore === null && maxScore === null && minVal !== null && maxVal !== null && minVal > maxVal) {
      minScore = 'Alt puan üst puandan büyük olamaz'
    }

    if (letter || minScore || maxScore) {
      rowErrors.set(r.key, { letter, minScore, maxScore })
    }
  }

  return { rowErrors, tooManyRows }
}

/**
 * SC-15: üst üste binen ya da uçları değen aralıklar (BB 73-80 ve CB 78-85; BB 73-80 ve BA 80-89). Hesap harften puana
 * gider (harfin üst puanı), puandan harfe gitmez; bu yüzden sonuç bozulmaz. Yine de transkriptten yanlış aktarılmış
 * olabileceği için uyarılır; kayıt engellenmez. Alt puanı boş satır tek puan (üst puan) sayılır. Hatalı satırlar
 * (rowErrors) burada yok sayılır, onların hatası ayrıca gösterilir.
 */
export function scaleOverlapWarnings(rows: EditScale[]): string[] {
  const { rowErrors } = validateGradeScale(rows)
  const ranges = rows
    .filter((r) => hasScaleInput(r) && !rowErrors.has(r.key))
    .map((r) => {
      const max = numberOf(r.maxScore) as number
      return { letter: r.letter.trim(), min: numberOf(r.minScore) ?? max, max }
    })
    .sort((a, b) => a.min - b.min || a.max - b.max)
  const label = (r: { letter: string; min: number; max: number }) =>
    r.min === r.max ? `${r.letter} (${r.max})` : `${r.letter} (${r.min}-${r.max})`
  const warnings: string[] = []
  for (let i = 0; i < ranges.length; i++) {
    for (let j = i + 1; j < ranges.length; j++) {
      const [a, b] = [ranges[i], ranges[j]]
      if (b.min > a.max) continue
      if (b.min === a.max && a.min < a.max && b.min < b.max) {
        warnings.push(`${label(a)} ve ${label(b)} aralıkları ${a.max} puanda birleşiyor: ${a.max} iki harfte de var.`)
      } else {
        warnings.push(`${label(a)} ve ${label(b)} puan aralıkları üst üste biniyor.`)
      }
    }
  }
  return warnings
}

/** Hata özeti (ErrorSummary) için not tablosu maddeleri. */
export function scaleProblems(rows: EditScale[]): Problem[] {
  const { rowErrors, tooManyRows } = validateGradeScale(rows)
  const problems: Problem[] = []
  const fields = [
    ['letter', 'Harf'],
    ['minScore', 'Alt puan'],
    ['maxScore', 'Üst puan'],
  ] as const

  rows.forEach((r, i) => {
    const err = rowErrors.get(r.key)
    if (!err) return
    const rowLabel = r.letter.trim() ? `${i + 1}. satır (${r.letter.trim()})` : `${i + 1}. satır`
    for (const [field, label] of fields) {
      if (err[field]) {
        problems.push({
          field: scaleFieldId(r.key, field),
          text: `Öğrencinin not tablosu, ${rowLabel}: ${label}: ${err[field]}`,
        })
      }
    }
  })
  if (tooManyRows) problems.push({ text: tooManyRows })
  return problems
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
const NOT_A_GRADE = new Set(['DZ', 'DEVAMSIZ', 'DEVAMSİZ', 'BL'])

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
