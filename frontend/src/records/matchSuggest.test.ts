// Sıralama, boş ders paylaşımı ve API'ye gitmeyen form işaretleri doğrulanır.
import { describe, expect, it } from 'vitest'
import { toMatchInput, type YalovaCourse } from './records'
import { emptySource, newMatch, toSourceInput, type EditSource } from './sourceCourses'
import { englishOnlyCounterpart, LIST_THRESHOLD, suggestCourses, suggestedMatches } from './matchSuggest'

const source = (name: string, rest: Partial<EditSource> = {}): EditSource => ({ ...emptySource(), name, ...rest })
const course = (code: string, name: string): YalovaCourse => ({ code, name, credit: 3, ects: 6, language: 'TR' })

describe('suggestCourses', () => {
  it('aynı kod güçlüdür: Türkçe eş anlamlı aday ikinci gelir', () => {
    const list = [course('BSM200', 'Nesneye Yönelik Programlama'), course('BSM261', 'BSM261 Object Oriented Programming')]
    const ranked = suggestCourses(source('Object Oriented Programming', { code: 'BSM261', ects: '6' }), list)
    expect(ranked.map((s) => s.course.code)).toEqual(['BSM261', 'BSM200'])
    expect(ranked[0].score).toBeGreaterThan(ranked[1].score)
  })

  it('Veri Yapıları ve Data Structures bulunur; girdi değişmez ve yinelenen aday elenir', () => {
    const list = [course('DS1', 'Data Structures'), course('VY1', 'Veri Yapıları')]
    const snapshot = structuredClone(list)
    const ranked = suggestCourses(source('Veri Yapıları'), [...list, list[0]])
    expect(ranked.map((s) => s.course.name)).toEqual(['Veri Yapıları', 'Data Structures'])
    expect(list).toEqual(snapshot)
  })

  it.each([
    ['İşletim Sistemleri', 'Operating Systems'], ['Bilgisayar Ağları', 'Computer Networks'],
    ['Veri Tabanı', 'Database'], ['Mantık Devreleri', 'Digital Logic'],
    ['Doğrusal Cebir', 'Linear Algebra'], ['Diferansiyel Denklemler', 'Differential Equations'],
    ['Sayısal Yöntemler', 'Numerical Methods'], ['Teknik İngilizce', 'Technical English'],
  ])('%s için %s eş anlamını tanır', (name, translated) => {
    expect(suggestCourses(source(name), [course('Y1', translated)])).toHaveLength(1)
  })

  it('Calculus 1 için ilgisiz ders önermez; kredi ve yakın kod tek başına yeterli değildir', () => {
    expect(suggestCourses(source('Calculus 1', { code: 'BSM100', credit: '3', ects: '6' }),
      [course('BSM101', 'Elektronik'), course('MAT101', 'Matematik 1')])).toEqual([])
    expect(suggestCourses(source(''), [course('X', 'Fizik')])).toEqual([])
  })

  it('kural 1: Türkçe derse İngilizce Yalova dersi önerilmez; İngilizce derse Türkçe Yalova dersi önerilir', () => {
    const plan = [{ ...course('FZK152', 'Physics 2'), language: 'EN' as const }, course('FIZ102', 'Fizik 2')]
    expect(suggestCourses(source('Fizik 2'), plan, LIST_THRESHOLD).map((s) => s.course.code)).toEqual(['FIZ102'])
    expect(suggestCourses(source('Physics 2', { language: 'EN' }), [course('FIZ102', 'Fizik 2')]).map((s) => s.course.code))
      .toEqual(['FIZ102'])
  })

  it('kural 1 ile önerilmeyen İngilizce karşılık bulunur (kutu altındaki neden yazısı için)', () => {
    const physics = { ...course('FZK151', 'Physics 1'), language: 'EN' as const }
    expect(englishOnlyCounterpart(source('Fizik I'), [physics, course('MAT151', 'Matematik 1')])?.code).toBe('FZK151')
    // İngilizce derste ya da uyan İngilizce ders yoksa neden yazısı çıkmaz.
    expect(englishOnlyCounterpart(source('Physics 1', { language: 'EN' }), [physics])).toBeNull()
    expect(englishOnlyCounterpart(source('Sanat Tarihi'), [physics])).toBeNull()
  })

  it('liste barajında farklı numaralı ders 2. aday olur, kutuyu dolduran barajda olmaz', () => {
    const plan = [course('F1', 'Physics 1'), course('F2', 'Physics 2')]
    expect(suggestCourses(source('Fizik 2'), plan).map((s) => s.course.code)).toEqual(['F2'])
    expect(suggestCourses(source('Fizik 2'), plan, LIST_THRESHOLD).map((s) => s.course.code)).toEqual(['F2', 'F1'])
  })

  it('Physics I için Fizik 1 önce gelir; aynı kod olsa bile Fizik 2 numara cezası alır', () => {
    const ranked = suggestCourses(source('Physics I', { code: 'PHY101' }),
      [course('PHY101', 'Fizik 2'), course('PHY101', 'Fizik 1')])
    expect(ranked.map((s) => s.course.name)).toEqual(['Fizik 1', 'Fizik 2'])
    expect(ranked[0].score - ranked[1].score).toBe(40)
  })

  it('IV sonrası Roma rakamlarını (V, VIII) tanır ve eşleşen numarayı öne alır', () => {
    expect(suggestCourses(source('Physics V'), [course('F6', 'Fizik 6'), course('F5', 'Fizik 5')])
      .map((s) => s.course.code)).toEqual(['F5'])
    expect(suggestCourses(source('Physics VIII'), [course('F7', 'Fizik 7'), course('F8', 'Fizik 8')])
      .map((s) => s.course.code)).toEqual(['F8'])
  })

  it('yakın kod ve kredi/AKTS küçük sıralama katkısı sağlar', () => {
    const s = source('Data Structures', { code: 'BSM260', credit: '3', ects: '6' })
    const near = course('BSM261', 'Veri Yapıları')
    const far = { ...course('XYZ999', 'Veri Yapıları'), credit: 5, ects: 8 }
    expect(suggestCourses(s, [far, near]).map((c) => c.course.code)).toEqual(['BSM261', 'XYZ999'])
  })
})

describe('suggestedMatches', () => {
  it('kural 1 kutuya doldurmada da geçerlidir: ad aynı, ortak ders veya çeviri olsa da TR → EN yazılmaz', () => {
    for (const name of ['Fizik I', 'Türkçe II', 'Physics I']) {
      const plan = [course('F1', 'Fizik I'), course('TD2', 'Türk Dili II')]
        .map((c) => ({ ...c, language: 'EN' as const }))
      expect(suggestedMatches([source(name)], plan, [])).toEqual([])
    }
  })

  it('kural 4 ve 3 tahminden önce gelir, numarası farklı ortak ders eşleşmez', () => {
    const sources = [source('Physics I', { code: 'FIZ1' }), source('Fizik I'), source('Türkçe II'), source('Türk Dili III')]
    const result = suggestedMatches(sources, [course('FIZ1', 'Fizik I'), course('TD2', 'Türk Dili II')], [])
    expect(result.map((m) => m.incoming[0].sourceKey)).toEqual([sources[1].key, sources[2].key])
    expect(result.every((m) => !m.counted && !m.countedTouched && !m.guessed)).toBe(true)
  })

  it('öğrenci sırası yerine en yüksek puanlı çift kazanır; plan dersi bir kez kullanılır', () => {
    const weak = source('Data Structures')
    const strong = source('Data Structures', { code: 'DS1' })
    const plan = [course('DS1', 'Veri Yapıları')]
    const result = suggestedMatches([weak, strong], plan, [])
    expect(result).toHaveLength(1)
    expect(result[0].incoming[0].sourceKey).toBe(strong.key)
    expect(result[0]).toMatchObject({ guessed: true, counted: false, countedTouched: false })
    expect(suggestedMatches([weak, strong], plan, result)).toEqual([])
  })

  it('dolu ve elle boşaltılmış derslere dokunmaz; boşaltma kararı APIye gider, öneri işareti gitmez', () => {
    const [a, b, c] = [source('Fizik I'), source('Veri Yapıları', { matchDismissed: true }), source('Data Structures')]
    const plan = [course('F1', 'Fizik I'), course('DS1', 'Veri Yapıları')]
    const existing = newMatch([a.key], [plan[1]], () => '')
    expect(suggestedMatches([a, b, c], plan, [existing])).toEqual([])
    // S21: "elle boşaltıldı" kaydedilir (V28); işaretsiz ders false gider.
    expect(toSourceInput(b).matchDismissed).toBe(true)
    expect(toSourceInput(c).matchDismissed).toBe(false)
    expect(toMatchInput({ ...existing, guessed: true }, () => 0)).not.toHaveProperty('guessed')
  })
})
