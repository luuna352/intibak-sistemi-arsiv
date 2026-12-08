// ContentComparison bileşen testleri: yan yana konu karşılaştırması, boş Yalova içeriği uyarısı,
// belgeden bölüm seçme / "Belgede bul" ve salt okunur mod.
import { useState } from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ContentComparison from './ContentComparison'
import { courseKey, type DocumentSection, type EditMatch, type MatchView } from './records'
import { emptySource, type EditSource } from './sourceCourses'

const SOURCE: EditSource = { ...emptySource(), key: 1, name: 'Veri Yapıları' }
const YALOVA_COURSE = {
  code: 'BSM201',
  name: 'Veri Yapıları',
  credit: 4,
  ects: 6,
  language: 'TR' as const,
}

const CONTENT_RESULT: MatchView = {
  counted: false,
  incoming: [],
  yalova: [],
  grade: 'AA',
  yalovaCredit: 4,
  problems: [],
  warnings: [],
  suggestCounted: true,
  basis: 'CONTENT',
  basisLabel: 'İçerik karşılaştırması',
  contentPercent: 50,
  creditWarning: null,
}

const SECTIONS: DocumentSection[] = [
  { code: 'CS201', heading: 'CS201 Veri Yapıları', content: 'Diziler\nBağlı Listeler\nAğaçlar' },
  { code: 'CS101', heading: 'CS101 Programlama', content: 'Değişkenler\nDöngüler' },
]

function makeMatch(over: Partial<EditMatch> = {}): EditMatch {
  return {
    key: 10,
    counted: false,
    countedTouched: false,
    incoming: [{ key: 100, sourceKey: 1, content: 'Diziler\nAğaçlar' }],
    yalova: [YALOVA_COURSE],
    yalovaTopics: {
      [courseKey(YALOVA_COURSE)]: { text: 'Diziler\nAğaçlar', covered: ['Diziler'] },
    },
    ...over,
  }
}

describe('ContentComparison', () => {
  it('CONTENT kuralında yan yana karşı ders içeriği ve Yalova konularını açık çizer; konu tiki güncellenir', async () => {
    function Stateful() {
      const [match, setMatch] = useState<EditMatch>(makeMatch())
      return (
        <ContentComparison
          match={match}
          result={CONTENT_RESULT}
          sections={[]}
          sources={[SOURCE]}
          onChange={(patch) => setMatch((m) => ({ ...m, ...patch }))}
          disabled={false}
        />
      )
    }

    render(<Stateful />)

    expect(screen.getByText(/Karşılanan Yalova konusu: 1 \/ 2 \(%50\)/)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Karşı ders: Veri Yapıları · içerik' })).toHaveValue('Diziler\nAğaçlar')
    expect(screen.getByRole('textbox', { name: 'Yalova: BSM201 Veri Yapıları · konular' })).toHaveValue('Diziler\nAğaçlar')

    const diziler = screen.getByRole('checkbox', { name: 'Diziler' })
    const agaclar = screen.getByRole('checkbox', { name: 'Ağaçlar' })
    expect(diziler).toBeChecked()
    expect(agaclar).not.toBeChecked()

    await userEvent.click(agaclar)
    expect(agaclar).toBeChecked()
    expect(screen.getByText(/Karşılanan Yalova konusu: 2 \/ 2/)).toBeInTheDocument()
  })

  it('Yalova konuları ve karşı ders içeriği boşken özet uyarısı gösterir; Yalova dersi seçilmediyse yönlendirir', () => {
    const emptyYalovaMatch = makeMatch({
      incoming: [{ key: 100, sourceKey: 1, content: '' }],
      yalova: [],
      yalovaTopics: {},
    })

    render(
      <ContentComparison
        match={emptyYalovaMatch}
        result={{ ...CONTENT_RESULT, contentPercent: null }}
        sections={[]}
        sources={[SOURCE]}
        onChange={vi.fn()}
        disabled={false}
      />,
    )

    expect(screen.getByText(/Yalova dersinin konuları girilmemiş/)).toBeInTheDocument()
    expect(screen.getByText(/karşı dersin içeriği girilmemiş/)).toBeInTheDocument()
    expect(screen.getByText('Önce Yalova dersini seçin.')).toBeInTheDocument()
  })

  it('Belgede bul ve Belgeden bölüm seç ile karşı ders içeriğini doldurur; bulunamazsa uyarı gösterir', async () => {
    const onChange = vi.fn()
    const unknownSource: EditSource = { ...emptySource(), key: 2, name: 'Bilinmeyen Ders' }

    const { rerender } = render(
      <ContentComparison
        match={makeMatch({ incoming: [{ key: 100, sourceKey: 1, content: '' }] })}
        result={CONTENT_RESULT}
        sections={SECTIONS}
        sources={[SOURCE, unknownSource]}
        onChange={onChange}
        disabled={false}
      />,
    )

    // "Belgede bul" ders adına göre eşleşen bölümü kutuya yazar.
    await userEvent.click(screen.getByRole('button', { name: 'Belgede bul' }))
    expect(onChange).toHaveBeenCalledWith({
      incoming: [{ key: 100, sourceKey: 1, content: 'Diziler\nBağlı Listeler\nAğaçlar' }],
    })

    // Ders adı belgede yoksa uyarı çıkar; listeden bölüm seçilince içerik dolar ve uyarı kalkar.
    onChange.mockClear()
    rerender(
      <ContentComparison
        match={makeMatch({ incoming: [{ key: 100, sourceKey: 2, content: '' }] })}
        result={CONTENT_RESULT}
        sections={SECTIONS}
        sources={[SOURCE, unknownSource]}
        onChange={onChange}
        disabled={false}
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Belgede bul' }))
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByText('Belgede bu adla başlık bulunamadı; bölümü listeden seçin.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('combobox', { name: 'Belgeden bölüm seç' }))
    await userEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: /CS101 Programlama/ }))
    expect(onChange).toHaveBeenCalledWith({
      incoming: [{ key: 100, sourceKey: 2, content: 'Değişkenler\nDöngüler' }],
    })
    expect(screen.queryByText('Belgede bu adla başlık bulunamadı; bölümü listeden seçin.')).not.toBeInTheDocument()
  })

  it('disabled modda metin kutuları, konu tikleri ve belge düğmeleri kapalı olur', () => {
    render(
      <ContentComparison
        match={makeMatch()}
        result={CONTENT_RESULT}
        sections={SECTIONS}
        sources={[SOURCE]}
        onChange={vi.fn()}
        disabled
      />,
    )

    expect(screen.getByRole('textbox', { name: 'Karşı ders: Veri Yapıları · içerik' })).toBeDisabled()
    expect(screen.getByRole('textbox', { name: 'Yalova: BSM201 Veri Yapıları · konular' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Belgede bul' })).toBeDisabled()
    expect(screen.getByRole('checkbox', { name: 'Diziler' })).toBeDisabled()
  })
})
