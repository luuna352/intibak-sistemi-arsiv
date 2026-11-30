// PlansPage testleri: düğmeler ("Excel'den İçeri Aktar", dışarı aktarma yok), kaydırınca sabit kalan başlık, Enter ile
// kaydetme ve boşsa gizlenen Grup sütunu.
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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
  courses: [
    { semester: 1, groupName: null as string | null, code: 'BSM101', name: 'Programlama', compulsory: true, language: 'TR',
      theoryHours: 3, practiceHours: 0, credit: 3, ects: 5, content: 'Değişkenler\nDöngüler' },
  ],
}

function renderPage(shown = plan) {
  const fetch = vi.fn().mockImplementation((path: string) => {
    const body = path === '/api/plans' ? [{ ...shown, courseCount: shown.courses.length }] : shown
    return Promise.resolve(new Response(JSON.stringify(body)))
  })
  vi.stubGlobal('fetch', fetch)
  render(
    <ActiveYearContext.Provider value={{ activeYear: null, setActiveYear: vi.fn() }}>
      <PlansPage />
    </ActiveYearContext.Provider>,
  )
  return { puts: () => fetch.mock.calls.filter(([, init]) => (init as RequestInit | undefined)?.method === 'PUT') }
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
    expect(screen.getByRole('button', { name: 'Güncelle' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Kaydet' })).not.toBeInTheDocument()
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

  it('grubu yazılı bir ders varsa Grup sütunu görünür', async () => {
    const elective = { ...plan.courses[0], code: 'BSM102', name: 'Veri Yapıları', groupName: "İME'ye gidenler" }
    renderPage({ ...plan, courses: [...plan.courses, elective] })
    await screen.findByDisplayValue('BSM102')
    expect(screen.getByRole('columnheader', { name: 'Grup' })).toBeInTheDocument()
    expect(screen.getByDisplayValue("İME'ye gidenler")).toBeInTheDocument()
  })
})
