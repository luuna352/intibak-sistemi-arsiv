// RecordFormPage testleri (intibak formu ekranı): onay kutusu olmadan kayıt yok, boş formda hata özeti, doldurulan
// formun sunucuya gidişi ve kaydın adresine geçiş, Word'e aktarılmış (kilitli) ve iptal edilmiş kaydın görünüşü.
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithRouter } from '../test/renderWithRouter'
import { ActiveYearContext } from '../settings/activeYear'
import RecordFormPage from './RecordFormPage'
import type { MatchView } from '../records/records'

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
function renderForm(path: string, record = detail(), override?: (url: string, init?: RequestInit) => Promise<Response> | undefined) {
  const fetch = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
    const overridden = override?.(url, init)
    if (overridden) return overridden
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
  return { ...view, calls, fetch }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

const evaluationWithReason = (reason: string) => ({
  matches: [], placement: { countedCredit: 0, classLevel: 2, semester: 3, reason },
})

// Formun gerçek önizleme akışını sınamak için sunucu yalnızca sistemin tik önerisini üretir.
const suggestionSource = (id: number, name: string) => ({
  id, code: '', name, semester: '1', credit: 3, ects: 5, language: 'TR', grade: '85',
})
const suggestionPlan = {
  id: 11, label: 'Deneme planı', courses: [
    { code: 'F1', name: 'Fizik I' }, { code: 'DS1', name: 'Veri Yapıları' },
  ].map((c) => ({ ...c, credit: 3, ects: 5, language: 'TR', content: null, semester: 1, groupName: null, compulsory: true })),
}
const suggestionResult = (counted: boolean, suggestCounted: boolean): MatchView => ({
  counted, suggestCounted, incoming: [], yalova: [], grade: 'BA', yalovaCredit: 3, problems: [], warnings: [],
  basis: 'SAME_NAME', basisLabel: null, contentPercent: null, creditWarning: null,
})

afterEach(() => vi.unstubAllGlobals())

describe('RecordFormPage', () => {
  it.each(['Data Structures', 'Kaynak Ders'])('kesin, tahmini veya elle seçilen ders tiksiz gelir (%s); olumlu öneri tik koymaz, komisyon kararı korunur', async (name) => {
    let suggestCounted = true
    const record = detail({ planId: 11, sourceCourses: [suggestionSource(1, 'Fizik I'), suggestionSource(2, name)] })
    const { calls } = renderForm('/kayitlar/7', record, (url, init) => {
      if (url === '/api/plans/11') return Promise.resolve(Response.json(suggestionPlan))
      if (url !== '/api/records/evaluate') return undefined
      const body = JSON.parse(init!.body as string)
      return Promise.resolve(Response.json({ matches: body.matches.map((m: { counted: boolean }) =>
        suggestionResult(m.counted, suggestCounted)), placement: record.evaluation.placement }))
    })
    await screen.findByText('F1 Fizik I')
    if (name === 'Data Structures') {
      expect(screen.getByText('DS1 Veri Yapıları').closest('.MuiChip-root')).toHaveStyle({ borderStyle: 'dashed' })
      expect(screen.getAllByRole('checkbox', { name: 'Eşleşme' })).toHaveLength(2)
    } else {
      expect(screen.queryByText('DS1 Veri Yapıları')).not.toBeInTheDocument()
      expect(screen.getAllByRole('checkbox', { name: 'Eşleşme' })).toHaveLength(1)
      await userEvent.click(screen.getAllByRole('button', { name: 'Yalova dersi seç' })[1])
      await userEvent.type(screen.getByPlaceholderText('Kod ya da ad yazın'), 'DS1')
      await userEvent.click(await screen.findByRole('option', { name: /DS1 Veri Yapıları/ }))
    }
    await waitFor(() => {
      const latest = calls('/api/records/evaluate', 'POST').at(-1)
      expect(latest).toBeDefined()
      expect(JSON.parse(latest![1].body as string).matches).toHaveLength(2)
    })
    const ticks = screen.getAllByRole('checkbox', { name: 'Eşleşme' })
    expect(ticks[0]).not.toBeChecked()
    expect(ticks[1]).not.toBeChecked()
    const sent = JSON.parse(calls('/api/records/evaluate', 'POST').at(-1)![1].body as string)
    expect(sent.matches.map((m: { counted: boolean }) => m.counted)).toEqual([false, false])

    // Ders seçiminden ayrı olarak hoca tik koyar; olumsuz öneri bu kararı değiştirmez.
    await userEvent.click(ticks[1])
    const evaluationCount = calls('/api/records/evaluate', 'POST').length
    suggestCounted = false
    await userEvent.type(screen.getAllByRole('textbox', { name: 'Not' })[0], '0')
    await waitFor(() => expect(calls('/api/records/evaluate', 'POST').length).toBeGreaterThan(evaluationCount), { timeout: 3000 })
    expect(ticks[0]).not.toBeChecked()
    expect(ticks[1]).toBeChecked()
  })

  it.each([
    { locked: true, status: 'WORDE_AKTARILDI', unlocks: [] },
    { locked: false, status: 'DEGISTIRILIYOR', unlocks: [{ unlockedByName: 'Üye 1', unlockedAt: '2026-11-02T10:00:00Z' }] },
  ])('Word kaydı açıldığında öneri eklenmez ($status, locked=$locked)', async ({ locked, status, unlocks }) => {
    const planResponse = deferred<Response>()
    const { calls } = renderForm('/kayitlar/7', detail({ locked, status, unlocks, planId: 11,
      sourceCourses: [suggestionSource(1, 'Fizik I'), suggestionSource(2, 'Data Structures')] }), (url) =>
      url === '/api/plans/11' ? planResponse.promise : undefined)
    await screen.findByDisplayValue('Data Structures')
    await waitFor(() => expect(calls('/api/plans/11', 'GET')).toHaveLength(1))
    planResponse.resolve(Response.json(suggestionPlan))
    // Plan yüklemesinin tamamlandığını bekleyip boş satırların korunmasını kontrol ederiz.
    await waitFor(() => expect(screen.queryByText(/Seçilen sınıfın ders planı yok ya da boş/)).not.toBeInTheDocument())
    expect(screen.queryByRole('checkbox', { name: 'Eşleşme' })).not.toBeInTheDocument()
    expect(screen.getByText('2 öğrenci dersi · 2 eşleşmemiş')).toBeInTheDocument()
    expect(calls('/api/records/evaluate', 'POST')).toHaveLength(0)

    // Kilidi açılmış Word kaydında yeni ders eklense bile otomatik öneri çalışmaz.
    if (!locked) {
      await userEvent.click(screen.getByRole('button', { name: '+ Ders ekle' }))
      const inputs = screen.getAllByRole('textbox', { name: 'Ders adı' })
      await userEvent.type(inputs[inputs.length - 1], 'Fizik I')
      expect(screen.queryByRole('checkbox', { name: 'Eşleşme' })).not.toBeInTheDocument()
    }
  })

  it('S20: kayıtlı kayıt açılınca boş derse öneri yazılır ama form "değişti" sayılmaz', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const { router } = renderForm('/kayitlar/7', detail({ planId: 11,
      sourceCourses: [suggestionSource(1, 'Fizik I'), suggestionSource(2, 'Data Structures')] }), (url) =>
      url === '/api/plans/11' ? Promise.resolve(Response.json(suggestionPlan)) : undefined)
    // Öneri kesik çerçeveyle görünür (sekreterin bıraktığı taslakta öneriler kapanmaz).
    expect(await screen.findByText('DS1 Veri Yapıları')).toBeInTheDocument()
    expect(screen.getByText('DS1 Veri Yapıları').closest('.MuiChip-root')).toHaveStyle({ borderStyle: 'dashed' })
    // Kullanıcı bir şeye dokunmadı: sayfadan çıkarken "kaydedilmemiş değişiklik" sorulmaz, geçiş engellenmez.
    await router.navigate('/yeni-form')
    await waitFor(() => expect(router.state.location.pathname).toBe('/yeni-form'))
    expect(confirmSpy).not.toHaveBeenCalled()
    confirmSpy.mockRestore()
  })

  it('S21: kayıtta elle boşaltılan derse açılışta öneri yazılmaz; kaydedince işaret sunucuya gider', async () => {
    const { calls } = renderForm('/kayitlar/7', detail({ planId: 11, sourceCourses: [
      { ...suggestionSource(1, 'Fizik I'), matchDismissed: true }, suggestionSource(2, 'Data Structures')] }), (url) =>
      url === '/api/plans/11' ? Promise.resolve(Response.json(suggestionPlan)) : undefined)
    expect(await screen.findByText('DS1 Veri Yapıları')).toBeInTheDocument()
    expect(screen.queryByText('F1 Fizik I')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('checkbox', { name: /Kontrol ettim/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Kaydet' }))
    await waitFor(() => expect(calls('/api/records/7', 'PUT')).toHaveLength(1))
    const sent = JSON.parse(calls('/api/records/7', 'PUT')[0][1]!.body as string)
    expect(sent.sourceCourses.map((c: { matchDismissed: boolean }) => c.matchDismissed)).toEqual([true, false])
  })

  it.each([true, false])('kayıttan açılan satırın counted=%s kararı korunur', async (counted) => {
    const incoming = { ...suggestionSource(1, 'Data Structures'), convertedGrade: 'BA', topics: [], source: 0 }
    const yalova = { ...incoming, code: 'DS1', name: 'Veri Yapıları', source: null }
    const saved = { ...suggestionResult(counted, !counted), incoming: [incoming], yalova: [yalova] }
    const record = detail({ planId: 11, sourceCourses: [suggestionSource(1, 'Data Structures')],
      evaluation: { matches: [saved], placement: detail().evaluation.placement } })
    const { calls } = renderForm('/kayitlar/7', record, (url) => {
      if (url === '/api/plans/11') return Promise.resolve(Response.json(suggestionPlan))
      if (url === '/api/records/evaluate') return Promise.resolve(Response.json({
        matches: [suggestionResult(counted, !counted)], placement: record.evaluation.placement,
      }))
      return undefined
    })
    const tick = await screen.findByRole('checkbox', { name: 'Eşleşme' })
    expect(tick).toHaveProperty('checked', counted)
    // Yeniden hesap istendiğinde de kayıtlı karar sistemin ters önerisini izlemez.
    await userEvent.type(screen.getByRole('textbox', { name: 'Not' }), '0')
    await waitFor(() => expect(calls('/api/records/evaluate', 'POST')).toHaveLength(1))
    expect(tick).toHaveProperty('checked', counted)
  })

  it('onay kutusu işaretlenmeden Kaydet ve Word düğmeleri kapalı', async () => {
    renderForm('/yeni-form')
    expect(await screen.findByText('YENİ İNTİBAK FORMU')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Kaydet' })).toBeDisabled()
    expect(screen.getByRole('button', { name: "Kaydet ve Word'e aktar" })).toBeDisabled()
    // Onay ve düğmeler en üstte, kredi / sınıf kutusunun yanındaki kendi kutusunda.
    const panel = screen.getByRole('region', { name: 'Onay ve kayıt' })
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

  it('TC kutusuna 11 haneden fazlası girmez; boşluklu yapıştırma 11 haneye iner', async () => {
    renderForm('/yeni-form')
    await screen.findByText('YENİ İNTİBAK FORMU')
    const tc = screen.getByRole('textbox', { name: 'TC Kimlik No' })
    await userEvent.type(tc, '1000000014699')
    expect(tc).toHaveValue('10000000146')
    await userEvent.clear(tc)
    await userEvent.click(tc)
    await userEvent.paste('100 000 001 46')
    expect(tc).toHaveValue('10000000146')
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

  it('önceki kayıt detayı geç dönse de yeni adresin formunu ezmez', async () => {
    const oldDetail = deferred<Response>()
    const newDetail = deferred<Response>()
    const { router, calls } = renderForm('/kayitlar/7', detail(), (url) => {
      if (url === '/api/records/7') return oldDetail.promise
      if (url === '/api/records/8') return newDetail.promise
      return undefined
    })
    await waitFor(() => expect(calls('/api/records/7', 'GET')).toHaveLength(1))
    await router.navigate('/kayitlar/8')
    await waitFor(() => expect(calls('/api/records/8', 'GET')).toHaveLength(1))
    newDetail.resolve(new Response(JSON.stringify(detail({ id: 8, fullName: 'Yeni kayıt' }))))
    expect(await screen.findByDisplayValue('Yeni kayıt')).toBeInTheDocument()
    oldDetail.resolve(new Response(JSON.stringify(detail({ id: 7, fullName: 'Eski kayıt' }))))
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Ad-Soyad' })).toHaveValue('Yeni kayıt'))
  })

  it('önceki sınıfın plan çözümü geç dönse de yeni sınıfın sonucu kalır', async () => {
    const resolutions = new Map<string, ReturnType<typeof deferred<Response>>>()
    const { calls } = renderForm('/yeni-form', detail(), (url) => {
      if (!url.startsWith('/api/plans/resolve')) return undefined
      const deferredResponse = deferred<Response>()
      resolutions.set(url, deferredResponse)
      return deferredResponse.promise
    })
    await waitFor(() => expect(calls('/api/plans/resolve?startYear=2026', 'GET')).toHaveLength(1))
    await userEvent.click(screen.getByRole('combobox', { name: 'Yerleşeceği sınıf / dönem' }))
    await userEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: '2. Sınıf / 3. Dönem' }))
    await waitFor(() => expect(resolutions.size).toBeGreaterThanOrEqual(2))
    const urls = [...resolutions.keys()]
    const latestUrl = urls[urls.length - 1]
    resolutions.get(latestUrl)!.resolve(new Response(JSON.stringify({ requestedLabel: 'Yeni sınıf planı', planId: null, planLabel: null })))
    expect(await screen.findByText(/Yeni sınıf planı ve öncesine ait/)).toBeInTheDocument()
    resolutions.get(urls[0])!.resolve(new Response(JSON.stringify({ requestedLabel: 'Eski sınıf planı', planId: null, planLabel: null })))
    await waitFor(() => expect(screen.getByText(/Yeni sınıf planı ve öncesine ait/)).toBeInTheDocument())
    expect(screen.queryByText(/Eski sınıf planı/)).not.toBeInTheDocument()
  })

  it('önceki planın dersleri geç dönse de yeni planın dersleri kalır', async () => {
    const plan11 = deferred<Response>()
    const plan12 = deferred<Response>()
    const { router, calls } = renderForm('/kayitlar/7', detail({ planId: 11 }), (url) => {
      if (url === '/api/records/8') return Promise.resolve(new Response(JSON.stringify(detail({ id: 8, planId: 12, fullName: 'Yeni kayıt' }))))
      if (url === '/api/plans/11') return plan11.promise
      if (url === '/api/plans/12') return plan12.promise
      return undefined
    })
    await waitFor(() => expect(calls('/api/plans/11', 'GET')).toHaveLength(1))
    await router.navigate('/kayitlar/8')
    await waitFor(() => expect(calls('/api/plans/12', 'GET')).toHaveLength(1))
    plan12.resolve(new Response(JSON.stringify({ id: 12, label: 'Yeni plan', courses: [{ code: 'NEW1', name: 'Yeni ders', credit: 3, ects: 5, language: 'TR', content: null, semester: 1, groupName: null, compulsory: true }] })))
    plan11.resolve(new Response(JSON.stringify({ id: 11, label: 'Eski plan', courses: [{ code: 'OLD1', name: 'Eski ders', credit: 3, ects: 5, language: 'TR', content: null, semester: 1, groupName: null, compulsory: true }] })))
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Ad-Soyad' })).toHaveValue('Yeni kayıt'))
    await userEvent.click(screen.getByRole('button', { name: '+ Ders ekle' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Ders adı' }), 'Yeni ders')
    expect(await screen.findByText('NEW1 Yeni ders')).toBeInTheDocument()
    expect(screen.queryByText('OLD1 Eski ders')).not.toBeInTheDocument()
  })

  it('eski değerlendirme en son dönse de en yeni form hesabı kalır', async () => {
    const evaluations: ReturnType<typeof deferred<Response>>[] = []
    renderForm('/yeni-form', detail(), (url) => {
      if (url !== '/api/records/evaluate') return undefined
      const request = deferred<Response>()
      evaluations.push(request)
      return request.promise
    })
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Geçiş türü' })).toBeEnabled())
    await userEvent.click(screen.getByRole('combobox', { name: 'Geçiş türü' }))
    await userEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: /Yatay geçiş/ }))
    await waitFor(() => expect(evaluations).toHaveLength(1), { timeout: 3000 })
    await userEvent.click(screen.getByRole('button', { name: '+ Ders ekle' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Ders adı' }), 'Yeni ders')
    await waitFor(() => expect(evaluations).toHaveLength(2), { timeout: 3000 })
    evaluations[1].resolve(new Response(JSON.stringify(evaluationWithReason('Yeni değerlendirme'))))
    expect(await screen.findByText('Yeni değerlendirme')).toBeInTheDocument()
    evaluations[0].resolve(new Response(JSON.stringify(evaluationWithReason('Eski değerlendirme'))))
    await waitFor(() => expect(screen.getByText('Yeni değerlendirme')).toBeInTheDocument())
    expect(screen.queryByText('Eski değerlendirme')).not.toBeInTheDocument()
  })

  it('FE-C-10: hızlı yazarken her tuşta istek gitmez; beklemeden sonra tek değerlendirme son girdiyle gider', async () => {
    const { calls } = renderForm('/yeni-form')
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Geçiş türü' })).toBeEnabled())
    await userEvent.click(screen.getByRole('combobox', { name: 'Geçiş türü' }))
    await userEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: /Yatay geçiş/ }))
    await waitFor(() => expect(calls('/api/records/evaluate', 'POST')).toHaveLength(1), { timeout: 3000 })
    // Başlangıç değerlendirmesi bitti; bundan sonrası yazma sırasında istek gitmediğini ölçer.
    await new Promise((r) => setTimeout(r, 800))
    const before = calls('/api/records/evaluate', 'POST').length
    await userEvent.click(screen.getByRole('button', { name: '+ Ders ekle' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Ders adı' }), 'Ders1')
    expect(calls('/api/records/evaluate', 'POST')).toHaveLength(before)
    await waitFor(() => expect(calls('/api/records/evaluate', 'POST').length).toBeGreaterThan(before), { timeout: 3000 })
    await new Promise((r) => setTimeout(r, 800))
    expect(calls('/api/records/evaluate', 'POST')).toHaveLength(before + 1)
    const sent = JSON.parse(calls('/api/records/evaluate', 'POST').at(-1)![1].body as string)
    expect(JSON.stringify(sent)).toContain('Ders1')
  })

  it('kaydetme sonrası geç dönen değerlendirme kayıtlı sonucu ezmez', async () => {
    const pendingEvaluation = deferred<Response>()
    const saved = detail({ evaluation: evaluationWithReason('Kayıtlı sonuç') })
    const { fetch } = renderForm('/yeni-form', saved, (url) =>
      url === '/api/records/evaluate' ? pendingEvaluation.promise : undefined,
    )
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Geçiş türü' })).toBeEnabled())
    await userEvent.click(screen.getByRole('combobox', { name: 'Geçiş türü' }))
    await userEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: /Yatay geçiş/ }))
    await waitFor(() => expect(fetch.mock.calls.some(([url]) => url === '/api/records/evaluate')).toBe(true), { timeout: 3000 })
    await userEvent.type(screen.getByRole('textbox', { name: 'TC Kimlik No' }), '10000000146')
    await userEvent.type(screen.getByRole('textbox', { name: 'Ad-Soyad' }), 'Ayşe Yılmaz')
    await userEvent.type(screen.getByRole('combobox', { name: 'Geldiği üniversite' }), 'Deneme Üniversitesi')
    await userEvent.type(screen.getByRole('combobox', { name: 'Fakülte / Bölüm' }), 'Deneme Bölümü')
    await userEvent.type(screen.getByLabelText('Kayıt tarihi'), '2026-09-15')
    await userEvent.click(screen.getByRole('checkbox', { name: /Kontrol ettim/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Kaydet' }))
    expect(await screen.findByText('Kayıt kaydedildi.')).toBeInTheDocument()
    expect(screen.getByText('Kayıtlı sonuç')).toBeInTheDocument()
    pendingEvaluation.resolve(new Response(JSON.stringify(evaluationWithReason('Geç gelen hesap'))))
    await waitFor(() => expect(screen.getByText('Kayıtlı sonuç')).toBeInTheDocument())
    expect(screen.queryByText('Geç gelen hesap')).not.toBeInTheDocument()
  }, 20_000)

  it('üniversite önerileri yüklenemezse açıklama ve yeniden deneme gösterir', async () => {
    let attempts = 0
    renderForm('/yeni-form', detail(), (url) => {
      if (url !== '/api/universities') return undefined
      attempts++
      return attempts === 1 ? Promise.reject(new Error('offline')) : Promise.resolve(new Response(JSON.stringify([])))
    })
    expect(await screen.findByText(/Üniversite önerileri yüklenemedi/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Tekrar dene' }))
    await waitFor(() => expect(screen.queryByText(/Üniversite önerileri yüklenemedi/)).not.toBeInTheDocument())
    expect(attempts).toBe(2)
  })

  it('fakülte önerileri yüklenemezse alan açık kalır ve yeniden denenebilir', async () => {
    let attempts = 0
    const { fetch } = renderForm('/yeni-form', detail(), (url) => {
      if (url === '/api/universities') return Promise.resolve(new Response(JSON.stringify([{ id: 2, name: 'Deneme Üniversitesi' }])))
      if (url === '/api/universities/2/faculties') {
        attempts++
        return attempts === 1 ? Promise.reject(new Error('offline')) : Promise.resolve(new Response(JSON.stringify([])))
      }
      return undefined
    })
    await userEvent.type(screen.getByRole('combobox', { name: 'Geldiği üniversite' }), 'Deneme Üniversitesi')
    await waitFor(() => expect(fetch.mock.calls.some(([url]) => url === '/api/universities/2/faculties')).toBe(true))
    expect(await screen.findByText(/Bu üniversitenin fakülte ve bölüm önerileri yüklenemedi/)).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Fakülte / Bölüm' })).toBeEnabled()
    await userEvent.click(screen.getByRole('button', { name: 'Tekrar dene' }))
    await waitFor(() => expect(screen.queryByText(/Bu üniversitenin fakülte ve bölüm önerileri yüklenemedi/)).not.toBeInTheDocument())
    expect(attempts).toBe(2)
  })

  it('FE-C-23: 200 dersli büyük kayıt açılınca donmadan ve çökmeden çizilir (kapalı içerik bölümleri çizilmez)', async () => {
    const sourceCourses = Array.from({ length: 200 }, (_, i) => ({
      id: i + 1,
      code: `D${i + 1}`,
      name: `Kaynak Ders ${i + 1}`,
      semester: String((i % 8) + 1),
      credit: 3,
      ects: 5,
      language: 'TR' as const,
      grade: '85',
    }))
    const matches: MatchView[] = sourceCourses.slice(0, 60).map((s, i) => ({
      counted: true,
      suggestCounted: true,
      incoming: [{ ...s, convertedGrade: 'BA', topics: [{ text: `Konu ${i + 1}`, covered: false }], source: i }],
      yalova: [{
        code: `BSM${i + 1}`,
        name: `Kaynak Ders ${i + 1}`,
        credit: 3,
        ects: 5,
        language: 'TR',
        grade: null,
        convertedGrade: null,
        topics: [{ text: `Konu ${i + 1}`, covered: true }],
        source: null,
        semester: null,
      }],
      grade: 'BA',
      yalovaCredit: 3,
      problems: [],
      warnings: [],
      basis: 'SAME_NAME',
      basisLabel: 'Ad aynı',
      contentPercent: 100,
      creditWarning: null,
    }))
    const bigRecord = detail({
      id: 99,
      fullName: 'Büyük Transkript Öğrencisi',
      sourceCourses,
      evaluation: {
        matches,
        placement: { countedCredit: 180, classLevel: 3, semester: 5, reason: '60 krediden fazla' },
      },
    })

    renderForm('/kayitlar/99', bigRecord)

    expect(await screen.findByDisplayValue('Büyük Transkript Öğrencisi')).toBeInTheDocument()
    expect(screen.getByText('200 öğrenci dersi · 140 eşleşmemiş')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Kaynak Ders 1')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Kaynak Ders 200')).toBeInTheDocument()
    // c4ddaf8 regression: SAME_NAME satırlarında içerik karşılaştırması kapalıdır ve unmountOnExit ile DOM'a çizilmez.
    expect(screen.queryByPlaceholderText(/Her satıra bir konu yazın/)).not.toBeInTheDocument()
    // 200 satır GitHub makinesinde 11-16 sn sürüyor (yerelde ~7 sn); 15 sn sınırı yetmedi.
  }, 30_000)
})
