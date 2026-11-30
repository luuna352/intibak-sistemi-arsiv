// 4.3 (E2E-08): oturum düşünce sayfanın üstünde açılan yeniden giriş penceresi.
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import SessionLostDialog from './SessionLostDialog'

const login = vi.fn()
const leave = vi.fn()
let sessionLost = true
vi.mock('../auth/auth', () => ({
  useAuth: () => ({
    user: { role: 'UYE_1', roleLabel: 'Üye 1', displayName: 'Dr. Deneme', passwordSet: true },
    sessionLost,
    login,
    leave,
  }),
}))

afterEach(() => {
  vi.unstubAllGlobals()
  login.mockReset()
  leave.mockReset()
})

describe('SessionLostDialog', () => {
  it('oturum açıkken görünmez', () => {
    sessionLost = false
    render(<SessionLostDialog />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    sessionLost = true
  })

  it('aynı rolle yeniden giriş yapar; giriş ekranına dönmek de mümkün', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })))
    render(<SessionLostDialog />)
    expect(screen.getByRole('dialog', { name: 'Oturum kapandı' })).toHaveTextContent('Üye 1 (Dr. Deneme)')
    expect(screen.getByRole('button', { name: 'Giriş yap' })).toBeDisabled()
    await userEvent.type(screen.getByLabelText('Parola'), 'deneme-parola')
    await userEvent.click(screen.getByRole('button', { name: 'Giriş yap' }))
    expect(login).toHaveBeenCalledWith('UYE_1', 'deneme-parola')

    await userEvent.click(screen.getByRole('button', { name: 'Giriş ekranına dön' }))
    expect(leave).toHaveBeenCalled()
  })

  it('giriş olmazsa sebebini pencerede gösterir', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })))
    login.mockRejectedValue(new Error('Şifre hatalı.'))
    render(<SessionLostDialog />)
    await userEvent.type(screen.getByLabelText('Parola'), 'yanlis')
    await userEvent.click(screen.getByRole('button', { name: 'Giriş yap' }))
    expect(await screen.findByText('Şifre hatalı.')).toBeInTheDocument()
  })
})
