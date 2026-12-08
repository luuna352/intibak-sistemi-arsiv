// planRow.ts: adı ile dili uyuşmayan plan dersleri (kural 1 dile baktığı için plan yüklenince uyarılır).
import { describe, expect, it } from 'vitest'
import { duplicateCodes, languageMismatches, type EditRow } from './planRow'

const row = (key: number, name: string, language: 'TR' | 'EN'): EditRow => ({
  key, semester: '1', groupName: '', code: `D${key}`, name, zs: 'Z', language,
  theory: '', practice: '', credit: '', ects: '', content: '', electiveType: '',
})

describe('languageMismatches', () => {
  it('adı İngilizce dili TR olanı ve tersini bulur; uyanları ve belirsiz adları atlar', () => {
    const rows = [row(1, 'Physics 1', 'TR'), row(2, 'Fizik 1', 'EN'), row(3, 'Physics 1', 'EN'),
      row(4, 'Yapay Zeka', 'TR'), row(5, 'Staj 1', 'EN')]
    expect(languageMismatches(rows).map((m) => [m.row.key, m.looksLike])).toEqual([[1, 'EN'], [2, 'TR']])
  })
})

describe('duplicateCodes (S9)', () => {
  const course = (key: number, semester: string, groupName: string, code: string): EditRow => ({
    ...row(key, `Ders ${key}`, 'TR'), semester, groupName, code,
  })

  it('aynı yarıyıl ve grupta tekrar eden kodu bulur (boşluk ve küçük harf farkı sayılmaz)', () => {
    const found = duplicateCodes([course(1, '1', '', 'BSM101'), course(2, '1', '', 'bsm 101'), course(3, '2', '', 'BSM101')])
    expect(found.map((d) => [d.code, d.semester, d.rows.map((r) => r.key)])).toEqual([['BSM101', '1', [1, 2]]])
  })

  it('farklı grup, farklı yarıyıl, XX yer tutucuları ve boş kodlar tekrar sayılmaz', () => {
    expect(duplicateCodes([
      course(1, '8', "İME'ye gidenler", 'BSM492'), course(2, '8', "İME'ye gitmeyenler", 'BSM492'),
      course(3, '6', '', 'BSM3XX'), course(4, '6', '', 'bsm3xx'), course(5, '7', '', 'ÜSDXXX'), course(6, '7', '', 'ÜSDXXX'),
      course(7, '1', '', ''), course(8, '1', '', '  '), course(9, '1', '', 'FIZ101'), course(10, '2', '', 'FIZ101'),
    ])).toEqual([])
  })

  it('aynı seçmeli havuzunda (yarıyılı boş, aynı grup) tekrar eden kodu bulur', () => {
    const found = duplicateCodes([course(1, '', 'Teknik Seçmeli', 'BSM449'), course(2, '', 'teknik  seçmeli', 'BSM449')])
    expect(found).toHaveLength(1)
    expect(found[0].semester).toBe('')
  })
})
