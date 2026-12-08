// Word düzenindeki eşleştirme ekranının kuralları (3.1): blokların sırası, çoğa-bir birleşme, ayırma ve silme.
import { describe, expect, it } from 'vitest'
import {
  buildBlocks,
  changeYalova,
  detachSource,
  distinctCourses,
  orderBySemester,
  notInPlan,
  pickForSource,
  resultsByKey,
  searchCourses,
  withoutSource,
} from './matchRows'
import { courseKey, type YalovaCourse } from './records'
import { emptySource, newMatch, type EditSource } from './sourceCourses'

const source = (name: string): EditSource => ({ ...emptySource(), name })
const course = (code: string, name: string, content: string | null = null): YalovaCourse => ({
  code, name, credit: 3, ects: 5, language: 'TR', content,
})
const noContent = () => ''

describe('buildBlocks', () => {
  it('blokları transkript sırasıyla dizer; eşleştirme ilk dersinin yerinde, eşleşmeyen kendi yerinde', () => {
    const [a, b, c] = [source('A'), source('B'), source('C')]
    // C ile A aynı Yalova dersine sayılmış (çoğa-bir); B eşleşmemiş.
    const m = newMatch([c.key, a.key], [course('Y1', 'Yalova 1')], noContent)
    const blocks = buildBlocks([a, b, c], [m])
    expect(blocks.map((x) => x.key)).toEqual([`s${a.key}`, `s${b.key}`])
    expect(blocks[0].sources).toEqual([a, c])
    expect(blocks[0].index).toBe(0)
    expect(blocks[1].match).toBeNull()
  })

  it('öğrenci dersi silinmiş eski eşleştirme en sona gelir', () => {
    const a = source('A')
    const orphan = newMatch([999], [course('Y1', 'Yalova 1')], noContent)
    const blocks = buildBlocks([a], [orphan])
    expect(blocks.map((x) => x.key)).toEqual([`s${a.key}`, `m${orphan.key}`])
    expect(blocks[1].sources).toEqual([])
  })
})

describe('pickForSource', () => {
  it('kullanılmayan Yalova dersi seçilince yeni eşleştirme açılır, konular plandan gelir', () => {
    const a = source('Algoritmalar')
    const next = pickForSource([], a.key, course('BSM101', 'Programlamaya Giriş', 'Döngüler'), () => 'Diziler')
    expect(next).toHaveLength(1)
    expect(next[0].incoming[0]).toMatchObject({ sourceKey: a.key, content: 'Diziler' })
    expect(next[0]).toMatchObject({ counted: false, countedTouched: false })
    expect(next[0].yalovaTopics['BSM101|Programlamaya Giriş'].text).toBe('Döngüler')
  })

  it('başka satırda kullanılan Yalova dersi seçilince ders o satıra katılır (çoğa-bir), kredi iki kez sayılmaz', () => {
    const [a, b] = [source('Prog. I'), source('Prog. Lab.')]
    const y = course('BSM101', 'Programlamaya Giriş')
    const first = pickForSource([], a.key, y, noContent)
    const next = pickForSource(first, b.key, y, noContent)
    expect(next).toHaveLength(1)
    expect(next[0].incoming.map((c) => c.sourceKey)).toEqual([a.key, b.key])
    expect(next[0].yalova).toHaveLength(1)
    expect(next[0].counted).toBe(false)
  })

  it.each([true, false])('çoğa-bir ders eklenince mevcut counted=%s kararı korunur', (counted) => {
    const y = course('Y1', 'Yalova 1')
    const m = { ...newMatch([1], [y], noContent), counted, countedTouched: true }
    expect(pickForSource([m], 2, y, noContent)[0]).toMatchObject({ counted, countedTouched: true })
  })
})

describe('changeYalova', () => {
  it('Yalova dersleri kaldırılınca eşleştirme kalkar (dersler eşleşmemiş satıra döner)', () => {
    const a = source('A')
    const m = newMatch([a.key], [course('Y1', 'Yalova 1')], noContent)
    expect(changeYalova([m], m.key, [])).toEqual([])
  })

  it('başka satırdaki ders eklenince iki satır birleşir; yazılmış konular korunur', () => {
    const [a, b] = [source('A'), source('B')]
    const [y1, y2] = [course('Y1', 'Yalova 1'), course('Y2', 'Yalova 2')]
    const m1 = { ...newMatch([a.key], [y1], noContent), yalovaTopics: { [courseKey(y1)]: { text: 'K1', covered: ['K1'] } } }
    const m2 = { ...newMatch([b.key], [y2], noContent), yalovaTopics: { [courseKey(y2)]: { text: 'K2', covered: [] } } }
    const next = changeYalova([m1, m2], m1.key, [y1, y2])
    expect(next).toHaveLength(1)
    expect(next[0].key).toBe(m1.key)
    expect(next[0].incoming.map((c) => c.sourceKey)).toEqual([a.key, b.key])
    expect(next[0].yalova.map(courseKey)).toEqual([courseKey(y1), courseKey(y2)])
    expect(next[0].yalovaTopics[courseKey(y1)].covered).toEqual(['K1'])
    expect(next[0].yalovaTopics[courseKey(y2)].text).toBe('K2')
  })

  it('bire-çok: kullanılmayan ikinci Yalova dersi aynı satıra eklenir', () => {
    const a = source('A')
    const m = newMatch([a.key], [course('Y1', 'Yalova 1')], noContent)
    const next = changeYalova([m], m.key, [course('Y1', 'Yalova 1'), course('Y2', 'Yalova 2')])
    expect(next).toHaveLength(1)
    expect(next[0].yalova).toHaveLength(2)
    expect(next[0]).toMatchObject({ counted: false, countedTouched: false })
  })

  it.each([true, false])('bire-çok ekleme ve ders değiştirme mevcut counted=%s kararını korur', (counted) => {
    const [y1, y2] = [course('Y1', 'Yalova 1'), course('Y2', 'Yalova 2')]
    const m = { ...newMatch([1], [y1], noContent), counted, countedTouched: true }
    for (const value of [[y1, y2], [y2]]) {
      expect(changeYalova([m], m.key, value)[0]).toMatchObject({ counted, countedTouched: true })
    }
  })

  it.each([
    [false, false, false], [false, true, false], [true, false, false], [true, true, true],
  ])('birleşmede %s ve %s tiklerinin sonucu %s olur', (first, second, counted) => {
    const [y1, y2] = [course('Y1', 'Yalova 1'), course('Y2', 'Yalova 2')]
    const m1 = { ...newMatch([1], [y1], noContent), counted: first, countedTouched: first }
    const m2 = { ...newMatch([2], [y2], noContent), counted: second, countedTouched: true }
    const next = changeYalova([m1, m2], m1.key, [y1, y2])
    expect(next).toHaveLength(1)
    expect(next[0]).toMatchObject({ counted, countedTouched: true })
  })
})

describe('detachSource / withoutSource', () => {
  it('ayrılan ders satırdan çıkar; son ders ayrılırsa eşleştirme kalkar', () => {
    const [a, b] = [source('A'), source('B')]
    const m = newMatch([a.key, b.key], [course('Y1', 'Yalova 1')], noContent)
    const once = detachSource([m], m.key, b.key)
    expect(once[0].incoming.map((c) => c.sourceKey)).toEqual([a.key])
    expect(detachSource(once, m.key, a.key)).toEqual([])
  })

  it('silinen ders bütün satırlardan çıkar; dersi kalmayan satır kalkar', () => {
    const [a, b] = [source('A'), source('B')]
    const m1 = newMatch([a.key, b.key], [course('Y1', 'Yalova 1')], noContent)
    const m2 = newMatch([b.key], [course('Y2', 'Yalova 2')], noContent)
    const next = withoutSource([m1, m2], b.key)
    expect(next).toHaveLength(1)
    expect(next[0].incoming.map((c) => c.sourceKey)).toEqual([a.key])
  })
})

describe('distinctCourses', () => {
  it('iki grupta duran aynı dersi listede bir kez bırakır', () => {
    const a: YalovaCourse & { group: string } = { code: 'BSM492', name: 'Bitirme Tezi', credit: 4, ects: 8, language: 'TR', content: null, group: 'A' }
    const b = { ...a, group: 'B' }
    const c = { ...a, code: 'STJ-401', name: 'Staj 4' }
    expect(distinctCourses([a, b, c])).toEqual([a, c])
  })
})

describe('searchCourses (3.2, AC-05)', () => {
  const course = (code: string | null, name: string): YalovaCourse =>
    ({ code, name, credit: 3, ects: 5, language: 'TR', content: null })
  const plan = [
    course('BSM151', 'Algorithms and Programming 1'),
    course('BSM301', 'Veri Tabanı Yönetim Sistemleri'),
    course('BSM302', 'Yazılım Mühendisliği'),
    course('TDB101', 'Türk Dili 1'),
    course('STJ-401', 'Staj 4'),
    course(null, 'Robotiğe Giriş'),
  ]
  const codes = (text: string) => searchCourses(plan, text).map((c) => c.code ?? c.name)

  it('kutu boşken tam plan aynı sırayla döner', () => {
    expect(searchCourses(plan, '')).toEqual(plan)
    expect(searchCourses(plan, '   ')).toEqual(plan)
  })

  it('kodda boşluk ve tire sayılmaz', () => {
    expect(codes('bsm 151')).toEqual(['BSM151'])
    expect(codes('stj4')).toEqual(['STJ-401'])
  })

  it('adla aranır; büyük-küçük ve Türkçe harf farkı sayılmaz; kodsuz ders de bulunur', () => {
    expect(codes('turk dili')).toEqual(['TDB101'])
    expect(codes('YAZILIM')).toEqual(['BSM302'])
    expect(codes('robotige')).toEqual(['Robotiğe Giriş'])
  })

  it('kod ve ad eşleşmeleri verilen sırayı değiştirmez', () => {
    const mixed = [course('BSM110', 'Veri Bilimi'), course('VER201', 'Programlama')]
    expect(searchCourses(mixed, 'ver').map((c) => c.code)).toEqual(['BSM110', 'VER201'])
  })
})

describe('notInPlan', () => {
  it('sınıf değişince planda olmayan Yalova dersleri bulunur; plan yüklenmemişse uyarı yok', () => {
    const m = newMatch([1], [course('Y1', 'Yalova 1'), course('Y2', 'Yalova 2')], noContent)
    expect(notInPlan(m, [course('Y1', 'Yalova 1')]).map((c) => c.code)).toEqual(['Y2'])
    expect(notInPlan(m, [])).toEqual([])
  })
})

describe('orderBySemester', () => {
  const plan = [1, 2, 3, 4, 5, 6, 7, 8, null, 3, null].map((semester, index) => ({ semester, index }))

  it('3. yarıyıldan sona ilerler, 1 ve 2ye döner; yarıyılsızlar en sonda kalır', () => {
    const snapshot = structuredClone(plan)
    const ordered = orderBySemester(plan, '3')
    expect(ordered.map((c) => c.semester)).toEqual([3, 3, 4, 5, 6, 7, 8, 1, 2, null, null])
    expect(plan).toEqual(snapshot)
    expect(ordered).not.toBe(plan)
  })

  it.each(['', '   ', 'Güz', '3a', 'NaN', 'Infinity'])('%j yarıyılda düz plan sırası korunur', (semester) => {
    expect(orderBySemester(plan, semester)).toEqual(plan)
  })

  it('aynı yarıyıldaki ve yarıyılsız derslerde plan sırasını korur', () => {
    const ordered = orderBySemester(plan, '3')
    expect(ordered.filter((c) => c.semester === 3).map((c) => c.index)).toEqual([2, 9])
    expect(ordered.filter((c) => c.semester === null).map((c) => c.index)).toEqual([8, 10])
  })
})

describe('searchCourses Türkçe arama', () => {
  const plan = [
    course('ATA101', 'Atatürk İlkeleri I'), course('BSM201', 'İşletim Sistemleri'),
    course('İŞL101', 'Yönetim'), course('BSM202', 'Veri Yapıları'), course('YAZ101', 'Yazılım'),
  ]
  it.each([
    ['ata', ['ATA101']], ['ATA', ['ATA101']],
    ['işl', ['BSM201', 'İŞL101']], ['İŞL', ['BSM201', 'İŞL101']],
    ['bsm2', ['BSM201', 'BSM202']], ['YAZILIM', ['YAZ101']], ['yazılım', ['YAZ101']],
  ])('%s kod ve adda aranır, liste sırası korunur', (typed, expected) => {
    expect(searchCourses(plan, typed).map((c) => c.code)).toEqual(expected)
  })
})

describe('resultsByKey (B-02)', () => {
  it('sonuç satıra anahtarıyla bağlanır; araya eklenen satır eski sonucu almaz', () => {
    // Hesap 1, 2, 3 anahtarlı satırlar için yapıldı; sonra 9 araya eklendi ve 2 silindi.
    const matches = [{ key: 1 }, { key: 9 }, { key: 3 }]
    expect(resultsByKey(matches, [1, 2, 3], ['AA', 'BB', 'CC'])).toEqual(['AA', undefined, 'CC'])
  })

  it('hesap yokken bütün satırlar boş', () => {
    expect(resultsByKey([{ key: 1 }], [], [])).toEqual([undefined])
  })
})
