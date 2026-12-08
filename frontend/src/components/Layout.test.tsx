// 4.1: sol üstteki "İntibak Sistemi" yazısı ve menü düğmesi. Geniş ekranda menü yanda durur ve gizlenebilir; dar
// ekranda kapalı başlar, sayfanın üstünde açılır ve bir sayfa seçilince kapanır (A4).
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Layout from './Layout'

vi.mock('../auth/auth', () => ({
  useAuth: () => ({ user: { displayName: 'Üye 2' }, logout: vi.fn(), notice: null, clearNotice: vi.fn() }),
}))
vi.mock('../settings/activeYear', () => ({
  useActiveYear: () => ({ activeYear: { startYear: 2026, label: '2026-2027' } }),
}))

// Ekran genişliği: dar (telefon) ya da geniş.
function screenWidth(narrow: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: narrow && query.includes('max-width'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    onchange: null,
    dispatchEvent: () => false,
  }))
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="*" element={<Layout><p>Sayfa içeriği</p></Layout>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Layout (4.1)', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('FE-C-03: üst çubukta giriş yapan rolün görünen adı ve aktif eğitim yılı görünür', () => {
    screenWidth(false)
    renderAt('/kayitlar')
    expect(screen.getByText('Üye 2')).toBeInTheDocument()
    expect(screen.getByText('2026-2027')).toBeInTheDocument()
  })

  it('"İntibak Sistemi" yazısı ana sayfaya (İntibak kayıtları) götürür', () => {
    screenWidth(false)
    renderAt('/ayarlar/kullanicilar')
    expect(screen.getByText('İntibak Sistemi').closest('a')).toHaveAttribute('href', '/kayitlar')
  })

  it('geniş ekranda menü açık başlar; düğme gizler, tercih hatırlanır', async () => {
    screenWidth(false)
    const { unmount } = renderAt('/kayitlar')
    expect(screen.getByRole('navigation', { name: 'Menü' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Menüyü gizle' }))
    expect(screen.queryByRole('navigation', { name: 'Menü' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Menüyü göster' })).toHaveAttribute('aria-expanded', 'false')
    unmount()
    // Sayfa yeniden açılınca da kapalı kalır.
    renderAt('/kayitlar')
    expect(screen.queryByRole('navigation', { name: 'Menü' })).not.toBeInTheDocument()
  })

  it('dar ekranda menü kapalı başlar, üstte açılır, bir sayfa seçilince kapanır (A4)', async () => {
    screenWidth(true)
    renderAt('/kayitlar')
    expect(screen.queryByRole('navigation', { name: 'Menü' })).not.toBeInTheDocument()
    expect(screen.getByText('Sayfa içeriği')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Menüyü göster' }))
    expect(screen.getByRole('navigation', { name: 'Menü' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'YENİ İNTİBAK FORMU' }))
    await waitFor(() => expect(screen.queryByRole('navigation', { name: 'Menü' })).not.toBeInTheDocument())
  })
})
