import { useEffect, useRef } from 'react'

// Başka bir kullanıcının (ya da başka sekmenin) yaptığı değişiklik açık sayfalara bu kadar süre içinde gelir.
export const AUTO_REFRESH_MS = 30_000

/**
 * 4.2: sayfa yenilemeden güncelleme. Verilen fonksiyon 30 saniyede bir ve kullanıcı sekmeye / pencereye geri
 * döndüğünde çağrılır. Fonksiyonun en son hali çağrılır (sayfanın o anki durumunu görür); useCallback gerekmez.
 * enabled false iken (örn. kaydedilmemiş değişiklik varken) hiç çağrılmaz.
 */
export function useAutoRefresh(refresh: () => void, enabled = true) {
  const latest = useRef(refresh)
  useEffect(() => {
    latest.current = refresh
  })

  useEffect(() => {
    if (!enabled) return
    const run = () => latest.current()
    const timer = setInterval(run, AUTO_REFRESH_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible') run()
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
    }
  }, [enabled])
}

/**
 * Yeni gelen veri eskisiyle aynıysa eski nesneyi döndürür. Böylece her yenilemede ekran boşuna yeniden çizilmez ve
 * bu veriye bağlı hesaplar baştan çalışmaz.
 */
export function keepIfSame<T>(prev: T, next: T): T {
  return JSON.stringify(prev) === JSON.stringify(next) ? prev : next
}
