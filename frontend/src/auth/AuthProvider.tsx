import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { api, ApiError, SESSION_LOST_EVENT } from '../api/client'
import { AuthContext, type Role, type User } from './auth'

type LoginResponse = { user: User; passwordCreated: boolean }

// Görünen ad başka bir oturumda değişirse sağ üstteki ad bu kadar süre içinde güncellenir (milisaniye).
export const ME_REFRESH_MS = 30_000

// Giriş durumunu tutar ve giriş/çıkış işlemlerini yapar. App bileşeninin tamamını sarar.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState<string | null>(null)
  const [sessionLost, setSessionLost] = useState(false)
  // Giriş var mıydı: 401 gelince "hiç giriş yok" ile "oturum düştü" ayrılır.
  const hadUser = useRef(false)
  useEffect(() => {
    hadUser.current = user !== null
  })

  // Giriş yapmış kullanıcıyı backend'e sorar. 401 = giriş yok (hata değil).
  const loadMe = useCallback(async () => {
    try {
      const next = await api<User>('/api/auth/me')
      // Değer aynıysa eski nesne kalır; her yenilemede bütün sayfa baştan çizilmesin.
      setUser((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next))
      setSessionLost(false)
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        // Giriş varken 401: oturum düştü. Kullanıcı giriş ekranına atılmaz (formdaki bilgiler kaybolurdu); sayfanın
        // üstünde yeniden giriş penceresi açılır. İlk açılışta 401 ise giriş yoktur.
        if (hadUser.current) setSessionLost(true)
        else setUser(null)
      } else throw e
    }
  }, [])

  // Sayfa ilk açıldığında: önce CSRF cookie'si alınır (giriş POST'u için gerekli), sonra oturum kontrol edilir.
  // Sayfa yenilense de session cookie'si durduğu için kullanıcı girişte kalır.
  useEffect(() => {
    api<void>('/api/auth/csrf')
      .then(loadMe)
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [loadMe])

  // Giriş varken ad belli aralıkla ve sekmeye dönülünce yeniden okunur: başka bir üye Ayarlar > Kullanıcılar'dan adı
  // değiştirirse sağ üstteki ad sayfa yenilenmeden düzelir. Oturum bu arada düşmüşse (401) giriş ekranına dönülür.
  const loggedIn = user !== null
  useEffect(() => {
    if (!loggedIn) return
    const refresh = () => {
      loadMe().catch(() => {})
    }
    const timer = setInterval(refresh, ME_REFRESH_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
    }
  }, [loggedIn, loadMe])

  // Başka bir istek 401 alınca (client.ts olayı yayar) de pencere açılır.
  useEffect(() => {
    const onLost = () => {
      if (hadUser.current) setSessionLost(true)
    }
    window.addEventListener(SESSION_LOST_EVENT, onLost)
    return () => window.removeEventListener(SESSION_LOST_EVENT, onLost)
  }, [])

  const login = useCallback(async (role: Role, password: string) => {
    const res = await api<LoginResponse>('/api/auth/login', { method: 'POST', body: { role, password } })
    setUser(res.user)
    setSessionLost(false)
    if (res.passwordCreated) setNotice('Yeni şifreniz kaydedildi. Bundan sonra bu şifreyle giriş yapacaksınız.')
  }, [])

  const leave = useCallback(() => {
    setUser(null)
    setSessionLost(false)
    setNotice(null)
    api<void>('/api/auth/csrf').catch(() => {})
  }, [])

  const logout = useCallback(async () => {
    await api<void>('/api/auth/logout', { method: 'POST' })
    setUser(null)
    setSessionLost(false)
    setNotice(null)
    // Çıkışta CSRF cookie'si silinir; bir sonraki giriş için yenisi alınır.
    await api<void>('/api/auth/csrf')
  }, [])

  return (
    <AuthContext.Provider
      value={{ user, loading, notice, clearNotice: () => setNotice(null), login, logout, refreshMe: loadMe, sessionLost, leave }}
    >
      {children}
    </AuthContext.Provider>
  )
}
