import { useCallback, useRef, useState } from 'react'

/**
 * 4.3: çift tıklama koruması. run(fn) bir iş bitmeden ikincisini başlatmaz (örn. "Kaydet"e hızlıca iki kez basılınca
 * yeni kayıt iki kez oluşmaz). busy: iş sürerken true; düğmeler bununla pasif yapılır. Ref, aynı anda gelen iki
 * tıklamada da ikincisini durdurur (ekran henüz yeniden çizilmemiş olsa bile).
 */
export function useBusy() {
  const running = useRef(false)
  const [busy, setBusy] = useState(false)
  const run = useCallback(async (work: () => Promise<void>) => {
    if (running.current) return
    running.current = true
    setBusy(true)
    try {
      await work()
    } finally {
      running.current = false
      setBusy(false)
    }
  }, [])
  return { busy, run }
}
