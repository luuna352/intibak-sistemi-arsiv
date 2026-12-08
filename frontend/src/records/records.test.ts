// records.ts yardımcılarının testleri: konu satırları, belgede bölüm bulma, sayı çevirme, kayda gidecek biçim ve
// "Eşleşme" tiki önerisinin uygulanması.
import { describe, expect, it } from 'vitest'
import {
  applySuggestions,
  emptyMatch,
  findSection,
  lines,
  toEditMatch,
  toMatchInput,
  toNumber,
  withPlanTopics,
  type MatchView,
} from './records'

// Testlerde kullanılan sahte hesap sonucu: sadece istenen alanlar değişir.
function view(change: Partial<MatchView> = {}): MatchView {
  return {
    counted: true,
    incoming: [],
    yalova: [],
    grade: null,
    yalovaCredit: 0,
    problems: [],
    warnings: [],
    suggestCounted: true,
    basis: null,
    basisLabel: null,
    contentPercent: null,
    creditWarning: null,
    ...change,
  }
}

describe('lines', () => {
  it('her satırı bir konu sayar, boş satırları ve kenar boşluklarını atar', () => {
    expect(lines('  Diziler \n\n Ağaçlar\n   \nGraflar')).toEqual(['Diziler', 'Ağaçlar', 'Graflar'])
  })
})

describe('toNumber', () => {
  it('Türkçe virgülü kabul eder, boş kutu null olur', () => {
    expect(toNumber('3,5')).toBe(3.5)
    expect(toNumber('4')).toBe(4)
    expect(toNumber('  ')).toBeNull()
  })
})

describe('findSection', () => {
  const sections = [
    { heading: 'İÇİNDEKİLER', code: null, content: 'BIL102 Veri Yapıları' },
    { heading: 'BIL102 Veri Yapıları', code: 'BIL102', content: '' },
    { heading: 'BIL102 - VERİ YAPILARI', code: 'BIL102', content: 'Listeler\nAğaçlar\nGraflar' },
    { heading: 'BIL101 Programlama I', code: 'BIL101', content: 'Değişkenler' },
  ]

  it('büyük/küçük harf ve noktalama farkına bakmadan adı başlıkta bulur, en uzun bölümü seçer', () => {
    expect(findSection(sections, 'veri yapıları')?.content).toBe('Listeler\nAğaçlar\nGraflar')
  })

  it('kelime ortasında eşleşmez ve bulamazsa null döner', () => {
    expect(findSection(sections, 'Yapı')).toBeNull()
    expect(findSection(sections, 'Fizik')).toBeNull()
    expect(findSection(sections, '   ')).toBeNull()
  })

  it('"I" ile yazılan numarayı aynı yazımla bulur', () => {
    expect(findSection(sections, 'Programlama I')?.code).toBe('BIL101')
  })
})

describe('toMatchInput / toEditMatch', () => {
  it('kayıttan gelen satırı düzenlenebilir hale getirip geri çevirince aynı bilgi kalır', () => {
    const saved = view({
      counted: false,
      incoming: [{ code: null, name: 'Data Structures', credit: 3, ects: 5, language: 'EN', grade: 'AA',
        convertedGrade: 'AA', topics: [{ text: 'Lists', covered: false }], source: 4, semester: '3' }],
      yalova: [{ code: 'BSM201', name: 'Veri Yapıları', credit: 3, ects: 5, language: 'TR', grade: null,
        convertedGrade: null, topics: [{ text: 'Listeler', covered: true }, { text: 'Graflar', covered: false }],
        source: null, semester: '3', theoryHours: 3, practiceHours: 1 }],
    })
    // Listedeki 4. ders ekranda 77 numaralı satır; gönderirken 77 yine 4. sıraya döner.
    const edit = toEditMatch(saved, (c) => (c.source === 4 ? 77 : -1))
    expect(edit.incoming[0].sourceKey).toBe(77)
    const input = toMatchInput(edit, (key) => (key === 77 ? 4 : -1))
    expect(input.counted).toBe(false)
    expect(input.incoming).toEqual([{ source: 4, topics: [{ text: 'Lists', covered: false }] }])
    expect(input.yalova[0]).toMatchObject({
      code: 'BSM201',
      name: 'Veri Yapıları',
      semester: '3',
      theoryHours: 3,
      practiceHours: 1,
    })
    expect(input.yalova[0].topics).toEqual([
      { text: 'Listeler', covered: true },
      { text: 'Graflar', covered: false },
    ])
  })

  it('withPlanTopics plandan seçilen Yalova dersinin yarıyıl ve T/U+L saatlerini korur', () => {
    const next = withPlanTopics(emptyMatch(), [
      { code: 'BSM102', name: 'Fizik 1', credit: 4, ects: 5, language: 'TR', semester: 2, theoryHours: 3, practiceHours: 2, content: 'Mekanik' },
    ])
    expect(next.yalova[0]).toEqual({
      code: 'BSM102',
      name: 'Fizik 1',
      credit: 4,
      ects: 5,
      language: 'TR',
      semester: '2',
      theoryHours: 3,
      practiceHours: 2,
    })
  })

  it('listede olmayan derse bağlı karşı ders gönderilmez', () => {
    const m = { ...emptyMatch(), incoming: [{ key: 1, sourceKey: 5, content: '' }] }
    expect(toMatchInput(m, () => -1).incoming).toEqual([])
  })
})

describe('applySuggestions', () => {
  it.each([true, false])('tahmin satırında counted=%s olsa da sistem önerisi satıra dokunmaz', (counted) => {
    const m = { ...emptyMatch(), guessed: true, counted }
    const matches = [m]
    for (const suggestCounted of [true, false]) {
      expect(applySuggestions(matches, [m.key], [view({ suggestCounted })])).toBe(matches)
    }
  })

  it('olumsuz öneri dokunulmamış tiki kaldırır; sonraki olumlu öneri geri koymaz', () => {
    const m = { ...emptyMatch(), counted: true }
    const next = applySuggestions([m], [m.key], [view({ suggestCounted: false })])
    expect(next[0].counted).toBe(false)
    expect(applySuggestions(next, [m.key], [view({ suggestCounted: true })])).toBe(next)
  })

  it('yeni satır tiksiz gelir; olumlu öneri tiki koymaz (3.3, FE-C-14)', () => {
    const m = emptyMatch()
    expect(m).toMatchObject({ counted: false, countedTouched: false })
    const matches = [m]
    expect(applySuggestions(matches, [m.key], [view({ suggestCounted: true })])).toBe(matches)
  })

  it.each([true, false])('komisyonun counted=%s kararına hiçbir öneri dokunmaz', (counted) => {
    const m = { ...emptyMatch(), counted, countedTouched: true }
    const matches = [m]
    for (const suggestCounted of [true, false]) {
      expect(applySuggestions(matches, [m.key], [view({ suggestCounted })])).toBe(matches)
    }
  })

  it('eksik bilgi nedeniyle olumsuz öneri de dokunulmamış tiki kaldırır', () => {
    const m = { ...emptyMatch(), counted: true }
    expect(applySuggestions([m], [m.key], [view({ suggestCounted: false, problems: ['Not girilmemiş.'] })])[0].counted)
      .toBe(false)
  })

  it.each([true, false])('kayıttan açılan counted=%s kararı ters öneriye rağmen korunur', (counted) => {
    const m = toEditMatch(view({ counted }), () => 1)
    expect(m).toMatchObject({ counted, countedTouched: true })
    const matches = [m]
    expect(applySuggestions(matches, [m.key], [view({ suggestCounted: !counted })])).toBe(matches)
  })

  it('sonucu henüz gelmeyen satıra dokunmaz', () => {
    const matches = [{ ...emptyMatch(), counted: true }]
    expect(applySuggestions(matches, [], [])).toBe(matches)
  })

  it('cevap gelene kadar silinen satır yüzünden sonuçlar kaymaz (sıra değil key ile eşleşir)', () => {
    const a = { ...emptyMatch(), counted: true }
    const b = { ...emptyMatch(), counted: true }
    // Önizleme [silinen, b] sırasıyla istenmiş; şimdi sadece b var.
    const next = applySuggestions([b], [a.key - 100, b.key], [view({ suggestCounted: true }), view({ suggestCounted: false })])
    expect(next[0].counted).toBe(false)
  })
})
