import { useCallback, useState } from 'react'

// 0.5: bütün ekranlarda aynı uyarı yapısı. Hatalı alan anında kırmızı olur ve altında (tablo hücresinde üzerine
// gelince) açıklaması görünür. "Kaydet / Güncelle" hiç kapanmaz: hata varken basılırsa hiçbir şey gönderilmez,
// üstte hataların listesi (ErrorSummary) çıkar. Listedeki bir maddeye tıklanınca o alana gidilir.

/**
 * Özetteki bir madde. field: tıklanınca gidilecek kutunun id'si. reveal: kutu o an ekranda yoksa (ör. başka sekmede)
 * önce onu gösteren iş; kutuya ekran yenilendikten sonra gidilir.
 */
export type Problem = { field?: string; text: string; reveal?: () => void }

/**
 * Kaydetmeden önce kontrol. check(problems) hata yoksa true döner (gönderilebilir); varsa false döner ve özet açılır.
 * Özet bir kez açılınca alanlar düzeltildikçe kendiliğinden kısalır, hepsi düzelince kaybolur.
 */
export function useErrorSummary() {
  // Hatalı kaydetme denemesi sayısı: her denemede özet yeniden görünür yere kaydırılır.
  const [attempt, setAttempt] = useState(0)
  const check = useCallback((problems: Problem[]) => {
    if (problems.length === 0) return true
    setAttempt((a) => a + 1)
    return false
  }, [])
  const reset = useCallback(() => setAttempt(0), [])
  return { tried: attempt > 0, attempt, check, reset }
}

/** Kutuya git: görünür yere kaydır ve imleci içine koy. */
export function goToField(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  el.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
  el.focus()
}
