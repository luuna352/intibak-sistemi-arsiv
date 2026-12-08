// LoginPage testleri (FE-C-01 / FE-C-02): rol listesi yükleme, boş alan doğrulaması, hata gösterimi ve başarılı giriş.
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthContext, type AuthState } from '../auth/auth'
import LoginPage from './LoginPage'

const ROLES = [
  { role: 'KOMISYON_BASKANI', label: 'Komisyon Başkanı' },
  { role: 'UYE_1', label: 'Üye 1' },
  { role: 'SEKRETER', label: 'Sekreter' },
]

function renderLogin(loginImpl = vi.fn().mockResolvedValue(undefined), rolesOk = true) {
  const fetch = vi.fn().mockImplementation(() =>
    rolesOk ? Promise.resolve(new Response(JSON.stringify(ROLES))) : Promise.reject(new Error('network')),
  )
  vi.stubGlobal('fetch', fetch)
  const auth = { login: loginImpl } as unknown as AuthState
  render(
    <AuthContext.Provider value={auth}>
      <LoginPage />
    </AuthContext.Provider>,
  )
  return { login: loginImpl, fetch }
}

afterEach(() => vi.unstubAllGlobals())

describe('LoginPage', () => {
  it('kullanıcı veya parola boşken giriş göndermez ve uyarı gösterir', async () => {
    const { login } = renderLogin()
    await userEvent.click(screen.getByRole('button', { name: 'Giriş yap' }))
    expect(screen.getByText('Kullanıcı ve parola girilmelidir.')).toBeInTheDocument()
    expect(login).not.toHaveBeenCalled()

    await userEvent.type(screen.getByLabelText('Parola'), 'gizli1234')
    await userEvent.click(screen.getByRole('button', { name: 'Giriş yap' }))
    expect(screen.getByText('Kullanıcı ve parola girilmelidir.')).toBeInTheDocument()
    expect(login).not.toHaveBeenCalled()
  })

  it('roller yüklenemezse bağlantı hatası gösterir', async () => {
    renderLogin(vi.fn(), false)
    expect(await screen.findByText("Backend'e ulaşılamadı.")).toBeInTheDocument()
  })

  it('hatalı girişte sunucu mesajını gösterir ve düğmeyi yeniden açar', async () => {
    const login = vi.fn().mockRejectedValue(new Error('Parola hatalı.'))
    renderLogin(login)
    await userEvent.click(screen.getByRole('combobox', { name: 'Kullanıcı' }))
    await userEvent.click(await within(screen.getByRole('listbox')).findByRole('option', { name: 'Üye 1' }))
    await userEvent.type(screen.getByLabelText('Parola'), 'yanlisparola')
    await userEvent.click(screen.getByRole('button', { name: 'Giriş yap' }))

    expect(await screen.findByText('Parola hatalı.')).toBeInTheDocument()
    expect(login).toHaveBeenCalledWith('UYE_1', 'yanlisparola')
    expect(screen.getByRole('button', { name: 'Giriş yap' })).toBeEnabled()
  })

  it('seçilen rol ve parola ile başarılı giriş çağrısı yapar', async () => {
    const login = vi.fn().mockResolvedValue(undefined)
    renderLogin(login)
    await userEvent.click(screen.getByRole('combobox', { name: 'Kullanıcı' }))
    await userEvent.click(await within(screen.getByRole('listbox')).findByRole('option', { name: 'Komisyon Başkanı' }))
    await userEvent.type(screen.getByLabelText('Parola'), 'dogruparola')
    await userEvent.click(screen.getByRole('button', { name: 'Giriş yap' }))

    await waitFor(() => expect(login).toHaveBeenCalledWith('KOMISYON_BASKANI', 'dogruparola'))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
