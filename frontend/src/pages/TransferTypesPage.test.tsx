// TransferTypesPage testleri: listeleme, ekleme, "Güncelle" ile düzenleme, aktif/pasif geçişi ve silme.
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithRouter } from '../test/renderWithRouter'
import type { TransferType } from '../settings/transferTypes'
import TransferTypesPage from './TransferTypesPage'

const INITIAL: TransferType[] = [
  {
    id: 1, name: 'Yatay geçiş', classRule: 'BY_CREDIT', fixedClassLevel: null, fixedSemester: null,
    placementLabel: 'Krediye göre', active: true, recordCount: 3, createdByName: 'Sekreter', createdAt: '2026-01-01T00:00:00Z',
    updatedByName: null, updatedAt: null,
  },
  {
    id: 2, name: 'DGS', classRule: 'FIXED', fixedClassLevel: 3, fixedSemester: 5,
    placementLabel: '3. Sınıf / 5. Dönem', active: false, recordCount: 0, createdByName: 'Sekreter', createdAt: '2026-01-02T00:00:00Z',
    updatedByName: null, updatedAt: null,
  },
]

function renderPage(initial: TransferType[] = INITIAL) {
  let list = initial.map((t) => ({ ...t }))
  let nextId = 10
  const fetch = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET'
    if (url === '/api/transfer-types' && method === 'GET') {
      return Promise.resolve(new Response(JSON.stringify(list)))
    }
    if (url === '/api/transfer-types' && method === 'POST') {
      const body = JSON.parse(init!.body as string) as { name: string; classRule: 'BY_CREDIT' | 'FIXED'; fixedClassLevel: number | null; fixedSemester: number | null; active: boolean }
      const created: TransferType = {
        id: nextId++, name: body.name, classRule: body.classRule,
        fixedClassLevel: body.fixedClassLevel, fixedSemester: body.fixedSemester,
        placementLabel: body.classRule === 'BY_CREDIT' ? 'Krediye göre' : `${body.fixedClassLevel}. Sınıf / ${body.fixedSemester}. Dönem`,
        active: body.active, recordCount: 0, createdByName: 'Sekreter', createdAt: '2026-02-01T00:00:00Z',
        updatedByName: null, updatedAt: null,
      }
      list = [...list, created]
      return Promise.resolve(new Response(JSON.stringify(created)))
    }
    const idMatch = /^\/api\/transfer-types\/(\d+)$/.exec(url)
    if (idMatch && method === 'PUT') {
      const id = Number(idMatch[1])
      const body = JSON.parse(init!.body as string) as { name: string; classRule: 'BY_CREDIT' | 'FIXED'; fixedClassLevel: number | null; fixedSemester: number | null; active: boolean }
      const updated = list.find((t) => t.id === id)!
      const next: TransferType = {
        ...updated, name: body.name, classRule: body.classRule,
        fixedClassLevel: body.fixedClassLevel, fixedSemester: body.fixedSemester,
        placementLabel: body.classRule === 'BY_CREDIT' ? 'Krediye göre' : `${body.fixedClassLevel}. Sınıf / ${body.fixedSemester}. Dönem`,
        active: body.active,
      }
      list = list.map((t) => (t.id === id ? next : t))
      return Promise.resolve(new Response(JSON.stringify(next)))
    }
    if (idMatch && method === 'DELETE') {
      const id = Number(idMatch[1])
      list = list.filter((t) => t.id !== id)
      return Promise.resolve(new Response(null, { status: 204 }))
    }
    return Promise.resolve(new Response(JSON.stringify([])))
  })
  vi.stubGlobal('fetch', fetch)
  renderWithRouter(<TransferTypesPage />)
  const calls = (method: string) =>
    fetch.mock.calls.filter(([, init]) => ((init as RequestInit | undefined)?.method ?? 'GET') === method)
  return { fetch, calls }
}

afterEach(() => vi.unstubAllGlobals())

describe('TransferTypesPage', () => {
  it('kayıt türlerini listeler; kaydı olan türde Sil düğmesi çıkmaz', async () => {
    renderPage()
    expect(await screen.findByText('Yatay geçiş')).toBeInTheDocument()
    expect(screen.getByText('DGS')).toBeInTheDocument()

    const yatayRow = screen.getByText('Yatay geçiş').closest('tr')!
    expect(within(yatayRow).getByText('Aktif')).toBeInTheDocument()
    expect(within(yatayRow).queryByRole('button', { name: 'Sil' })).not.toBeInTheDocument()

    const dgsRow = screen.getByText('DGS').closest('tr')!
    expect(within(dgsRow).getByText('Pasif')).toBeInTheDocument()
    expect(within(dgsRow).getByRole('button', { name: 'Sil' })).toBeInTheDocument()
  })

  it('boş formda Ekle hata özeti çıkarır; geçerli yeni türü ekler', async () => {
    const { calls } = renderPage()
    await screen.findByText('Yatay geçiş')

    await userEvent.click(screen.getByRole('button', { name: 'Ekle' }))
    expect(screen.getByText('Kaydedilmedi. Şunları düzeltin:')).toBeInTheDocument()
    expect(calls('POST')).toHaveLength(0)

    await userEvent.type(screen.getByLabelText('Tür adı'), 'Af')
    await userEvent.click(screen.getByRole('button', { name: 'Ekle' }))
    expect(await screen.findByText('"Af" eklendi.')).toBeInTheDocument()
    expect(calls('POST')).toHaveLength(1)
    expect(await screen.findByText('Af')).toBeInTheDocument()
  })

  it('türü düzenlerken düğme "Güncelle" yazar ve PUT gönderir', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    const { calls } = renderPage()
    await screen.findByText('Yatay geçiş')

    const yatayRow = screen.getByText('Yatay geçiş').closest('tr')!
    await userEvent.click(within(yatayRow).getByRole('button', { name: 'Düzenle' }))
    expect(screen.getByRole('button', { name: 'Güncelle' })).toBeInTheDocument()

    const nameBox = screen.getByLabelText('Tür adı')
    await userEvent.clear(nameBox)
    await userEvent.type(nameBox, 'Kurumlararası yatay geçiş')
    await userEvent.click(screen.getByRole('button', { name: 'Güncelle' }))

    expect(await screen.findByText('"Kurumlararası yatay geçiş" güncellendi.')).toBeInTheDocument()
    expect(calls('PUT')).toHaveLength(1)
    scrollTo.mockRestore()
  })

  it('aktif/pasif geçişi yapar ve kaydı olmayan türü onay ile siler', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)
    const { calls } = renderPage()
    await screen.findByText('Yatay geçiş')

    const yatayRow = screen.getByText('Yatay geçiş').closest('tr')!
    await userEvent.click(within(yatayRow).getByRole('button', { name: 'Pasif yap' }))
    expect(await screen.findByText(/pasif yapıldı/)).toBeInTheDocument()
    expect(calls('PUT')).toHaveLength(1)

    const dgsRow = screen.getByText('DGS').closest('tr')!
    await userEvent.click(within(dgsRow).getByRole('button', { name: 'Sil' }))
    await waitFor(() => expect(calls('DELETE')).toHaveLength(1))
    expect(await screen.findByText('"DGS" silindi.')).toBeInTheDocument()
    expect(screen.queryByText('DGS')).not.toBeInTheDocument()
    confirmSpy.mockRestore()
  })
})
