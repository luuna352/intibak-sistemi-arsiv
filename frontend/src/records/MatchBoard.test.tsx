// MatchBoard (Word düzenindeki eşleştirme ekranı, 3.1) testleri: otomatik eşleştirme, Yalova dersini açılır listeden
// seçme, aynı dersin ikinci kez seçilince birleşmesi, kural 5b işareti, BL notu ve kredi kutusunun anında uyarısı.
// State gerçek olsun diye bileşen küçük bir sarmalayıcıyla çizilir.
import { useEffect, useState } from 'react'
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

function Board({ initial, courses, results = [] }: { initial: EditSource[]; courses: PlanCourse[]; results?: MatchView[] }) {
  const [sources, setSources] = useState(initial)
  const [matches, setMatches] = useState<EditMatch[]>([])
  useEffect(() => {
    lastMatches = matches
  }, [matches])
  return (
    <MatchBoard sources={sources} onSourcesChange={setSources} matches={matches} onMatchesChange={setMatches}
      results={results} planCourses={courses} sections={[]} disabled={false} />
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
    expect(screen.getByText('2 öğrenci dersi · 2 eşleşmemiş')).toBeInTheDocument()
  })

  it('"Otomatik eşleştir" adı aynı dersi eşleştirir, sayaç sıfıra iner', async () => {
    render(<Board initial={[source('Fizik I'), source('Algoritmalar')]}
      courses={[plan('FIZ101', 'Fizik I'), plan('BSM101', 'Programlamaya Giriş', 'Döngüler')]} />)
    await userEvent.click(screen.getByRole('button', { name: 'Otomatik eşleştir (1)' }))
    expect(lastMatches).toHaveLength(1)
    expect(lastMatches[0].yalova[0].code).toBe('FIZ101')
    expect(screen.getByRole('button', { name: 'Otomatik eşleştir (0)' })).toBeDisabled()
    expect(screen.getByText('FIZ101 Fizik I')).toBeInTheDocument()
  })

  it('komisyonun kaldırdığı eşleştirme "Otomatik eşleştir"e basılmadan geri gelmez (FE-C-12)', async () => {
    render(<Board initial={[source('Fizik I'), source('Kimya')]} courses={[plan('FIZ101', 'Fizik I')]} />)
    await userEvent.click(screen.getByRole('button', { name: 'Otomatik eşleştir (1)' }))
    expect(lastMatches).toHaveLength(1)
    // Yalova dersini kutudan sil (kutuyu açıp geri silme tuşu).
    await userEvent.click(screen.getAllByRole('button', { name: 'Yalova dersi seç' })[0])
    await userEvent.type(screen.getByPlaceholderText('Kod ya da ad yazın'), '{Backspace}')
    expect(lastMatches).toHaveLength(0)
    // Başka bir alan değişse de eşleştirme kendiliğinden geri gelmez; sadece düğme yeniden etkin olur.
    await userEvent.type(screen.getAllByRole('textbox', { name: 'Not' })[1], '85')
    expect(lastMatches).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'Otomatik eşleştir (1)' })).toBeEnabled()
  })

  it('eksik bilgi kırmızı "sayılamaz", kural uyarısı sarı "öneri" olarak ayrı görünür (FE-C-15)', async () => {
    const base: MatchView = { counted: true, incoming: [], yalova: [], grade: null, yalovaCredit: 3, problems: [],
      warnings: [], suggestCounted: true, basis: 'SAME_NAME', basisLabel: null, contentPercent: null, creditWarning: null }
    const missing = { ...base, problems: ['Fizik I: not girilmedi.'], suggestCounted: false }
    const { rerender } = render(<Board initial={[source('Fizik I')]} courses={[plan('FIZ101', 'Fizik I')]}
      results={[missing]} />)
    await userEvent.click(screen.getByRole('button', { name: 'Otomatik eşleştir (1)' }))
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

  it('eşleşen satırda Sayılır tiki işaretli gelir; komisyon tıklayınca karar onun olur (3.3, FE-C-14)', async () => {
    render(<Board initial={[source('Algoritmalar')]} courses={[plan('BSM101', 'Programlamaya Giriş')]} />)
    expect(screen.queryByRole('checkbox', { name: 'Sayılır' })).not.toBeInTheDocument()
    await pick(0, 'BSM', /BSM101/)
    const tick = screen.getByRole('checkbox', { name: 'Sayılır' })
    expect(tick).toBeChecked()
    expect(lastMatches[0].countedTouched).toBe(false)
    await userEvent.click(tick)
    expect(tick).not.toBeChecked()
    expect(lastMatches[0]).toMatchObject({ counted: false, countedTouched: true })
  })

  it('kredi uyumsuz satır kırmızı olur ve uyarı yazar; tik yine işaretli kalır (3.5, DT-E7)', async () => {
    const warning = 'Kredi uyumsuz: gelen derslerin toplam kredisi (1), Yalova derslerinin toplam kredisinin (4) yarısından az.'
    const result: MatchView = { counted: true, incoming: [], yalova: [], grade: 'BA', yalovaCredit: 4, problems: [],
      warnings: [], suggestCounted: true, basis: 'SAME_NAME', basisLabel: null, contentPercent: null, creditWarning: warning }
    const { container } = render(<Board initial={[source('Algoritmalar')]} courses={[plan('BSM101', 'Algoritmalar')]}
      results={[result]} />)
    expect(container.querySelector('[data-credit-warning]')).toBeNull()
    await pick(0, 'BSM', /BSM101/)
    expect(screen.getByText(/Kredi uyumsuz: .* Kayıt engellenmez; karar komisyonundur\./)).toBeInTheDocument()
    expect(container.querySelector('[data-credit-warning]')).not.toBeNull()
    expect(screen.getByRole('checkbox', { name: 'Sayılır' })).toBeChecked()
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

  it('kutu boşken liste açılmaz; BSM3 yazınca sadece kodu BSM3 ile başlayan dersler çıkar (3.2, AC-05)', async () => {
    render(<Board initial={[source('Algoritmalar')]} courses={[plan('BSM151', 'Algoritmalar ve Programlama'),
      plan('BSM301', 'Veri Tabanı'), plan('BSM302', 'Yazılım Mühendisliği'), plan('FIZ101', 'Fizik I')]} />)
    await userEvent.click(screen.getByRole('button', { name: 'Yalova dersi seç' }))
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    await userEvent.type(screen.getByPlaceholderText('Kod ya da ad yazın'), 'BSM3')
    const options = within(await screen.findByRole('listbox')).getAllByRole('option')
    expect(options.map((o) => o.textContent?.slice(0, 6))).toEqual(['BSM301', 'BSM302'])
  })

  it('kod yazıp Enter ile ilk uyan ders seçilir', async () => {
    render(<Board initial={[source('Algoritmalar')]} courses={[plan('BSM151', 'Algoritmalar'), plan('BSM301', 'Veri Tabanı')]} />)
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

  it('ders silinince bulunduğu satırdan da çıkar', async () => {
    render(<Board initial={[source('Fizik I')]} courses={[plan('FIZ101', 'Fizik I')]} />)
    await userEvent.click(screen.getByRole('button', { name: 'Otomatik eşleştir (1)' }))
    expect(lastMatches).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: 'Dersi sil' }))
    expect(lastMatches).toHaveLength(0)
    expect(screen.queryByLabelText('Ders adı')).not.toBeInTheDocument()
  })
})
