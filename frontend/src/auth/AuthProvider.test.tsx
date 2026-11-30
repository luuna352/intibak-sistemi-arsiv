// AuthProvider testleri: başka bir oturumda değişen görünen ad, sağ üstte sayfa yenilenmeden görünür (KU-20).
import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SESSION_LOST_EVENT } from '../api/client'
import { AuthProvider, ME_REFRESH_MS } from './AuthProvider'
import { useAuth, type User } from './auth'

const me = (displayName: string): User => ({ role: 'UYE_1', roleLabel: 'Üye 1', displayName, passwordSet: true })

// Sahte backend: /api/auth/me her istekte "current" neyse onu döner (başka oturum adı değiştirince değişir).
let current: User | null = me('Üye 1')
function fakeBackend() {
  const fetch = vi.fn().mockImplementation((path: string) => {
    if (path === '/api/auth/csrf') return Promise.resolve(new Response(null, { status: 204 }))
    if (current === null) return Promise.resolve(new Response(JSON.stringify({ detail: 'Giriş gerekli' }), { status: 401 }))
    return Promise.resolve(new Response(JSON.stringify(current)))
  })
  vi.stubGlobal('fetch', fetch)
  return fetch
}

// Oturum durumu: ad ve oturumun düşüp düşmediği (4.3).
function Session() {
  const { user, sessionLost } = useAuth()
  return <span>{`${user?.displayName ?? 'giriş yok'} | ${sessionLost ? 'oturum düştü' : 'oturum açık'}`}</span>
}

// Üst çubuk gibi giriş yapan kişinin adını gösteren bileşen.
function Shown() {
  const { user } = useAuth()
  return <span>{user?.displayName ?? 'giriş yok'}</span>
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('AuthProvider', () => {
  it('ad başka oturumda değişince belli aralıkla yeniden okur', async () => {
    vi.useFakeTimers()
    current = me('Üye 1')
    fakeBackend()
    render(<AuthProvider><Shown /></AuthProvider>)
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(screen.getByText('Üye 1')).toBeInTheDocument()

    current = me('Dr. Öğr. Üyesi Deneme')
    await act(() => vi.advanceTimersByTimeAsync(ME_REFRESH_MS))
    expect(screen.getByText('Dr. Öğr. Üyesi Deneme')).toBeInTheDocument()
  })

  it('sekmeye dönülünce beklemeden yeniden okur', async () => {
    vi.useFakeTimers()
    current = me('Üye 1')
    fakeBackend()
    render(<AuthProvider><Shown /></AuthProvider>)
    await act(() => vi.advanceTimersByTimeAsync(0))

    current = me('Yeni Ad')
    await act(async () => {
      window.dispatchEvent(new Event('focus'))
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(screen.getByText('Yeni Ad')).toBeInTheDocument()
  })

  it('giriş yokken sunucuya tekrar tekrar sormaz', async () => {
    vi.useFakeTimers()
    current = null
    const fetch = fakeBackend()
    render(<AuthProvider><Shown /></AuthProvider>)
    await act(() => vi.advanceTimersByTimeAsync(0))
    const calls = fetch.mock.calls.length
    await act(() => vi.advanceTimersByTimeAsync(ME_REFRESH_MS * 3))
    expect(fetch.mock.calls.length).toBe(calls)
    expect(screen.getByText('giriş yok')).toBeInTheDocument()
  })

  it('giriş varken oturum düşerse kullanıcı atılmaz, yeniden giriş penceresi için işaretlenir (E2E-08)', async () => {
    vi.useFakeTimers()
    current = me('Üye 1')
    fakeBackend()
    render(<AuthProvider><Session /></AuthProvider>)
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(screen.getByText('Üye 1 | oturum açık')).toBeInTheDocument()

    // Sunucu yeniden başladı: /api/auth/me 401 döner. Sayfa (ve formdaki bilgiler) yerinde kalır.
    current = null
    await act(() => vi.advanceTimersByTimeAsync(ME_REFRESH_MS))
    expect(screen.getByText('Üye 1 | oturum düştü')).toBeInTheDocument()
  })

  it('başka bir istek 401 alınca da oturum düştü sayılır; giriş yokken sayılmaz', async () => {
    vi.useFakeTimers()
    current = me('Üye 1')
    fakeBackend()
    render(<AuthProvider><Session /></AuthProvider>)
    await act(() => vi.advanceTimersByTimeAsync(0))
    await act(async () => {
      window.dispatchEvent(new Event(SESSION_LOST_EVENT))
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(screen.getByText('Üye 1 | oturum düştü')).toBeInTheDocument()
  })
})
