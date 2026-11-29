// PlansPage testleri: düğmeler ("Excel'den İçeri Aktar", dışarı aktarma yok) ve kaydırınca sabit kalan başlık.
import { render, screen } from '@testing-library/react'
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
    { semester: 1, groupName: null, code: 'BSM101', name: 'Programlama', compulsory: true, language: 'TR',
      theoryHours: 3, practiceHours: 0, credit: 3, ects: 5, content: 'Değişkenler\nDöngüler' },
  ],
}

function renderPage() {
  vi.stubGlobal('fetch', vi.fn().mockImplementation((path: string) => {
    const body = path === '/api/plans' ? [{ ...plan, courseCount: 1 }] : plan
    return Promise.resolve(new Response(JSON.stringify(body)))
  }))
  render(
    <ActiveYearContext.Provider value={{ activeYear: null, setActiveYear: vi.fn() }}>
      <PlansPage />
    </ActiveYearContext.Provider>,
  )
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

  it('sütun başlıkları kaydırınca sabit kalır', async () => {
    renderPage()
    await screen.findByDisplayValue('BSM101')
    expect(screen.getByRole('table')).toHaveClass('MuiTable-stickyHeader')
  })
})
