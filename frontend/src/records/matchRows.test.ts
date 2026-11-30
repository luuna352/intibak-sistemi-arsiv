// Word düzenindeki eşleştirme ekranının kuralları (3.1): blokların sırası, çoğa-bir birleşme, ayırma ve silme.
import { describe, expect, it } from 'vitest'
import {
  buildBlocks,
  changeYalova,
  detachSource,
  distinctCourses,
  notInPlan,
  pickForSource,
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
    expect(blocks.map((x) => x.key)).toEqual([`m${m.key}`, `s${b.key}`])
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

describe('notInPlan', () => {
  it('sınıf değişince planda olmayan Yalova dersleri bulunur; plan yüklenmemişse uyarı yok', () => {
    const m = newMatch([1], [course('Y1', 'Yalova 1'), course('Y2', 'Yalova 2')], noContent)
    expect(notInPlan(m, [course('Y1', 'Yalova 1')]).map((c) => c.code)).toEqual(['Y2'])
    expect(notInPlan(m, [])).toEqual([])
  })
})
