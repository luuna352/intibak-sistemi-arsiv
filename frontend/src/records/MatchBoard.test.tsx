// MatchBoard (Word düzenindeki eşleştirme ekranı, 3.1) testleri: otomatik eşleştirme, Yalova dersini açılır listeden
// seçme, aynı dersin ikinci kez seçilince birleşmesi, kural 5b işareti, BL notu ve kredi kutusunun anında uyarısı.
// State gerçek olsun diye bileşen küçük bir sarmalayıcıyla çizilir.
import { StrictMode, useEffect, useState } from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import MatchBoard from './MatchBoard'
import type { EditMatch, MatchView } from './records'
import { emptySource, toEditSource, type EditSource, type PlanCourse } from './sourceCourses'

const plan = (code: string, name: string, content: string | null = null): PlanCourse => ({
  code, name, credit: 3, ects: 5, language: 'TR', content, semester: 1, groupName: null, compulsory: true,
})

// Son çizimdeki eşleştirmeler (test sonuca bakabilsin).
let lastMatches: EditMatch[] = []

function Board({ initial, courses, results = [], disabled = false }: {
  initial: EditSource[]; courses: PlanCourse[]; results?: MatchView[]; disabled?: boolean
}) {
  const [sources, setSources] = useState(initial)
  const [matches, setMatches] = useState<EditMatch[]>([])
  useEffect(() => {
    lastMatches = matches
  }, [matches])
  return (
    <MatchBoard sources={sources} onSourcesChange={setSources} matches={matches} onMatchesChange={setMatches}
      results={results} planCourses={courses} sections={[]} disabled={disabled} />
  )
}

const source = (name: string, grade = ''): EditSource => ({ ...emptySource(), name, grade })

// Satırdaki Yalova hücresine tıklayıp yazar ve listeden dersi seçer.
async function pick(cellIndex: number, typed: string, option: RegExp) {
  await userEvent.click(screen.getAllByRole('button', { name: 'Yalova dersi seç' })[cellIndex])
  await userEvent.type(screen.getByPlaceholderText('Kod ya da ad yazın'), typed)
  await userEvent.click(await screen.findByRole('option', { name: option }))
}

describe('MatchBoard', () => {
  it('sayılan krediyi başlık satırında gösterir; hesap yokken üç nokta', () => {
    const noop = () => undefined
    const props = { sources: [], onSourcesChange: noop, matches: [], onMatchesChange: noop, results: [],
      planCourses: [], sections: [], disabled: false }
    const { rerender } = render(<MatchBoard {...props} countedCredit={85} />)
    expect(screen.getByText('Sayılan kredi: 85')).toBeInTheDocument()
    rerender(<MatchBoard {...props} countedCredit={null} />)
    expect(screen.getByText('Sayılan kredi: …')).toBeInTheDocument()
  })

  it('StrictMode altında yalnızca kural 3/4 dersleri bir kez kendiliğinden dolar', () => {
    render(<StrictMode><Board initial={[source('Türkçe II'), source('Fizik 1'), source('Physics 1')]}
      courses={[plan('TD2', 'Türk Dili II'), plan('F1', 'Fizik I')]} /></StrictMode>)
    expect(lastMatches).toHaveLength(2)
    expect(lastMatches[0]).toMatchObject({ counted: false, countedTouched: false })
    expect(lastMatches[1]).toMatchObject({ counted: false, countedTouched: false })
    expect(lastMatches.every((m) => m.guessed === undefined)).toBe(true)
    for (const tick of screen.getAllByRole('checkbox', { name: 'Eşleşme' })) expect(tick).not.toBeChecked()
    expect(screen.getByText('3 öğrenci dersi · 1 eşleşmemiş')).toBeInTheDocument()
  })

  it('plan gelince ve ders adı yazılınca boş dersler dolar; yazılan kutu odağını kaybetmez', async () => {
    const courses = [plan('DS1', 'Veri Yapıları'), plan('F1', 'Fizik I')]
    const { rerender } = render(<Board initial={[source('Veri Yapıları')]} courses={[]} />)
    expect(lastMatches).toHaveLength(0)
    rerender(<Board initial={[]} courses={courses} />)
    expect(lastMatches).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: '+ Ders ekle' }))
    const name = screen.getAllByLabelText('Ders adı')[1]
    await userEvent.type(name, 'Fizik I')
    expect(name).toHaveValue('Fizik I')
    expect(name).toHaveFocus()
    expect(lastMatches).toHaveLength(2)
    expect(lastMatches[1].yalova[0].code).toBe('F1')
  })

  it('kilitliyken plan ve ad değişse bile satır eklenmez', () => {
    const { rerender } = render(<Board initial={[source('Fizik I')]} courses={[]} disabled />)
    rerender(<Board initial={[]} courses={[plan('F1', 'Fizik I')]} disabled />)
    expect(lastMatches).toEqual([])
    expect(screen.getByLabelText('Ders adı')).toBeDisabled()
  })

  it('isme göre tahmin kutuya tiksiz ve kesik çerçeveli yazılır; hoca tikleyince tahmin olmaktan çıkar', async () => {
    const result: MatchView = { counted: false, incoming: [], yalova: [], grade: 'AA', yalovaCredit: 3,
      problems: [], warnings: [], suggestCounted: false, basis: 'CONTENT', basisLabel: null,
      contentPercent: null, creditWarning: null }
    render(<Board initial={[{ ...source('Data Structures'), code: 'DS1' }, source('Veri Yapıları ve Algoritmalar')]}
      courses={[plan('DS1', 'Veri Yapıları')]} results={[result]} />)
    expect(lastMatches).toHaveLength(1)
    expect(lastMatches[0]).toMatchObject({ guessed: true, counted: false, countedTouched: false })
    const chip = screen.getByText('DS1 Veri Yapıları').closest('.MuiChip-root')!
    expect(chip).toHaveClass('MuiChip-outlined', 'MuiChip-colorError')
    expect(chip).toHaveStyle({ borderStyle: 'dashed' })
    expect(within(chip as HTMLElement).getByLabelText('İçeriği yok, isim benzerliği yok')).toBeInTheDocument()
    await userEvent.hover(chip)
    expect(await screen.findByRole('tooltip', { name: 'İsme göre öneri — kontrol edip Eşleşme tikini koyun' }))
      .toBeInTheDocument()
    await userEvent.unhover(chip)
    const tick = screen.getByRole('checkbox', { name: 'Eşleşme' })
    expect(tick).not.toBeChecked()
    await userEvent.click(tick)
    expect(lastMatches[0]).toMatchObject({ guessed: false, counted: true, countedTouched: true })
    expect(screen.getByText('DS1 Veri Yapıları').closest('.MuiChip-root')).not.toHaveStyle({ borderStyle: 'dashed' })
  })

  it('içerik karşılaştırması adı farklı satırda da kapalı başlar; simgeyle açılır', async () => {
    const result: MatchView = { counted: false, incoming: [], yalova: [], grade: 'AA', yalovaCredit: 3,
      problems: [], warnings: [], suggestCounted: false, basis: 'CONTENT', basisLabel: null,
      contentPercent: null, creditWarning: null }
    render(<Board initial={[{ ...source('Data Structures'), code: 'DS1' }]}
      courses={[plan('DS1', 'Veri Yapıları')]} results={[result]} />)
    const toggle = screen.getByRole('button', { name: 'İçerik karşılaştırması' })
    expect(toggle).toHaveClass('MuiIconButton-colorWarning')
    expect(screen.queryByText(/Karşılanan konu/)).not.toBeInTheDocument()
    await userEvent.click(toggle)
    expect(toggle).toHaveClass('MuiIconButton-colorPrimary')
  })

  it('ilk elle seçim tahminin yerine geçer, tik koymaz; sonraki ad değişimi elle seçimi korur', async () => {
    render(<Board initial={[source('Data Structures')]}
      courses={[plan('DS1', 'Veri Yapıları'), plan('DS2', 'Veri Yapıları')]} />)
    expect(lastMatches[0].yalova[0].code).toBe('DS1')
    await pick(0, 'DS2', /DS2 Veri Yapıları/)
    expect(lastMatches[0].yalova.map((c) => c.code)).toEqual(['DS2'])
    expect(lastMatches[0]).toMatchObject({ guessed: false, counted: false, countedTouched: false })
    await userEvent.type(screen.getByLabelText('Ders adı'), ' II')
    expect(lastMatches[0].yalova.map((c) => c.code)).toEqual(['DS2'])
  })

  it('ad değişince eski tahmin silinir ve yeni ada göre tiksiz önerilir', async () => {
    render(<Board initial={[source('Data Structures')]}
      courses={[plan('DS1', 'Veri Yapıları'), plan('F2', 'Fizik II')]} />)
    expect(lastMatches[0].yalova[0].code).toBe('DS1')
    const user = userEvent.setup()
    await user.clear(screen.getByLabelText('Ders adı'))
    expect(lastMatches).toEqual([])
    await user.paste('Physics II')
    expect(lastMatches[0].yalova.map((c) => c.code)).toEqual(['F2'])
    expect(lastMatches[0]).toMatchObject({ guessed: true, counted: false })
  })

  it.each(['Kod', 'Kredi', 'AKTS'])('%s değişince eski tahmin yeni bilgiyle yeniden hesaplanır', async (field) => {
    render(<Board initial={[source('Data Structures')]} courses={[plan('DS1', 'Veri Yapıları')]} />)
    const oldKey = lastMatches[0].key
    await userEvent.type(screen.getByRole('textbox', { name: field }), '3')
    expect(lastMatches[0].key).not.toBe(oldKey)
    expect(lastMatches[0]).toMatchObject({ guessed: true, counted: false })
  })

  it('dil TR yapılınca İngilizce tahmin kaldırılır ve yeniden önerilmez', async () => {
    render(<Board initial={[{ ...source('Fizik II'), language: 'EN' }]}
      courses={[{ ...plan('F2', 'Physics II'), language: 'EN' }]} />)
    expect(lastMatches[0]).toMatchObject({ guessed: true, counted: false })
    await userEvent.click(screen.getByRole('combobox'))
    await userEvent.click(screen.getByRole('option', { name: 'TR' }))
    expect(lastMatches).toEqual([])
  })

  it('Önerilen en iyi üç adayı numaralar; tam plan yarıyıl sırasındadır, arama önerileri gizler', async () => {
    const courses = [
      { ...plan('DS1', 'Veri Yapıları'), semester: 1 },
      { ...plan('DS2', 'Veri Yapıları'), semester: 2 },
      { ...plan('DS3', 'Veri Yapıları'), semester: 3 },
      { ...plan('DS4', 'Veri Yapıları'), semester: 4 },
      { ...plan('DS9', 'Veri Yapıları'), semester: null },
    ]
    render(<Board initial={[{ ...source('Data Structures'), semester: '3' }]} courses={courses} />)
    await userEvent.click(screen.getByRole('button', { name: 'Yalova dersi seç' }))
    const list = within(screen.getByRole('listbox'))
    expect(list.getAllByText(/^(Önerilen|\d+\. yarıyıl|Diğer)$/).map((o) => o.textContent))
      .toEqual(['Önerilen', '3. yarıyıl', '4. yarıyıl', '1. yarıyıl', '2. yarıyıl', 'Diğer'])
    const options = list.getAllByRole('option')
    expect(options).toHaveLength(8)
    expect(options.slice(0, 3).map((o) => o.textContent?.slice(0, 6))).toEqual(['1. DS1', '2. DS2', '3. DS3'])
    expect(options.slice(3).map((o) => o.textContent?.slice(0, 3))).toEqual(['DS3', 'DS4', 'DS1', 'DS2', 'DS9'])
    await userEvent.type(screen.getByPlaceholderText('Kod ya da ad yazın'), 'ds')
    expect(list.queryByText('Önerilen')).not.toBeInTheDocument()
    expect(list.getAllByRole('option').map((o) => o.textContent?.slice(0, 3)))
      .toEqual(['DS3', 'DS4', 'DS1', 'DS2', 'DS9'])
  })

  it('Türkçe derse İngilizce aday kutuya yazılmaz ve Önerilende çıkmaz; tam planda seçilebilir', async () => {
    render(<Board initial={[source('Fizik II')]}
      courses={[{ ...plan('F2', 'Physics II'), language: 'EN' }, plan('F1', 'Fizik I')]} />)
    expect(lastMatches).toEqual([])
    await userEvent.click(screen.getByRole('button', { name: 'Yalova dersi seç' }))
    const options = within(screen.getByRole('listbox')).getAllByRole('option')
    expect(options).toHaveLength(3)
    expect(options[0]).toHaveTextContent('1. F1 Fizik I')
    expect(options.filter((o) => o.textContent?.includes('F2 Physics II'))).toHaveLength(1)
    await userEvent.click(options[1])
    expect(lastMatches[0].yalova[0].code).toBe('F2')
    expect(lastMatches[0].counted).toBe(false)
  })

  it('liste ilk dersin yarıyılından başlar; arama sıralamayı korur ve İngilizce ders gizlenmez', async () => {
    const courses = [
      { ...plan('BSM101', 'Birinci'), semester: 1 },
      { ...plan('BSM201', 'İkinci'), semester: 2 },
      { ...plan('BSM301', 'Üçüncü'), semester: 3 },
      { ...plan('BSM302', 'Operating Systems'), semester: 3, language: 'EN' as const },
      { ...plan('BSM401', 'Dördüncü'), semester: 4 },
      { ...plan('BSM900', 'Seçmeli'), semester: null },
    ]
    render(<Board initial={[{ ...source('Algoritmalar'), semester: '3' }]} courses={courses} />)
    await userEvent.click(screen.getByRole('button', { name: 'Yalova dersi seç' }))
    const list = within(screen.getByRole('listbox'))
    expect(list.queryByText('Önerilen')).not.toBeInTheDocument()
    const expected = ['BSM301', 'BSM302', 'BSM401', 'BSM101', 'BSM201', 'BSM900']
    expect(list.getAllByRole('option').map((o) => o.textContent?.slice(0, 6))).toEqual(expected)
    expect(list.getAllByText(/^(\d+\. yarıyıl|Diğer)$/).map((o) => o.textContent))
      .toEqual(['3. yarıyıl', '4. yarıyıl', '1. yarıyıl', '2. yarıyıl', 'Diğer'])
    await userEvent.type(screen.getByPlaceholderText('Kod ya da ad yazın'), 'bsm')
    expect(list.getAllByRole('option').map((o) => o.textContent?.slice(0, 6))).toEqual(expected)
    await userEvent.click(list.getByRole('option', { name: /BSM302 Operating Systems/ }))
    expect(lastMatches[0].yalova[0].language).toBe('EN')
    expect(screen.getByRole('checkbox', { name: 'Eşleşme' })).not.toBeChecked()
  })

  it('çoğa-bir blokta transkriptteki ilk dersin yarıyılı kullanılır', async () => {
    const courses = [
      { ...plan('Y1', 'Birinci'), semester: 1 },
      { ...plan('Y3', 'Üçüncü'), semester: 3 },
      { ...plan('Y4', 'Dördüncü'), semester: 4 },
    ]
    render(<Board initial={[
      { ...source('Kaynak A'), semester: '3' }, { ...source('Kaynak B'), semester: '1' },
    ]} courses={courses} />)
    // Önce ikinci ders seçilse de birleşen blokta transkript sırası belirleyicidir.
    await pick(1, 'Y1', /Y1 Birinci/)
    await pick(0, 'Y1', /Y1 Birinci/)
    expect(lastMatches).toHaveLength(1)
    expect(lastMatches[0].incoming).toHaveLength(2)
    await userEvent.click(screen.getByRole('button', { name: 'Yalova dersi seç' }))
    expect(within(screen.getByRole('listbox')).getAllByRole('option').map((o) => o.textContent?.slice(0, 2)))
      .toEqual(['Y3', 'Y4', 'Y1'])
  })

  it('yeni derste ad dili otomatik seçer; belirsiz ad mevcut dili korur', async () => {
    render(<Board initial={[]} courses={[]} />)
    await userEvent.click(screen.getByRole('button', { name: '+ Ders ekle' }))
    const name = screen.getByRole('textbox', { name: 'Ders adı' })
    const language = screen.getByRole('combobox')
    expect(language).toHaveTextContent('TR')
    // Transkriptten ad yapıştırmayı da kapsar; uzun ad için her harfte ayrı çizim beklenmez.
    const user = userEvent.setup()
    await user.click(name)
    await user.paste('Object Oriented Programming')
    expect(language).toHaveTextContent('EN')
    await user.clear(name)
    await user.paste('XYZ 101')
    expect(language).toHaveTextContent('EN')
    await user.clear(name)
    await user.paste('Veri Yapıları')
    expect(language).toHaveTextContent('TR')
    expect(screen.queryByText(/Ders adı .* görünüyor; dil/)).not.toBeInTheDocument()
  })

  it('+ Ders ekle: odak yeni satırın kod kutusuna gelir', async () => {
    render(<Board initial={[source('Fizik 1')]} courses={[]} />)
    await userEvent.click(screen.getByRole('button', { name: '+ Ders ekle' }))
    const codes = screen.getAllByRole('textbox', { name: 'Kod' })
    expect(codes).toHaveLength(2)
    expect(document.activeElement).toBe(codes[1])
  })

  it('dil elle TR seçildikten sonra İngilizce ad değişse de TR kalır, ipucu gösterilir', async () => {
    render(<Board initial={[emptySource()]} courses={[]} />)
    const name = screen.getByRole('textbox', { name: 'Ders adı' })
    await userEvent.type(name, 'Physics 1')
    await userEvent.click(screen.getByRole('combobox'))
    await userEvent.click(screen.getByRole('option', { name: 'TR' }))
    await userEvent.clear(name)
    await userEvent.type(name, 'Calculus 2')
    expect(screen.getByRole('combobox')).toHaveTextContent('TR')
    expect(screen.getByText('Ders adı İngilizce görünüyor; dil EN olmalı mı?')).toBeInTheDocument()
    // Komisyon öneriye uyarsa veya ad belirsizleşirse artık farklı dil ipucu yoktur.
    await userEvent.click(screen.getByRole('combobox'))
    await userEvent.click(screen.getByRole('option', { name: 'EN' }))
    expect(screen.queryByText(/Ders adı .* görünüyor; dil/)).not.toBeInTheDocument()
    await userEvent.clear(name)
    await userEvent.type(name, 'XYZ 101')
    expect(screen.queryByText(/Ders adı .* görünüyor; dil/)).not.toBeInTheDocument()
  })

  it.each([
    ['TR', 'Fizik 1', 'Physics 1', 'İngilizce', 'EN'],
    ['EN', 'Physics 1', 'Fizik 1', 'Türkçe', 'TR'],
  ] as const)('kayıtlı %s dili ad değişince korunur, farklı dil için ipucu çıkar', async (language, name, newName, hint, suggested) => {
    const saved = toEditSource({ id: 1, code: null, name, semester: null, credit: 3, ects: 5, grade: 'AA', language })
    render(<Board initial={[saved]} courses={[]} />)
    expect(screen.queryByText(/Ders adı .* görünüyor; dil/)).not.toBeInTheDocument()
    await userEvent.clear(screen.getByRole('textbox', { name: 'Ders adı' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Ders adı' }), newName)
    expect(screen.getByRole('combobox')).toHaveTextContent(language)
    expect(screen.getByText(`Ders adı ${hint} görünüyor; dil ${suggested} olmalı mı?`)).toBeInTheDocument()
  })

  it('her öğrenci dersi bir satır; eşleşmeyenin sağ tarafı boş', () => {
    render(<Board initial={[source('Fizik I'), source('Algoritmalar')]} courses={[plan('FIZ101', 'Fizik I')]} />)
    expect(screen.getAllByLabelText('Ders adı')).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: 'Yalova dersi seç' })).toHaveLength(2)
    expect(screen.getByText('2 öğrenci dersi · 1 eşleşmemiş')).toBeInTheDocument()
  })

  it('adı aynı ders kendiliğinden eşleşir, eşleşmeyen ders sayısı azalır (FE-C-11)', () => {
    render(<Board initial={[source('Fizik I'), source('Algoritmalar')]}
      courses={[plan('FIZ101', 'Fizik I'), plan('BSM101', 'Programlamaya Giriş', 'Döngüler')]} />)
    expect(lastMatches).toHaveLength(1)
    expect(lastMatches[0].yalova[0].code).toBe('FIZ101')
    expect(screen.queryByRole('button', { name: /Otomatik eşleştir/ })).not.toBeInTheDocument()
    expect(lastMatches[0]).toMatchObject({ counted: false, countedTouched: false })
    expect(screen.getByText('FIZ101 Fizik I')).toBeInTheDocument()
  })

  it('komisyonun kaldırdığı eşleştirme ad ve not değişse de geri gelmez (FE-C-12)', async () => {
    render(<Board initial={[source('Fizik I'), source('Kimya')]} courses={[plan('FIZ101', 'Fizik I')]} />)
    expect(lastMatches).toHaveLength(1)
    // Yalova dersini kutudan sil (kutuyu açıp geri silme tuşu).
    await userEvent.click(screen.getAllByRole('button', { name: 'Yalova dersi seç' })[0])
    await userEvent.type(screen.getByPlaceholderText('Kod ya da ad yazın'), '{Backspace}')
    expect(lastMatches).toHaveLength(0)
    // Adı yeniden girilse bile elle boşaltma kararı korunur.
    await userEvent.type(screen.getAllByRole('textbox', { name: 'Not' })[1], '85')
    await userEvent.clear(screen.getAllByRole('textbox', { name: 'Ders adı' })[0])
    await userEvent.type(screen.getAllByRole('textbox', { name: 'Ders adı' })[0], 'Fizik I')
    expect(lastMatches).toHaveLength(0)
  })

  it('eksik bilgi kırmızı "sayılamaz", kural uyarısı sarı "öneri" olarak ayrı görünür (FE-C-15)', async () => {
    const base: MatchView = { counted: true, incoming: [], yalova: [], grade: null, yalovaCredit: 3, problems: [],
      warnings: [], suggestCounted: true, basis: 'SAME_NAME', basisLabel: null, contentPercent: null, creditWarning: null }
    const missing = { ...base, problems: ['Fizik I: not girilmedi.'], suggestCounted: false }
    const { rerender } = render(<Board initial={[source('Fizik I')]} courses={[plan('FIZ101', 'Fizik I')]}
      results={[missing]} />)
    await userEvent.click(screen.getByRole('checkbox', { name: 'Eşleşme' }))
    const problem = screen.getByText(/Bu satır bu haliyle sayılamaz \(eksik bilgi\): Fizik I: not girilmedi\./)
    expect(problem.closest('.MuiAlert-root')).toHaveClass('MuiAlert-colorError')

    const rule = { ...base, grade: 'FF' as const, warnings: ['Başarısız not (FF) ile ders muaf sayılmaz.'],
      suggestCounted: false }
    rerender(<Board initial={[source('Fizik I')]} courses={[plan('FIZ101', 'Fizik I')]} results={[rule]} />)
    expect(screen.queryByText(/eksik bilgi/)).not.toBeInTheDocument()
    const warning = await screen.findByText(/Kurala göre sayılmaz önerisi: Başarısız not \(FF\)/)
    expect(warning.closest('.MuiAlert-root')).not.toHaveClass('MuiAlert-colorError')
  })

  it('Yalova dersi kod yazılarak seçilir; konuları plandan gelir', async () => {
    render(<Board initial={[source('Algoritmalar')]} courses={[plan('BSM101', 'Programlamaya Giriş', 'Döngüler')]} />)
    await pick(0, 'BSM', /BSM101 Programlamaya Giriş/)
    expect(lastMatches).toHaveLength(1)
    expect(lastMatches[0].yalovaTopics['BSM101|Programlamaya Giriş'].text).toBe('Döngüler')
  })

  it('elle seçilen ders tiksiz gelir; Eşleşme tikini komisyon koyar (3.3, FE-C-14)', async () => {
    render(<Board initial={[source('Algoritmalar')]} courses={[plan('BSM101', 'Programlamaya Giriş')]} />)
    expect(screen.queryByRole('checkbox', { name: 'Eşleşme' })).not.toBeInTheDocument()
    await pick(0, 'BSM', /BSM101/)
    const tick = screen.getByRole('checkbox', { name: 'Eşleşme' })
    expect(tick).not.toBeChecked()
    expect(lastMatches[0].countedTouched).toBe(false)
    await userEvent.click(tick)
    expect(tick).toBeChecked()
    expect(lastMatches[0]).toMatchObject({ counted: true, countedTouched: true })
  })

  it('kredi uyumsuz satır kırmızı olur; komisyon yine de tik koyabilir (3.5, DT-E7)', async () => {
    const warning = 'Kredi uyumsuz: gelen derslerin toplam kredisi (1), Yalova derslerinin toplam kredisinin (4) yarısından az.'
    const result: MatchView = { counted: true, incoming: [], yalova: [], grade: 'BA', yalovaCredit: 4, problems: [],
      warnings: [], suggestCounted: true, basis: 'SAME_NAME', basisLabel: null, contentPercent: null, creditWarning: warning }
    const { container } = render(<Board initial={[source('Algoritmalar')]} courses={[plan('BSM101', 'Algoritmalar')]}
      results={[result]} />)
    expect(screen.getByText(/Kredi uyumsuz: .* Kayıt engellenmez; karar komisyonundur\./)).toBeInTheDocument()
    expect(container.querySelector('[data-credit-warning]')).not.toBeNull()
    expect(screen.getByRole('checkbox', { name: 'Eşleşme' })).not.toBeChecked()
    await userEvent.click(screen.getByRole('checkbox', { name: 'Eşleşme' }))
    expect(screen.getByRole('checkbox', { name: 'Eşleşme' })).toBeChecked()
  })

  it('aynı Yalova dersi ikinci derse seçilince iki ders tek satırda birleşir (çoğa-bir)', async () => {
    render(<Board initial={[source('Programlama I'), source('Programlama Lab.')]}
      courses={[plan('BSM101', 'Programlamaya Giriş', 'Döngüler')]} />)
    await pick(0, 'BSM', /BSM101/)
    // İlk ders eşleşti; ikinci dersin hücresi artık listedeki tek "seç" düğmesi değil, ikincisi.
    await pick(1, 'BSM', /satırında, seçilirse birleşir/)
    expect(lastMatches).toHaveLength(1)
    expect(lastMatches[0].incoming).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: 'Satırdan ayır' })).toHaveLength(2)
  })

  it('bloktan elle ayrılan ders, boşta başka aday bulunsa da kendiliğinden yeniden dolmaz', async () => {
    render(<Board initial={[source('Data Structures'), source('Veri Yapıları')]}
      courses={[plan('DS1', 'Veri Yapıları'), plan('DS2', 'Data Structures')]} />)
    // İki kesin satırı elle birleştirip ayırırız; serbest kalan DS1 yeniden önerilmemeli.
    await pick(1, 'DS2', /DS2 Data Structures/)
    expect(lastMatches).toHaveLength(1)
    await userEvent.click(screen.getAllByRole('button', { name: 'Yalova dersi seç' })[0])
    await userEvent.type(screen.getByPlaceholderText('Kod ya da ad yazın'), 'DS1')
    await userEvent.click(screen.getByRole('option', { name: /DS1 Veri Yapıları/ }))
    await userEvent.click(screen.getAllByRole('button', { name: 'Satırdan ayır' })[1])
    expect(lastMatches).toHaveLength(1)
    expect(lastMatches[0].incoming).toHaveLength(1)
    expect(screen.getByText('2 öğrenci dersi · 1 eşleşmemiş')).toBeInTheDocument()
  })

  it('kutu boşken tam plan açılır; BSM3 yazınca sadece kodu BSM3 ile başlayan dersler çıkar (3.2, AC-05)', async () => {
    render(<Board initial={[source('Algoritmalar')]} courses={[plan('BSM151', 'Algoritmalar ve Programlama'),
      plan('BSM301', 'Veri Tabanı'), plan('BSM302', 'Yazılım Mühendisliği'), plan('FIZ101', 'Fizik I')]} />)
    await userEvent.click(screen.getByRole('button', { name: 'Yalova dersi seç' }))
    // Liste barajını geçen aday en üstte, ardından tam plan görünür.
    const all = within(screen.getByRole('listbox')).getAllByRole('option')
    expect(all).toHaveLength(5)
    expect(all[0].textContent).toContain('1. BSM151')
    await userEvent.type(screen.getByPlaceholderText('Kod ya da ad yazın'), 'BSM3')
    const options = within(await screen.findByRole('listbox')).getAllByRole('option')
    expect(options.map((o) => o.textContent?.slice(0, 6))).toEqual(['BSM301', 'BSM302'])
  })

  it('kod yazıp Enter ile ilk uyan ders seçilir', async () => {
    render(<Board initial={[source('Kimya')]} courses={[plan('BSM151', 'Algoritmalar'), plan('BSM301', 'Veri Tabanı')]} />)
    await userEvent.click(screen.getByRole('button', { name: 'Yalova dersi seç' }))
    await userEvent.type(screen.getByPlaceholderText('Kod ya da ad yazın'), 'bsm 3{Enter}')
    expect(lastMatches).toHaveLength(1)
    expect(lastMatches[0].yalova[0].code).toBe('BSM301')
  })

  it('yazılana uyan ders yoksa söylenir', async () => {
    render(<Board initial={[source('Algoritmalar')]} courses={[plan('BSM151', 'Algoritmalar')]} />)
    await userEvent.click(screen.getByRole('button', { name: 'Yalova dersi seç' }))
    await userEvent.type(screen.getByPlaceholderText('Kod ya da ad yazın'), 'XYZ')
    expect(await screen.findByText('Planda bu yazıya uyan ders yok')).toBeInTheDocument()
  })

  it('içeriği olmayan ve öğrencide aynı adı olmayan Yalova dersi listede kırmızı ünlemle çıkar (kural 5b)', async () => {
    render(<Board initial={[source('Algoritmalar')]}
      courses={[plan('BSM470', 'Oyun Programlama'), plan('BSM101', 'Fizik I', 'Kuvvet')]} />)
    await userEvent.click(screen.getByRole('button', { name: 'Yalova dersi seç' }))
    await userEvent.type(screen.getByPlaceholderText('Kod ya da ad yazın'), 'BSM')
    const listbox = await screen.findByRole('listbox')
    expect(within(listbox).getAllByLabelText('İçeriği yok, isim benzerliği yok')).toHaveLength(1)
  })

  it('not BL ise gerçek harfin önceki transkriptten yazılması hatırlatılır', () => {
    render(<Board initial={[source('Fizik I', ' bl '), source('Kimya', 'BA')]} courses={[]} />)
    expect(screen.getAllByText(/BL notsuzdur/)).toHaveLength(1)
  })

  it('negatif ya da hatalı kredi / AKTS kutusu anında kırmızı olur (FE-C-05)', async () => {
    render(<Board initial={[source('Fizik I')]} courses={[]} />)
    const credit = screen.getByLabelText('Kredi')
    await userEvent.type(credit, '-3')
    expect(credit).toHaveAttribute('aria-invalid', 'true')
    expect(credit).toHaveAttribute('title', 'Negatif olamaz')
    await userEvent.clear(credit)
    await userEvent.type(credit, '3,5')
    expect(credit).toHaveAttribute('aria-invalid', 'false')
    const ects = screen.getByLabelText('AKTS')
    await userEvent.type(ects, '1.25')
    expect(ects).toHaveAttribute('aria-invalid', 'true')
  })

  it('biçimi yanlış not anında kırmızı olur ve nedeni yazar; düzelince kalkar', async () => {
    render(<Board initial={[source('Fizik I', '')]} courses={[]} />)
    const grade = screen.getByLabelText('Not')
    await userEvent.type(grade, '101')
    expect(grade).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText(/0-100 arası sayı olmalı/)).toBeInTheDocument()
    await userEvent.clear(grade)
    await userEvent.type(grade, 'BA')
    expect(grade).toHaveAttribute('aria-invalid', 'false')
    expect(screen.queryByText(/0-100 arası sayı olmalı/)).not.toBeInTheDocument()
  })

  it('ders silinince bulunduğu satırdan da çıkar', async () => {
    render(<Board initial={[source('Fizik I')]} courses={[plan('FIZ101', 'Fizik I')]} />)
    expect(lastMatches).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: 'Dersi sil' }))
    expect(lastMatches).toHaveLength(0)
    expect(screen.queryByLabelText('Ders adı')).not.toBeInTheDocument()
  })
})
