import { useCallback, useEffect, useId, useRef } from 'react'
import { useBlocker } from 'react-router'

// A9 / 0.5: kaydedilmemiş değişiklik uyarısı, bütün ekranlarda aynı. Değişiklik varken menüden ya da "Listeye dön"
// ile başka sayfaya geçilirse, tarayıcının geri tuşuna basılırsa ya da "Çıkış yap"a basılırsa sorulur. Sayfa
// yenilenir ya da kapatılırsa tarayıcı kendi sorusunu sorar.
export const UNSAVED_WARNING = 'Değişiklikler kaybolacak, emin misiniz?'

// Şu an kaydedilmemiş değişikliği olan ekranlar (Çıkış yap düğmesi buna bakar).
const dirtyScreens = new Set<string>()

/** Kaydedilmemiş değişiklik yoksa ya da kullanıcı onaylarsa true. */
export const confirmLeave = () => dirtyScreens.size === 0 || window.confirm(UNSAVED_WARNING)

/**
 * Ekranın kaydedilmemiş değişikliği varken (dirty) sayfadan çıkmadan önce sorar. markSaved(): kaydedildikten hemen
 * sonra yapılan yönlendirme sorulmasın diye (ekran henüz yeniden çizilmeden dirty eski değerinde kalır).
 */
export function useUnsavedChanges(dirty: boolean) {
  const id = useId()
  const dirtyNow = useRef(dirty)

  useEffect(() => {
    dirtyNow.current = dirty
    if (dirty) dirtyScreens.add(id)
    else dirtyScreens.delete(id)
    return () => {
      dirtyScreens.delete(id)
    }
  }, [dirty, id])

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  // Sadece başka sayfaya geçiş sorulur; aynı sayfada adresin sorgu kısmının değişmesi sorulmaz.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirtyNow.current && currentLocation.pathname !== nextLocation.pathname,
  )
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm(UNSAVED_WARNING)) blocker.proceed()
    else blocker.reset()
  }, [blocker])

  const markSaved = useCallback(() => {
    dirtyNow.current = false
    dirtyScreens.delete(id)
  }, [id])
  return { markSaved }
}
