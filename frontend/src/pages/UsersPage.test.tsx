// UsersPage testleri: anında uyarı, hatalıyken hiçbir adın gönderilmemesi, Enter ve Güncelle (KU-15…KU-18).
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithRouter } from '../test/renderWithRouter'
import { afterEach, describe, expect, it, vi } from 'vitest'
import UsersPage from './UsersPage'
import { AuthContext, type AuthState, type User } from '../auth/auth'

const users: User[] = [
  { role: 'KOMISYON_BASKANI', roleLabel: 'Komisyon Başkanı', displayName: 'Komisyon Başkanı', passwordSet: false },
  { role: 'UYE_1', roleLabel: 'Üye 1', displayName: 'Üye 1', passwordSet: true },
  { role: 'UYE_2', roleLabel: 'Üye 2', displayName: 'Üye 2', passwordSet: false },
  { role: 'SEKRETER', roleLabel: 'Sekreter / Admin', displayName: 'Sekreter', passwordSet: true },
]

function renderPage() {
  const refreshMe = vi.fn().mockResolvedValue(undefined)
  // Sahte backend: GET listeyi döner, PUT gövdedeki adı kaydedilmiş gibi geri verir.
  const fetch = vi.fn().mockImplementation((_path: string, init?: RequestInit) => {
    if (init?.method === 'PUT') {
      const { displayName } = JSON.parse(init.body as string) as { displayName: string }
      return Promise.resolve(new Response(JSON.stringify({ ...users[2], displayName })))
    }
    return Promise.resolve(new Response(JSON.stringify(users)))
  })
  vi.stubGlobal('fetch', fetch)
  const auth = { refreshMe } as unknown as AuthState
  renderWithRouter(
    <AuthContext.Provider value={auth}>
      <UsersPage />
    </AuthContext.Provider>,
  )
  const puts = () => fetch.mock.calls.filter(([, init]) => (init as RequestInit | undefined)?.method === 'PUT')
  return { puts, refreshMe }
}

afterEach(() => vi.unstubAllGlobals())

describe('UsersPage', () => {
  it('boş ad anında kırmızı olur; Enter ve Güncelle hiçbir adı göndermez', async () => {
    const { puts } = renderPage()
    const box = await screen.findByDisplayValue('Üye 2')
    await userEvent.clear(box)
    expect(screen.getByText('Görünen ad girilmeli')).toBeInTheDocument()
    // Düğme açık kalır (0.5): basınca ne yapılacağı söylenir.
    expect(screen.getByRole('button', { name: 'Güncelle' })).toBeEnabled()

    // Üye 1 geçerli bir ada değişse de, Üye 2 hatalıyken hiçbiri kaydedilmez (KU-18).
    const first = screen.getByDisplayValue('Üye 1')
    await userEvent.clear(first)
    await userEvent.type(first, 'Dr. Yeni Ad{Enter}')
    expect(puts()).toHaveLength(0)
    expect(screen.getByText('Kaydedilmedi. Şunları düzeltin:')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Üye 2: Görünen ad girilmeli' }))
    expect(box).toHaveFocus()

    await userEvent.click(screen.getByRole('button', { name: 'Güncelle' }))
    expect(puts()).toHaveLength(0)
  })

  it('başka rolün adı anında uyarı verir', async () => {
    renderPage()
    const box = await screen.findByDisplayValue('Üye 2')
    await userEvent.clear(box)
    await userEvent.type(box, 'sekreter')
    expect(screen.getByText('Bu ad başka bir rolde de var')).toBeInTheDocument()
  })

  it('Enter ile kaydeder, adı kırparak gönderir ve sağ üstü tazeler', async () => {
    const { puts, refreshMe } = renderPage()
    const box = await screen.findByDisplayValue('Üye 2')
    await userEvent.clear(box)
    await userEvent.type(box, '  Dr. Öğr. Üyesi Deneme  {Enter}')

    expect(await screen.findByText('Görünen adlar kaydedildi.')).toBeInTheDocument()
    expect(puts()).toHaveLength(1)
    expect(puts()[0][0]).toBe('/api/users/UYE_2/display-name')
    expect(JSON.parse((puts()[0][1] as RequestInit).body as string)).toEqual({ displayName: 'Dr. Öğr. Üyesi Deneme' })
    expect(refreshMe).toHaveBeenCalled()
  })
})
