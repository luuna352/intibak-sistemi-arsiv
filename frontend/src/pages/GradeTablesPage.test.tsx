// GradeTablesPage testleri: 100'lük aralıkta anında uyarı, kapsama uyarısı ve kaydedilmemiş değişiklik sorusu
// (FE-C-16, FE-C-17, AC-06, AC-07) ve Enter ile kaydetme.
import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithRouter } from '../test/renderWithRouter'
import { afterEach, describe, expect, it, vi } from 'vitest'
import GradeTablesPage from './GradeTablesPage'

const row = (min: number, max: number, targetLetter: string) => ({
  sourceLetter: null,
  sourceMin: min,
  sourceMax: max,
  targetLetter,
  targetPoints: 0,
})
const base = { description: null, createdByName: 'Sekreter', createdAt: '2026-11-01T00:00:00Z', updatedByName: null, updatedAt: null, version: 7 }
const tables = {
  1: { ...base, id: 1, code: 'PT1', name: "100'lük", system: 'SCORE', rows: [row(90, 100, 'AA'), row(0, 89, 'FF')] },
  2: { ...base, id: 2, code: 'PT2', name: 'Harf', system: 'LETTER', rows: [{ ...row(0, 0, 'AA'), sourceLetter: 'A1', sourceMin: null, sourceMax: null }] },
}

function renderPage() {
  const fetch = vi.fn().mockImplementation((path: string, init?: RequestInit) => {
    const body = (value: unknown) => Promise.resolve(new Response(JSON.stringify(value)))
    if (path === '/api/grade-tables') {
      return body(Object.values(tables).map((t) => ({ id: t.id, code: t.code, name: t.name, system: t.system, rowCount: t.rows.length, version: t.version })))
    }
    if (path === '/api/grade-tables/yalova-grades') return body([{ letter: 'AA', points: 4 }, { letter: 'FF', points: 0 }])
    if (init?.method === 'PUT') return body(tables[1])
    return body(tables[Number(path.split('/').pop()) as 1 | 2])
  })
  vi.stubGlobal('fetch', fetch)
  const { router } = renderWithRouter(<GradeTablesPage />, '/ayarlar/not-tablolari',
    [{ path: '/kayitlar', element: <p>Kayıt listesi</p> }])
  const puts = () => fetch.mock.calls.filter(([, init]) => (init as RequestInit | undefined)?.method === 'PUT')
  return { puts, router, fetch }
}

async function chooseTable(name: RegExp) {
  await userEvent.click(screen.getByRole('combobox', { name: 'Tablo' }))
  await userEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name }))
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('GradeTablesPage', () => {
  it('başka üyenin değişikliği yenilemeden gelir; kullanıcının yazdığı silinmez (4.2)', async () => {
    renderPage()
    await screen.findByDisplayValue('0-89')
    const original = tables[1].rows
    try {
      // Başka bir üye tabloyu değiştirdi; kullanıcı pencereye dönünce yeni hali görünür.
      tables[1].rows = [row(85, 100, 'AA'), row(0, 84, 'FF')]
      window.dispatchEvent(new Event('focus'))
      const box = await screen.findByDisplayValue('0-84')
      // Kullanıcı yazmaya başladı: bundan sonra gelen veri yazdığının üstüne yazılmaz.
      await userEvent.clear(box)
      await userEvent.type(box, '0-80')
      tables[1].rows = original
      window.dispatchEvent(new Event('focus'))
      await new Promise((resolve) => setTimeout(resolve, 50))
      expect(screen.getByDisplayValue('0-80')).toBeInTheDocument()
      expect(screen.queryByDisplayValue('0-89')).not.toBeInTheDocument()
    } finally {
      tables[1].rows = original
    }
  })

  it('aralığa harf ya da ondalık yazılınca anında uyarır ve kaydetmez', async () => {
    const { puts } = renderPage()
    const box = await screen.findByDisplayValue('0-89')
    await userEvent.clear(box)
    await userEvent.type(box, '0-8a')
    expect(screen.getByText('Aralık tam sayı olmalı (örn. 85-89)')).toBeInTheDocument()
    // Düğme açık kalır (0.5); basınca gönderilmez, üstte hangi satırın hatalı olduğu yazar.
    await userEvent.click(screen.getByRole('button', { name: 'Güncelle' }))
    expect(puts()).toHaveLength(0)
    expect(screen.getByText('Kaydedilmedi. Şunları düzeltin:')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^\d+\. satır: Aralık tam sayı olmalı/ })).toBeInTheDocument()

    await userEvent.clear(box)
    await userEvent.type(box, '0-88.5{Enter}')
    expect(screen.getByRole('button', { name: /^\d+\. satır: Aralık tam sayı olmalı/ })).toBeInTheDocument()
    expect(puts()).toHaveLength(0)
  })

  it('boşta kalan puanı tablonun altında yazar (AC-06)', async () => {
    renderPage()
    const box = await screen.findByDisplayValue('0-89')
    await userEvent.clear(box)
    await userEvent.type(box, '0-88')
    expect(screen.getByText(/89 puan hiçbir nota karşılık gelmiyor/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Güncelle' }))
    // Tablonun altında ve üstteki özette.
    expect(screen.getAllByText(/89 puan hiçbir nota karşılık gelmiyor/)).toHaveLength(2)

    // Düzeltince ikisi de kaybolur.
    await userEvent.type(box, '{Backspace}9')
    expect(screen.queryByText(/hiçbir nota karşılık gelmiyor/)).not.toBeInTheDocument()
    expect(screen.queryByText('Kaydedilmedi. Şunları düzeltin:')).not.toBeInTheDocument()
  })

  it('kaydedilmemiş değişiklik varken başka tabloya geçmeden sorar (AC-07)', async () => {
    renderPage()
    const box = await screen.findByDisplayValue('0-89')
    await userEvent.clear(box)
    await userEvent.type(box, '0-88')

    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    await chooseTable(/PT2/)
    expect(confirm).toHaveBeenCalledWith('Değişiklikler kaybolacak, emin misiniz?')
    expect(screen.getByDisplayValue('0-88')).toBeInTheDocument()

    confirm.mockReturnValue(true)
    await chooseTable(/PT2/)
    expect(await screen.findByDisplayValue('A1')).toBeInTheDocument()
  })

  it('kaydedilmemiş değişiklik varken menüden başka sayfaya geçmeden sorar (A9)', async () => {
    const { router } = renderPage()
    const box = await screen.findByDisplayValue('0-89')
    await userEvent.clear(box)
    await userEvent.type(box, '0-88')

    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    await act(() => router.navigate('/kayitlar'))
    expect(confirm).toHaveBeenCalledWith('Değişiklikler kaybolacak, emin misiniz?')
    expect(router.state.location.pathname).toBe('/ayarlar/not-tablolari')
    expect(screen.getByDisplayValue('0-88')).toBeInTheDocument()

    confirm.mockReturnValue(true)
    await act(() => router.navigate('/kayitlar'))
    expect(await screen.findByText('Kayıt listesi')).toBeInTheDocument()
  })

  it('kutuda Enter tabloyu kaydeder; hatalıyken Enter göndermez', async () => {
    const { puts } = renderPage()
    const box = await screen.findByDisplayValue('0-89')
    await userEvent.type(box, '{Enter}')
    expect(puts()).toHaveLength(1)
    expect(JSON.parse(puts()[0][1].body as string).version).toBe(7)

    await userEvent.clear(box)
    await userEvent.type(box, '0-88{Enter}')
    expect(puts()).toHaveLength(1)
  })

  it('değişiklik yoksa sormadan geçer', async () => {
    renderPage()
    await screen.findByDisplayValue('0-89')
    const confirm = vi.spyOn(window, 'confirm')
    await chooseTable(/PT2/)
    expect(await screen.findByDisplayValue('A1')).toBeInTheDocument()
    expect(confirm).not.toHaveBeenCalled()
  })

  it('409 çakışmasında ad ve satır girişlerini korur', async () => {
    const { fetch } = renderPage()
    const box = await screen.findByDisplayValue('0-89')
    const upper = screen.getByDisplayValue('90-100')
    await userEvent.clear(upper)
    await userEvent.type(upper, '89-100')
    await userEvent.clear(box)
    await userEvent.type(box, '0-88')
    fetch.mockImplementation((path: string, init?: RequestInit) => {
      if (init?.method === 'PUT') {
        return Promise.resolve(new Response(JSON.stringify({ detail: 'Sürüm değişti.' }), { status: 409 }))
      }
      const body = (value: unknown) => Promise.resolve(new Response(JSON.stringify(value)))
      if (path === '/api/grade-tables') {
        return body(Object.values(tables).map((t) => ({ id: t.id, code: t.code, name: t.name, system: t.system,
          rowCount: t.rows.length, version: t.version })))
      }
      if (path === '/api/grade-tables/yalova-grades') return body([{ letter: 'AA', points: 4 }, { letter: 'FF', points: 0 }])
      return body(tables[Number(path.split('/').pop()) as 1 | 2])
    })
    await userEvent.click(screen.getByRole('button', { name: 'Güncelle' }))
    expect(await screen.findByText(/Tablo başka biri tarafından değiştirildi/)).toBeInTheDocument()
    expect(screen.getByDisplayValue('0-88')).toBeInTheDocument()
  })

  it('silinen not satırı sırası ve bütün değerleriyle kaydetmeden geri alınır', async () => {
    const { puts } = renderPage()
    await screen.findByDisplayValue('0-89')
    await userEvent.click(screen.getAllByRole('button', { name: 'Satırı sil' })[0])
    expect(screen.queryByDisplayValue('90-100')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Geri al' }))
    expect(screen.getAllByDisplayValue(/^(90-100|0-89)$/).map((input) => (input as HTMLInputElement).value))
      .toEqual(['90-100', '0-89'])
    await userEvent.click(screen.getByRole('button', { name: 'Güncelle' }))
    const sent = JSON.parse(puts()[0][1].body as string)
    expect(sent.version).toBe(7)
    expect(sent.rows).toHaveLength(2)
    expect(sent.rows[0]).toMatchObject({ sourceMin: 90, sourceMax: 100, targetLetter: 'AA' })
  })
})
