// ActiveYearPage testleri: Enter ile kaydetme, hatalı yılda isteğin gitmemesi, düğmenin adı (test planı AY-15).
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithRouter } from '../test/renderWithRouter'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ActiveYearPage from './ActiveYearPage'
import { ActiveYearContext, type ActiveYear } from '../settings/activeYear'

const year = (startYear: number): ActiveYear => ({
  startYear, label: `${startYear}-${startYear + 1}`, updatedByName: null, updatedAt: null, classPlans: [],
})

function renderPage(activeYear: ActiveYear | null = year(2026)) {
  const setActiveYear = vi.fn()
  // Sahte backend: PUT gövdesindeki yılı kaydedilmiş gibi geri döner.
  const fetch = vi.fn().mockImplementation((_path: string, init: RequestInit) => {
    const { startYear } = JSON.parse(init.body as string) as { startYear: number }
    return Promise.resolve(new Response(JSON.stringify(year(startYear))))
  })
  vi.stubGlobal('fetch', fetch)
  renderWithRouter(
    <ActiveYearContext.Provider value={{ activeYear, setActiveYear }}>
      <ActiveYearPage />
    </ActiveYearContext.Provider>,
  )
  return { fetch, setActiveYear }
}

afterEach(() => vi.unstubAllGlobals())

describe('ActiveYearPage', () => {
  it('Enter ile kaydeder', async () => {
    const { fetch, setActiveYear } = renderPage()
    const field = screen.getByLabelText('İlk yıl')
    await userEvent.clear(field)
    await userEvent.type(field, '2027{Enter}')

    expect(fetch).toHaveBeenCalledTimes(1)
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ startYear: 2027 })
    expect(await screen.findByText('Aktif yıl 2027-2028 olarak kaydedildi.')).toBeInTheDocument()
    expect(setActiveYear).toHaveBeenCalledWith(year(2027))
  })

  it('hatalı yılda Enter istek göndermez; düğme açık kalır, üstte özet çıkar (0.5)', async () => {
    const { fetch } = renderPage()
    const field = screen.getByLabelText('İlk yıl')
    await userEvent.clear(field)
    await userEvent.type(field, '2026.5')
    // Yazarken kutu kırmızı ve açıklaması altında; özet henüz yok.
    expect(screen.getByText('Tam sayı olmalı')).toBeInTheDocument()
    expect(screen.queryByText('Kaydedilmedi. Şunları düzeltin:')).not.toBeInTheDocument()

    await userEvent.type(field, '{Enter}')
    expect(fetch).not.toHaveBeenCalled()
    expect(screen.getByText('Kaydedilmedi. Şunları düzeltin:')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'İlk yıl: Tam sayı olmalı' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Güncelle' })).toBeEnabled()

    // Özetteki maddeye basınca kutuya gidilir; düzeltince özet kendiliğinden kaybolur.
    await userEvent.click(screen.getByRole('button', { name: 'İlk yıl: Tam sayı olmalı' }))
    expect(field).toHaveFocus()
    await userEvent.clear(field)
    await userEvent.type(field, '2027')
    expect(screen.queryByText('Kaydedilmedi. Şunları düzeltin:')).not.toBeInTheDocument()
  })

  it('yıl yüklenirken boş kutudan "0-1" önizlemesi çıkmaz, düğme pasif kalır', () => {
    renderPage(null)
    expect(screen.queryByText('0-1')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Güncelle' })).toBeDisabled()
    // Kullanıcı henüz yazmadı: kutu kırmızı olmaz.
    expect(screen.queryByText('Yıl girilmeli')).not.toBeInTheDocument()
  })
})
