// PlansPage testleri: düğmeler ("Excel'den İçeri Aktar", dışarı aktarma yok), kaydırınca sabit kalan başlık, Enter ile
// kaydetme, boşsa gizlenen Grup sütunu ve seçmelilerin Teknik / Sosyal sekmelere ayrılması.
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithRouter } from '../test/renderWithRouter'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PlansPage from './PlansPage'
import { ActiveYearContext } from '../settings/activeYear'

const plan = {
  id: 1,
  startYear: 2025,
  label: '2025-2026',
  sourceFileName: null,
  createdByName: 'Sekreter',
  createdAt: '2026-11-01T00:00:00Z',
  updatedByName: null,
  updatedAt: null,
  version: 4,
  courses: [
    { semester: 1 as number | null, groupName: null as string | null, code: 'BSM101', name: 'Programlama',
      compulsory: true, language: 'TR', theoryHours: 3, practiceHours: 0, credit: 3, ects: 5,
      content: 'Değişkenler\nDöngüler' as string | null, electiveType: null as string | null },
  ],
}

function renderPage(shown = plan) {
  const fetch = vi.fn().mockImplementation((path: string) => {
    const body = path === '/api/plans' ? [{ id: shown.id, startYear: shown.startYear, label: shown.label,
      sourceFileName: shown.sourceFileName, courseCount: shown.courses.length, version: shown.version }] : shown
    return Promise.resolve(new Response(JSON.stringify(body)))
  })
  vi.stubGlobal('fetch', fetch)
  renderWithRouter(
    <ActiveYearContext.Provider value={{ activeYear: null, setActiveYear: vi.fn() }}>
      <PlansPage />
    </ActiveYearContext.Provider>,
  )
  return { fetch, puts: () => fetch.mock.calls.filter(([, init]) => (init as RequestInit | undefined)?.method === 'PUT') }
}

afterEach(() => vi.unstubAllGlobals())

describe('PlansPage', () => {
  it('"Excel\'den İçeri Aktar" var, "Excel\'e aktar" yok', async () => {
    renderPage()
    await screen.findByDisplayValue('BSM101')
    expect(screen.getByRole('button', { name: "Excel'den İçeri Aktar" })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: "Excel'e aktar" })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: "Excel'e aktar" })).not.toBeInTheDocument()
  })

  it('kutuda Enter planı kaydeder; düğmenin adı Güncelle', async () => {
    const { puts } = renderPage()
    const name = await screen.findByDisplayValue('Programlama')
    await userEvent.type(name, ' 1{Enter}')
    expect(puts()).toHaveLength(1)
    expect(JSON.parse(puts()[0][1].body as string).courses[0].name).toBe('Programlama 1')
    expect(JSON.parse(puts()[0][1].body as string).version).toBe(4)
    expect(screen.getByRole('button', { name: 'Güncelle' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Kaydet' })).not.toBeInTheDocument()
  })

  it('409 çakışmasında yazılan ders alanlarını korur', async () => {
    const { fetch } = renderPage()
    const name = await screen.findByDisplayValue('Programlama')
    await userEvent.clear(name)
    await userEvent.type(name, 'Yeni ders adı')
    fetch.mockImplementation((path: string, init?: RequestInit) => {
      if (init?.method === 'PUT') {
        return Promise.resolve(new Response(JSON.stringify({ detail: 'Sürüm değişti.' }), { status: 409 }))
      }
      const body = path === '/api/plans' ? [{ id: plan.id, startYear: plan.startYear, label: plan.label,
        sourceFileName: plan.sourceFileName, courseCount: plan.courses.length, version: plan.version }] : plan
      return Promise.resolve(new Response(JSON.stringify(body)))
    })
    await userEvent.click(screen.getByRole('button', { name: 'Güncelle' }))
    expect(await screen.findByText('Plan başka biri tarafından değiştirildi. Yazdıklarınız korundu; güncel planı kontrol edip yeniden deneyin.'))
      .toBeInTheDocument()
    expect(screen.getByDisplayValue('Yeni ders adı')).toBeInTheDocument()
  })

  it('adı İngilizce görünen ama dili TR olan ders için uyarı çıkar; dil düzelince kalkar', async () => {
    renderPage()
    const name = await screen.findByDisplayValue('Programlama')
    expect(screen.queryByText(/Dil sütunu uyuşmayan/)).not.toBeInTheDocument()
    await userEvent.clear(name)
    await userEvent.type(name, 'Computer Networks')
    expect(screen.getByText(/Dil sütunu uyuşmayan/)).toBeInTheDocument()
    expect(screen.getByText(/Computer Networks: adı İngilizce görünüyor, dili TR\./)).toBeInTheDocument()
    await userEvent.clear(name)
    await userEvent.type(name, 'Bilgisayar Ağları')
    expect(screen.queryByText(/Dil sütunu uyuşmayan/)).not.toBeInTheDocument()
  })

  it('S9: aynı yarıyılda tekrar eden ders kodu için uyarı çıkar, plan yine kaydedilir', async () => {
    const { puts } = renderPage({ ...plan, courses: [plan.courses[0], { ...plan.courses[0], code: 'BSM102', name: 'Algoritmalar' }] })
    const secondCode = await screen.findByDisplayValue('BSM102')
    expect(screen.queryByText(/birden fazla kez yazılmış ders kodları/)).not.toBeInTheDocument()
    await userEvent.clear(secondCode)
    await userEvent.type(secondCode, 'bsm101')
    expect(screen.getByText(/birden fazla kez yazılmış ders kodları/)).toBeInTheDocument()
    expect(screen.getByText(/BSM101: 1\. yarıyıl, 2 ders \(Programlama, Algoritmalar\)\./)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Güncelle' }))
    await waitFor(() => expect(puts()).toHaveLength(1))
  })

  it('aynı yıllı Excel planını görünen listedeki sürümle değiştirir', async () => {
    const { fetch } = renderPage()
    await screen.findByDisplayValue('Programlama')
    await userEvent.click(screen.getByRole('button', { name: "Excel'den İçeri Aktar" }))
    await userEvent.type(screen.getByRole('textbox', { name: /Planın ilk yılı/ }), '2025')
    const file = new File(['xlsx'], 'plan.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    await userEvent.upload(document.querySelector('input[type="file"]') as HTMLInputElement, file)
    await userEvent.click(screen.getByRole('button', { name: 'Yükle' }))
    await vi.waitFor(() => expect(fetch.mock.calls.some(([path]) => path === '/api/plans/import')).toBe(true))
    const request = fetch.mock.calls.find(([path]) => path === '/api/plans/import')
    expect((request?.[1] as RequestInit).body).toBeInstanceOf(FormData)
    expect(((request?.[1] as RequestInit).body as FormData).get('version')).toBe('4')
  })

  it('silinen ders, sırası ve bütün alanlarıyla kaydetmeden geri alınır', async () => {
    const { puts } = renderPage()
    await screen.findByDisplayValue('BSM101')
    await userEvent.click(screen.getByRole('button', { name: 'Dersi sil' }))
    expect(screen.queryByDisplayValue('BSM101')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Geri al' }))
    expect(screen.getByDisplayValue('BSM101')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Programlama')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Güncelle' }))
    const sent = JSON.parse(puts()[0][1].body as string)
    expect(sent.courses).toHaveLength(1)
    expect(sent.courses[0]).toMatchObject({ code: 'BSM101', name: 'Programlama', content: 'Değişkenler\nDöngüler', credit: 3, ects: 5 })
  })

  it('hatalı kredi varken Güncelle göndermez; özetteki madde dersin sekmesini açıp kutuya götürür (0.5)', async () => {
    const twoClasses = {
      ...plan,
      courses: [
        ...plan.courses,
        { ...plan.courses[0], semester: 3, code: 'BSM201', name: 'Veri Yapıları' },
      ],
    }
    const { puts } = renderPage(twoClasses)
    await screen.findByDisplayValue('BSM101')
    // 2. sınıftaki dersin kredisi bozulur, sonra 1. sınıfa dönülür.
    await userEvent.click(screen.getByRole('tab', { name: '2. Sınıf' }))
    const credit = screen.getByRole('textbox', { name: 'Kredi' })
    await userEvent.clear(credit)
    await userEvent.type(credit, '-3')
    await userEvent.click(screen.getByRole('tab', { name: '1. Sınıf' }))

    await userEvent.click(screen.getByRole('button', { name: 'Güncelle' }))
    expect(puts()).toHaveLength(0)
    const item = screen.getByRole('button', { name: '2. Sınıf, BSM201 Veri Yapıları: Kredi: Negatif olamaz' })
    await userEvent.click(item)
    expect(screen.getByRole('tab', { name: '2. Sınıf' })).toHaveAttribute('aria-selected', 'true')
    await vi.waitFor(() => expect(screen.getByRole('textbox', { name: 'Kredi' })).toHaveFocus())
  })

  it('sütun başlıkları kaydırınca sabit kalır', async () => {
    renderPage()
    await screen.findByDisplayValue('BSM101')
    expect(screen.getByRole('table')).toHaveClass('MuiTable-stickyHeader')
  })

  it('sekmedeki derslerin hiçbirinde grup yoksa Grup sütunu görünmez', async () => {
    renderPage()
    await screen.findByDisplayValue('BSM101')
    expect(screen.getByRole('columnheader', { name: 'Kod' })).toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: 'Grup' })).not.toBeInTheDocument()
  })

  it('seçmeliler türüne göre Teknik ve Sosyal sekmelerinde; tür değişince ders öbür sekmeye geçer ve öyle kaydedilir',
    async () => {
      const pool = (code: string, name: string, groupName: string, electiveType: string) => ({
        ...plan.courses[0], semester: null, code, name, groupName, compulsory: false, content: null, electiveType,
      })
      const { puts } = renderPage({ ...plan, courses: [...plan.courses,
        pool('BSM329', 'Siber Güvenliğin Temelleri', '5-6. yarıyıl teknik seçmeli', 'TEKNIK'),
        pool('SSD101', 'Satranç', 'üniversite seçmeli', 'SOSYAL')] })
      await screen.findByDisplayValue('BSM101')

      await userEvent.click(screen.getByRole('tab', { name: 'Teknik seçmeliler' }))
      expect(screen.getByDisplayValue('BSM329')).toBeInTheDocument()
      expect(screen.queryByDisplayValue('SSD101')).not.toBeInTheDocument()
      expect(screen.getByRole('columnheader', { name: 'Tür' })).toBeInTheDocument()

      await userEvent.click(screen.getByRole('tab', { name: 'Sosyal seçmeliler' }))
      expect(screen.getByDisplayValue('SSD101')).toBeInTheDocument()
      expect(screen.queryByDisplayValue('BSM329')).not.toBeInTheDocument()

      // SSD101'in türü Teknik yapılınca Teknik sekmesine geçer.
      await userEvent.click(screen.getByRole('combobox', { name: 'Seçmeli türü' }))
      await userEvent.click(screen.getByRole('option', { name: 'Teknik' }))
      expect(screen.queryByDisplayValue('SSD101')).not.toBeInTheDocument()
      await userEvent.click(screen.getByRole('tab', { name: 'Teknik seçmeliler' }))
      expect(screen.getByDisplayValue('SSD101')).toBeInTheDocument()

      await userEvent.click(screen.getByRole('button', { name: 'Güncelle' }))
      const sent = JSON.parse(puts()[0][1].body as string).courses as { code: string; electiveType: string | null }[]
      expect(sent.map((c) => [c.code, c.electiveType])).toEqual([['BSM101', null], ['BSM329', 'TEKNIK'],
        ['SSD101', 'TEKNIK']])
    })

  it('grubu yazılı bir ders varsa Grup sütunu görünür', async () => {
    const elective = { ...plan.courses[0], code: 'BSM102', name: 'Veri Yapıları', groupName: "İME'ye gidenler" }
    renderPage({ ...plan, courses: [...plan.courses, elective] })
    await screen.findByDisplayValue('BSM102')
    expect(screen.getByRole('columnheader', { name: 'Grup' })).toBeInTheDocument()
    expect(screen.getByDisplayValue("İME'ye gidenler")).toBeInTheDocument()
  })

  it('yeni bir yıl planı Excel ile yüklenince gereksiz GET atmadan yüklenen dersleri gösterir', async () => {
    const importedPlan = {
      ...plan,
      id: 2,
      startYear: 2026,
      label: '2026-2027',
      version: 1,
      courses: [{ ...plan.courses[0], code: 'BSM199', name: 'Yeni Plan Dersi' }],
    }
    let imported = false
    const fetch = vi.fn().mockImplementation((path: string, init?: RequestInit) => {
      if (path === '/api/plans/import' && init?.method === 'POST') {
        imported = true
        return Promise.resolve(new Response(JSON.stringify(importedPlan)))
      }
      if (path === '/api/plans') {
        const list = [
          { id: plan.id, startYear: plan.startYear, label: plan.label, sourceFileName: null, courseCount: 1, version: 4 },
        ]
        if (imported) {
          list.push({ id: 2, startYear: 2026, label: '2026-2027', sourceFileName: null, courseCount: 1, version: 1 })
        }
        return Promise.resolve(new Response(JSON.stringify(list)))
      }
      if (path === '/api/plans/2') return Promise.resolve(new Response(JSON.stringify(importedPlan)))
      return Promise.resolve(new Response(JSON.stringify(plan)))
    })
    vi.stubGlobal('fetch', fetch)
    renderWithRouter(
      <ActiveYearContext.Provider value={{ activeYear: null, setActiveYear: vi.fn() }}>
        <PlansPage />
      </ActiveYearContext.Provider>,
    )
    await screen.findByDisplayValue('Programlama')

    await userEvent.click(screen.getByRole('button', { name: "Excel'den İçeri Aktar" }))
    await userEvent.type(screen.getByRole('textbox', { name: /Planın ilk yılı/ }), '2026')
    const file = new File(['xlsx'], 'plan2026.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
    await userEvent.upload(document.querySelector('input[type="file"]') as HTMLInputElement, file)
    await userEvent.click(screen.getByRole('button', { name: 'Yükle' }))

    expect(await screen.findByDisplayValue('Yeni Plan Dersi')).toBeInTheDocument()
    expect(fetch.mock.calls.some(([path, init]) =>
      path === '/api/plans/2' && (!init?.method || init.method === 'GET'))).toBe(false)
  })
})
