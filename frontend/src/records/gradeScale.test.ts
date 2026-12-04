// Öğrencinin not tablosu yardımcıları: gönderilecek satırlar ve tabloda olmayan harfler.
import { describe, expect, it } from 'vitest'
import { emptyScaleRow, lettersMissingFromScale, scaleToSend, toEditScale, yalovaScaleRows } from './gradeScale'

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

  it('ders listesinde olup tabloda olmayan harfleri bulur', () => {
    const rows = [toEditScale({ letter: 'BB', minScore: 73, maxScore: 80 })]
    expect(lettersMissingFromScale(rows, ['bb', 'CB', '85', null, 'CB', 'AA'])).toEqual(['AA', 'CB'])
    // Tablo boşsa uyarı yok: notlar doğrudan PT tablosunda aranır.
    expect(lettersMissingFromScale([emptyScaleRow()], ['CB'])).toEqual([])
    // DZ ve BL puanı olan not değil: not tablosunda olmamaları uyarı değil.
    expect(lettersMissingFromScale(rows, ['DZ', 'dz', 'BL', 'Devamsız', 'AA'])).toEqual(['AA'])
  })
})
