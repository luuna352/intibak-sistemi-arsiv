// Öğrencinin not tablosu yardımcıları: gönderilecek satırlar ve tabloda olmayan harfler.
import { describe, expect, it } from 'vitest'
import { emptyScaleRow, lettersMissingFromScale, scaleToSend, toEditScale } from './gradeScale'

describe('gradeScale', () => {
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
  })
})
