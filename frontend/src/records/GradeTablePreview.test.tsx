// GradeTablePreview bileşen testleri: boş seçim / yükleme durumu, PT1 (SCORE) ve PT2 (LETTER_NUMBER) satırlarının
// çizimi ve sunucu hatası.
import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import GradeTablePreview from './GradeTablePreview'

const PT1 = {
  id: 1,
  code: 'PT1',
  name: "100'lük sistem",
  system: 'SCORE' as const,
  description: null,
  rows: [
    { sourceLetter: null, sourceMin: 90, sourceMax: 100, targetLetter: 'AA', targetPoints: 4 },
    { sourceLetter: 'DEVAMSIZ', sourceMin: null, sourceMax: null, targetLetter: 'DZ', targetPoints: 0 },
  ],
}

const PT2 = {
  id: 2,
  code: 'PT2',
  name: "4'lük harf ve sayı",
  system: 'LETTER_NUMBER' as const,
  description: null,
  rows: [
    { sourceLetter: 'A-', sourceMin: 3.7, sourceMax: 3.7, targetLetter: 'AA', targetPoints: 4 },
    { sourceLetter: 'F0', sourceMin: null, sourceMax: null, targetLetter: 'DZ', targetPoints: 0 },
  ],
}

afterEach(() => vi.unstubAllGlobals())

describe('GradeTablePreview', () => {
  it('tablo seçilmediğinde hiçbir şey çizmez ve istek atmaz', () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)

    const { container } = render(<GradeTablePreview gradeTableId="" />)

    expect(container).toBeEmptyDOMElement()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('yüklenirken boş kalır; PT1 satırları gelince aralık, özel not ve Yalova puanlarını gösterir', async () => {
    let resolve!: (response: Response) => void
    const fetch = vi.fn().mockReturnValue(new Promise<Response>((r) => { resolve = r }))
    vi.stubGlobal('fetch', fetch)

    const { container } = render(<GradeTablePreview gradeTableId="1" />)
    expect(container).toBeEmptyDOMElement()
    expect(fetch).toHaveBeenCalledWith('/api/grade-tables/1', expect.anything())

    resolve(new Response(JSON.stringify(PT1)))

    expect(await screen.findByText("Kullanılan not dönüşüm tablosu: PT1 · 100'lük sistem")).toBeInTheDocument()
    expect(screen.getByText('90-100')).toBeInTheDocument()
    expect(screen.getByText('AA')).toBeInTheDocument()
    expect(screen.getByText('4.00')).toBeInTheDocument()
    expect(screen.getByText('DEVAMSIZ')).toBeInTheDocument()
    expect(screen.getByText('DZ')).toBeInTheDocument()
    expect(screen.getByText('0.00')).toBeInTheDocument()
  })

  it('LETTER_NUMBER tablosunda harf ve sayı sütunlarını (sayısız satırda — ile) gösterir', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(PT2))))

    render(<GradeTablePreview gradeTableId="2" />)

    expect(await screen.findByText("Kullanılan not dönüşüm tablosu: PT2 · 4'lük harf ve sayı")).toBeInTheDocument()
    expect(screen.getByText('A-')).toBeInTheDocument()
    expect(screen.getByText('3.70')).toBeInTheDocument()
    expect(screen.getByText('F0')).toBeInTheDocument()
    expect(screen.getByText('—')).toBeInTheDocument()
  })

  it('sunucu hata dönerse hata mesajını gösterir', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ detail: 'Not tablosu bulunamadı.' }), { status: 404 })),
    )

    render(<GradeTablePreview gradeTableId="99" />)

    await waitFor(() => expect(screen.getByText('Not tablosu bulunamadı.')).toBeInTheDocument())
  })
})
