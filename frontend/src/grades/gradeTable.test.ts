// gradeTable.ts testleri: not tablosu satırlarının ekranda yazılışı ve ekrandan backend'e çevrilmesi.
import { describe, expect, it } from 'vitest'
import { scoreCoverageError, scoreSourceError, sourceCells, toEditRow, toRowInput, type EditRow } from './gradeTable'

describe('sourceCells', () => {
  it("100'lükte aralığı, tek sayıyı ya da özel notu yazar", () => {
    const row = { sourceLetter: null, sourceMin: 90, sourceMax: 100, targetLetter: 'AA', targetPoints: 4 }
    expect(sourceCells('SCORE', row)).toEqual(['90-100'])
    expect(sourceCells('SCORE', { ...row, sourceMin: 100, sourceMax: 100 })).toEqual(['100'])
    expect(sourceCells('SCORE', { ...row, sourceLetter: 'DEVAMSIZ', sourceMin: null, sourceMax: null })).toEqual(['DEVAMSIZ'])
  })

  it('harf ve sayı tablosunda sayısı olmayan not için çizgi koyar', () => {
    const row = { sourceLetter: 'F0', sourceMin: null, sourceMax: null, targetLetter: 'FF', targetPoints: 0 }
    expect(sourceCells('LETTER_NUMBER', row)).toEqual(['F0', '—'])
    expect(sourceCells('LETTER_NUMBER', { ...row, sourceLetter: 'A-', sourceMin: 3.7 })).toEqual(['A-', '3.70'])
  })
})

describe('toRowInput', () => {
  it("100'lükte virgüllü ve boşluklu aralığı okur", () => {
    expect(toRowInput('SCORE', { source: '85,5 - 89', number: '', targetLetter: 'BA' })).toEqual({
      sourceLetter: null,
      sourceMin: 85.5,
      sourceMax: 89,
      targetLetter: 'BA',
    })
  })

  it("100'lükte sayı değilse özel not sayar", () => {
    expect(toRowInput('SCORE', { source: 'DEVAMSIZ', number: '', targetLetter: 'FF' })).toMatchObject({
      sourceLetter: 'DEVAMSIZ',
      sourceMin: null,
    })
  })

  it('harf ve sayıyı alt-üst sınır olarak aynı sayıyla gönderir; ekrana geri çevirince aynı kalır', () => {
    const input = toRowInput('LETTER_NUMBER', { source: 'B+', number: '3,3', targetLetter: 'BA' })
    expect(input).toEqual({ sourceLetter: 'B+', sourceMin: 3.3, sourceMax: 3.3, targetLetter: 'BA' })
    expect(toEditRow('LETTER_NUMBER', { ...input, targetLetter: 'BA', targetPoints: 3.5 })).toEqual({
      source: 'B+',
      number: '3.30',
      targetLetter: 'BA',
    })
  })
})

describe('scoreSourceError', () => {
  it('tam sayı aralığı, tek sayıyı ve özel notu kabul eder; boş kutu uyarı vermez', () => {
    for (const ok of ['90-100', ' 85 - 89 ', '100', '0', 'DEVAMSIZ', '']) {
      expect(scoreSourceError(ok)).toBeNull()
    }
  })

  it('ondalık, harfli ya da bozuk aralığa "tam sayı" uyarısı verir', () => {
    for (const bad of ['85.5-89', '85,5-89', '8a-90', '85-', '-5-10', '1e2', '85-89-90']) {
      expect(scoreSourceError(bad)).toBe('Aralık tam sayı olmalı (örn. 85-89)')
    }
  })

  it('0-100 dışını ve ters aralığı reddeder', () => {
    expect(scoreSourceError('90-101')).toBe('0-100 arasında olmalı, alt sınır üstten büyük olamaz')
    expect(scoreSourceError('89-85')).toBe('0-100 arasında olmalı, alt sınır üstten büyük olamaz')
  })
})

describe('scoreCoverageError', () => {
  const rows = (...sources: string[]): EditRow[] => sources.map((source) => ({ source, number: '', targetLetter: 'AA' }))

  it('0-100 boşluksuz kapsanınca uyarı vermez; özel not satırı hesaba girmez', () => {
    expect(scoreCoverageError(rows('90-100', '0-89', 'DEVAMSIZ'))).toBeNull()
  })

  it('boşta kalan puanları yazar', () => {
    expect(scoreCoverageError(rows('0-39', '41-100'))).toBe('40 puan hiçbir nota karşılık gelmiyor.')
    expect(scoreCoverageError(rows('10-100'))).toBe('0-9 arası puanlar hiçbir nota karşılık gelmiyor.')
    expect(scoreCoverageError(rows('0-89'))).toBe('90-100 arası puanlar hiçbir nota karşılık gelmiyor.')
    expect(scoreCoverageError(rows('DEVAMSIZ'))).toBe('0-100 arası puanlar hiçbir nota karşılık gelmiyor.')
  })

  it('üst üste binen aralıkları yazar', () => {
    expect(scoreCoverageError(rows('0-85', '85-100'))).toBe('0-85 ve 85-100 aralıkları üst üste biniyor.')
  })

  it('hatalı satır varken kapsama yazılmaz (önce satır düzeltilir)', () => {
    expect(scoreCoverageError(rows('0-84.5', '85-100'))).toBeNull()
  })
})
