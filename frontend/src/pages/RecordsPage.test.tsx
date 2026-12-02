// RecordsPage testleri (kayıt listesi ekranı): sunucudan gelen satırlar, Türkçe alfabeyle sıralama, durum düğmesiyle
// süzme, iptalin onay sorması ve boş liste mesajı.
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithRouter } from '../test/renderWithRouter'
import { ActiveYearContext } from '../settings/activeYear'
import RecordsPage from './RecordsPage'
import type { RecordListItem, StatusCount } from '../records/records'

const row = (id: number, fullName: string, status: RecordListItem['status'], statusLabel: string): RecordListItem => ({
  id, tcMasked: '100•••••146', fullName, transferTypeId: 1, transferTypeLabel: 'Yatay geçiş',
  university: 'Deneme Üniversitesi', createdByName: 'Üye 1', createdAt: `2026-11-0${id}T10:00:00Z`,
  updatedByName: null, updatedAt: null, status, statusLabel,
})

const RECORDS = [
  row(1, 'Zeynep Kaya', 'OLUSTURULUYOR', 'Oluşturuluyor'),
  row(2, 'Çağla Demir', 'WORDE_AKTARILDI', "Word'e aktarıldı"),
  row(3, 'Cem Ak', 'OLUSTURULUYOR', 'Oluşturuluyor'),
]
const COUNTS: StatusCount[] = [
  { status: 'OLUSTURULUYOR', label: 'Oluşturuluyor', count: 2 },
  { status: 'WORDE_AKTARILDI', label: "Word'e aktarıldı", count: 1 },
]

function renderPage(records = RECORDS) {
  const fetch = vi.fn().mockImplementation((path: string) => {
    const body = path.startsWith('/api/records/status-counts') ? COUNTS : path.startsWith('/api/records?') ? records : {}
    return Promise.resolve(new Response(JSON.stringify(body)))
  })
  vi.stubGlobal('fetch', fetch)
  renderWithRouter(
    <ActiveYearContext.Provider value={{ activeYear: null, setActiveYear: vi.fn() }}>
      <RecordsPage />
    </ActiveYearContext.Provider>,
  )
  return fetch
}

// Tablodaki ad-soyad sütunu, ekrandaki sırasıyla.
const names = () =>
  screen.getAllByRole('row').slice(1).map((r) => within(r).getAllByRole('cell')[1]?.textContent)

afterEach(() => vi.unstubAllGlobals())

describe('RecordsPage', () => {
  it('kayıtları maskeli TC ve durumuyla listeler; en yeni kayıt en üstte', async () => {
    renderPage()
    await screen.findByText('Zeynep Kaya')
    expect(names()).toEqual(['Cem Ak', 'Çağla Demir', 'Zeynep Kaya'])
    expect(screen.getAllByText('100•••••146')).toHaveLength(3)
    expect(screen.getAllByText('Oluşturuluyor')).toHaveLength(2)
  })

  it('Ad-Soyad başlığına tıklanınca Türkçe alfabeye göre sıralar (C, Ç, Z); tekrar tıklanınca ters çevirir', async () => {
    renderPage()
    await screen.findByText('Zeynep Kaya')
    await userEvent.click(screen.getByRole('button', { name: 'Ad-Soyad' }))
    expect(names()).toEqual(['Cem Ak', 'Çağla Demir', 'Zeynep Kaya'])
    await userEvent.click(screen.getByRole('button', { name: 'Ad-Soyad' }))
    expect(names()).toEqual(['Zeynep Kaya', 'Çağla Demir', 'Cem Ak'])
  })

  it('durum düğmesi listeyi o duruma süzer, tekrar tıklanınca süzme kalkar', async () => {
    renderPage()
    await screen.findByText('Zeynep Kaya')
    await userEvent.click(screen.getByText("Word'e aktarıldı (1)"))
    expect(names()).toEqual(['Çağla Demir'])
    await userEvent.click(screen.getByText("Word'e aktarıldı (1)"))
    expect(names()).toHaveLength(3)
  })

  it('İptal et önce onay sorar; Vazgeç istek atmaz, onaylanınca iptal isteği gider', async () => {
    const fetch = renderPage()
    await screen.findByText('Zeynep Kaya')
    const zeynep = screen.getByText('Zeynep Kaya').closest('tr') as HTMLElement
    const posts = () => fetch.mock.calls.filter(([, init]) => (init as RequestInit | undefined)?.method === 'POST')

    await userEvent.click(within(zeynep).getByRole('button', { name: 'İptal et' }))
    expect(screen.getByText('Kayıt iptal edilsin mi?')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Vazgeç' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(posts()).toHaveLength(0)

    await userEvent.click(within(zeynep).getByRole('button', { name: 'İptal et' }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'İptal et' }))
    await waitFor(() => expect(posts()).toHaveLength(1))
    expect(posts()[0][0]).toBe('/api/records/1/cancel')
    expect(await screen.findByText('Zeynep Kaya kaydı iptal edildi.')).toBeInTheDocument()
  })

  it('arama kutusu sunucuya q ile gider; kayıt yoksa yol gösteren mesaj çıkar', async () => {
    const fetch = renderPage([])
    expect(await screen.findByText(/Henüz kayıt yok/)).toBeInTheDocument()
    await userEvent.type(screen.getByPlaceholderText('Ara (TC, ad-soyad)'), 'Ali')
    await waitFor(() =>
      expect(fetch.mock.calls.some(([path]) => String(path).includes('q=Ali'))).toBe(true))
    expect(screen.getByText('Aramaya/filtreye uyan kayıt yok.')).toBeInTheDocument()
  })
})
