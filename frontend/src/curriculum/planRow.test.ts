// planRow.ts: adı ile dili uyuşmayan plan dersleri (kural 1 dile baktığı için plan yüklenince uyarılır).
import { describe, expect, it } from 'vitest'
import { languageMismatches, type EditRow } from './planRow'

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
