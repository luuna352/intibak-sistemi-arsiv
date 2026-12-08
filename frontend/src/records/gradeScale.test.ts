// Öğrencinin not tablosu yardımcıları: gönderilecek satırlar ve tabloda olmayan harfler.
import { describe, expect, it } from 'vitest'
import {
  emptyScaleRow,
  lettersMissingFromScale,
  scaleOverlapWarnings,
  scaleToSend,
  toEditScale,
  validateGradeScale,
  yalovaScaleRows,
} from './gradeScale'

describe('gradeScale', () => {
  it('PT1 puan aralıklarını Yalova harfleriyle aktarır, özel notu atlar', () => {
    expect(yalovaScaleRows([
      { sourceLetter: null, sourceMin: 90, sourceMax: 100, targetLetter: 'AA', targetPoints: 4 },
      { sourceLetter: null, sourceMin: 0, sourceMax: 29, targetLetter: 'FF', targetPoints: 0 },
      { sourceLetter: 'DEVAMSIZ', sourceMin: null, sourceMax: null, targetLetter: 'DZ', targetPoints: 0 },
    ])).toEqual([
      { key: 'yalova-scale-0', letter: 'AA', minScore: '90', maxScore: '100' },
      { key: 'yalova-scale-1', letter: 'FF', minScore: '0', maxScore: '29' },
    ])
  })

  it('boş satırı göndermez, virgüllü puanı sayıya çevirir', () => {
    const rows = [toEditScale({ letter: 'BB', minScore: 73, maxScore: 80 }), emptyScaleRow(),
      { ...emptyScaleRow(), letter: ' cb ', minScore: '', maxScore: '72,5' }]
    expect(scaleToSend(rows)).toEqual([
      { letter: 'BB', minScore: 73, maxScore: 80 },
      { letter: 'cb', minScore: null, maxScore: 72.5 },
    ])
  })

  it('ders listesinde olup tabloda olmayan harfleri bulur (devamsiz dahil DEVAMSİZ yok sayılır)', () => {
    const rows = [toEditScale({ letter: 'BB', minScore: 73, maxScore: 80 })]
    expect(lettersMissingFromScale(rows, ['bb', 'CB', '85', '89,95', null, 'CB', 'AA'])).toEqual(['AA', 'CB'])
    // Tablo boşsa uyarı yok: notlar doğrudan PT tablosunda aranır.
    expect(lettersMissingFromScale([emptyScaleRow()], ['CB'])).toEqual([])
    // DZ, DEVAMSIZ/DEVAMSİZ ve BL puanı olan not değil: not tablosunda olmamaları uyarı değil.
    expect(lettersMissingFromScale(rows, ['DZ', 'dz', 'BL', 'Devamsız', 'devamsiz', 'DEVAMSİZ', 'AA'])).toEqual(['AA'])
  })

  it('2 ondalıklı puanı kabul eder; bilimsel gösterim, 3 ondalık ve 10 karakteri aşan harfi reddeder', () => {
    const valid = [{ ...emptyScaleRow(), letter: 'BA', minScore: '3.75', maxScore: '89,95' }]
    expect(validateGradeScale(valid).rowErrors.size).toBe(0)

    const badScientific = [{ ...emptyScaleRow(), letter: 'AA', minScore: '1e1', maxScore: '1e2' }]
    const sciErrors = validateGradeScale(badScientific).rowErrors.get(badScientific[0].key)
    expect(sciErrors?.minScore).toBe('Geçerli bir sayı girin')
    expect(sciErrors?.maxScore).toBe('Geçerli bir sayı girin')

    const tooManyDecimals = [{ ...emptyScaleRow(), letter: 'BB', minScore: '70', maxScore: '89.995' }]
    expect(validateGradeScale(tooManyDecimals).rowErrors.get(tooManyDecimals[0].key)?.maxScore).toBe(
      'Geçerli bir sayı girin',
    )

    const longLetter = [{ ...emptyScaleRow(), letter: 'A'.repeat(11), minScore: '70', maxScore: '80' }]
    expect(validateGradeScale(longLetter).rowErrors.get(longLetter[0].key)?.letter).toBe(
      'En fazla 10 karakter olabilir',
    )
  })
})

describe('scaleOverlapWarnings (SC-15, sadece uyarı)', () => {
  const r = (letter: string, minScore: string, maxScore: string) => ({ ...emptyScaleRow(), letter, minScore, maxScore })

  it('iç içe geçen ve uçları değen aralıkları ayrı mesajla yazar, sıraya bakmaz', () => {
    expect(scaleOverlapWarnings([r('CB', '78', '85'), r('BB', '73', '80')]))
      .toEqual(['BB (73-80) ve CB (78-85) puan aralıkları üst üste biniyor.'])
    expect(scaleOverlapWarnings([r('BA', '80', '89'), r('BB', '73', '80')]))
      .toEqual(['BB (73-80) ve BA (80-89) aralıkları 80 puanda birleşiyor: 80 iki harfte de var.'])
  })

  it('ayrık aralıklarda, tek puanlık ayrı satırlarda ve hatalı satırlarda uyarı yok', () => {
    expect(scaleOverlapWarnings([r('BB', '73', '79'), r('BA', '80', '89'), r('CB', '', '70'), r('CC', '', '71')]))
      .toEqual([])
    expect(scaleOverlapWarnings([r('BB', '73', '80'), r('CB', '78', 'abc')])).toEqual([])
  })

  it('alt puanı boş satır başka aralığın içine düşerse ya da iki satır aynı puandaysa uyarır', () => {
    expect(scaleOverlapWarnings([r('BB', '73', '80'), r('CB', '', '78')]))
      .toEqual(['BB (73-80) ve CB (78) puan aralıkları üst üste biniyor.'])
    expect(scaleOverlapWarnings([r('BB', '', '80'), r('CB', '', '80')]))
      .toEqual(['BB (80) ve CB (80) puan aralıkları üst üste biniyor.'])
  })
})
