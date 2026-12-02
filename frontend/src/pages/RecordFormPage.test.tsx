// RecordFormPage testleri (intibak formu ekranı): onay kutusu olmadan kayıt yok, boş formda hata özeti, doldurulan
// formun sunucuya gidişi ve kaydın adresine geçiş, Word'e aktarılmış (kilitli) ve iptal edilmiş kaydın görünüşü.
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithRouter } from '../test/renderWithRouter'
import { ActiveYearContext } from '../settings/activeYear'
import RecordFormPage from './RecordFormPage'

const YEAR = { startYear: 2026, label: '2026-2027', updatedByName: null, updatedAt: null, classPlans: [] }

const detail = (over: Record<string, unknown> = {}) => ({
  id: 7, tcNo: '10000000146', fullName: 'Ayşe Yılmaz', transferTypeId: 1, transferTypeLabel: 'Yatay geçiş',
  university: 'Deneme Üniversitesi', facultyDepartment: 'Deneme Bölümü', registrationDate: '2026-09-15',
  prepStatus: 'UNKNOWN', departmentLanguage: 'UNKNOWN', status: 'OLUSTURULUYOR', statusLabel: 'Oluşturuluyor',
  createdByName: 'Üye 1', createdAt: '2026-11-01T10:00:00Z', updatedByName: null, updatedAt: null,
  gradeTableId: 5, planId: null, placementClassLevel: 1, placementSemester: 1, sourceCourses: [],
  evaluation: { matches: [], placement: { countedCredit: 0, classLevel: 1, semester: 1, reason: '' } },
  academicStartYear: 2026, academicYearLabel: '2026-2027', gradeScale: [], resultOutdated: false, locked: false,
  unlocks: [], version: 0, ...over,
})

// Sunucunun cevapları: adrese göre. Kaydın kendisi (GET/POST) verilen detail ile döner.
function renderForm(path: string, record = detail()) {
  const fetch = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET'
    let body: unknown = []
    if (url === '/api/transfer-types') body = [{
      id: 1, name: 'Yatay geçiş', classRule: 'BY_CREDIT', fixedClassLevel: null, fixedSemester: null,
      placementLabel: 'Krediye göre', active: true, recordCount: 0, createdByName: 'Sekreter', createdAt: '2026-01-01T00:00:00Z',
    }]
    else if (url === '/api/grade-tables') body = [{ id: 5, code: 'PT1', name: '4lük sistem' }]
    else if (url.startsWith('/api/grade-tables/')) body = { id: 5, code: 'PT1', name: '4lük sistem', system: 'LETTER', description: null, rows: [] }
    else if (url.startsWith('/api/plans/resolve')) body = { requestedLabel: '2026-2027', planId: null, planLabel: null }
    else if (url === '/api/records/evaluate') body = record.evaluation
    else if (url.endsWith('/documents')) body = { contentInTranscript: false, documents: [] }
    else if (url === '/api/records' && method === 'POST') body = record
    else if (/^\/api\/records\/\d+(\/(cancel|restore|unlock))?$/.test(url)) body = record
    return Promise.resolve(new Response(JSON.stringify(body)))
  })
  vi.stubGlobal('fetch', fetch)
  // Uygulamadaki gibi iki adres aynı sayfayı açar (App.tsx): yeni form ve kaydın adresi.
  const page = (
    <ActiveYearContext.Provider value={{ activeYear: YEAR, setActiveYear: vi.fn() }}>
      <RecordFormPage />
    </ActiveYearContext.Provider>
  )
  const view = renderWithRouter(page, path, [{ path: '/kayitlar/:id', element: page }, { path: '/yeni-form', element: page }])
  const calls = (url: string, method: string) =>
    fetch.mock.calls.filter(([u, init]) => u === url && ((init as RequestInit | undefined)?.method ?? 'GET') === method)
  return { ...view, calls }
}

afterEach(() => vi.unstubAllGlobals())

describe('RecordFormPage', () => {
  it('onay kutusu işaretlenmeden Kaydet ve Word düğmeleri kapalı', async () => {
    renderForm('/yeni-form')
    expect(await screen.findByText('YENİ İNTİBAK FORMU')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Kaydet' })).toBeDisabled()
    expect(screen.getByRole('button', { name: "Kaydet ve Word'e aktar" })).toBeDisabled()
    // Onay ve düğmeler üstteki kredi / sınıf panelinde: sayfanın neresindeyken de basılabilir.
    const panel = screen.getByRole('region', { name: 'Kredi ve sınıf' })
    expect(within(panel).getByRole('checkbox', { name: /Kontrol ettim/ })).toBeInTheDocument()
    expect(within(panel).getByRole('button', { name: 'Kaydet' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('checkbox', { name: /Kontrol ettim/ }))
    expect(screen.getByRole('button', { name: 'Kaydet' })).toBeEnabled()
  })

  it('boş formda Kaydet: hata özeti çıkar, alanlar kırmızı olur, sunucuya kayıt gitmez', async () => {
    const { calls } = renderForm('/yeni-form')
    await screen.findByText('YENİ İNTİBAK FORMU')
    await userEvent.click(screen.getByRole('checkbox', { name: /Kontrol ettim/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Kaydet' }))
    expect(await screen.findByText(/TC Kimlik No:/)).toBeInTheDocument()
    expect(screen.getByText(/Ad-Soyad:/)).toBeInTheDocument()
    expect(screen.getByText(/Geçiş türü:/)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'TC Kimlik No' })).toHaveAttribute('aria-invalid', 'true')
    expect(calls('/api/records', 'POST')).toHaveLength(0)
  })

  it('doldurulan form sunucuya gider; kayıt açılınca adres kaydın adresine geçer', async () => {
    const { calls, router } = renderForm('/yeni-form')
    await screen.findByText('YENİ İNTİBAK FORMU')
    await userEvent.type(screen.getByRole('textbox', { name: 'TC Kimlik No' }), '10000000146')
    await userEvent.type(screen.getByRole('textbox', { name: 'Ad-Soyad' }), 'Ayşe Yılmaz')
    await userEvent.type(screen.getByRole('combobox', { name: 'Geldiği üniversite' }), 'Deneme Üniversitesi')
    await userEvent.type(screen.getByRole('combobox', { name: 'Fakülte / Bölüm' }), 'Deneme Bölümü')
    await userEvent.type(screen.getByLabelText('Kayıt tarihi'), '2026-09-15')
    await userEvent.click(screen.getByRole('combobox', { name: 'Geçiş türü' }))
    await userEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: /Yatay geçiş/ }))
    await userEvent.click(screen.getByRole('checkbox', { name: /Kontrol ettim/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Kaydet' }))

    await waitFor(() => expect(calls('/api/records', 'POST')).toHaveLength(1))
    const sent = JSON.parse(calls('/api/records', 'POST')[0][1].body as string)
    expect(sent).toMatchObject({
      tcNo: '10000000146', fullName: 'Ayşe Yılmaz', transferTypeId: 1, university: 'Deneme Üniversitesi',
      facultyDepartment: 'Deneme Bölümü', registrationDate: '2026-09-15', gradeTableId: 5, confirmed: true, version: null,
    })
    expect(await screen.findByText('Kayıt kaydedildi.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/kayitlar/7')
    // Her kayıt yeniden onay ister.
    expect(screen.getByRole('checkbox', { name: /Kontrol ettim/ })).not.toBeChecked()
  }, 20_000)

  it("Word'e aktarılmış kayıt kilitli: alanlar kapalı, 'Düzenlemeyi Aç' çıkar", async () => {
    renderForm('/kayitlar/7', detail({ status: 'WORDE_AKTARILDI', statusLabel: "Word'e aktarıldı", locked: true }))
    expect(await screen.findByText(/kayıt kilitli/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Düzenlemeyi Aç' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Ad-Soyad' })).toBeDisabled()
    expect(screen.getByRole('checkbox', { name: /Kontrol ettim/ })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Kaydet' })).toBeDisabled()
  })

  it('iptal edilmiş kayıt: uyarı çıkar, alanlar kapalı, "İptali geri al" sunucuya gider', async () => {
    const { calls } = renderForm('/kayitlar/7', detail({ status: 'IPTAL', statusLabel: 'İptal' }))
    expect(await screen.findByText(/Bu kayıt iptal edilmiş/)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Ad-Soyad' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'İptal et' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'İptali geri al' }))
    await waitFor(() => expect(calls('/api/records/7/restore', 'POST')).toHaveLength(1))
  })
})
