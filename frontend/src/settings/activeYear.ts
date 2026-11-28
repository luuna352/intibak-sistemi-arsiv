import { createContext, useContext } from 'react'

// Backend'deki ActiveYearService.ActiveYear ile aynı alanlar.
export type ActiveYear = {
  startYear: number
  label: string
  updatedByName: string | null
  updatedAt: string | null
  classPlans: ClassPlan[]
}

/**
 * Bir sınıfın öğrencilerinin başlama yılı ve kullanacağı plan. planYear o yılın planı ("2025-2026"); planLabel
 * sistemde gerçekten olan plan (o yılınki yoksa en yakın eski plan). Hiç plan yoksa planId ve planLabel null.
 */
export type ClassPlan = {
  classLevel: number
  startYear: number
  planYear: string
  planId: number | null
  planLabel: string | null
}

// Backend'deki ActiveYearService.MIN_YEAR / MAX_YEAR ile aynı aralık.
export const MIN_YEAR = 2000
export const MAX_YEAR = 2100

/**
 * "İlk yıl" kutusundaki metnin hatası; geçerliyse null. Yazarken anında gösterilir. Sunucu aynı kontrolü yine yapar,
 * bu sadece kullanıcıya kolaylıktır.
 */
export function yearError(text: string): string | null {
  const value = text.trim()
  if (value === '') return 'Yıl girilmeli'
  // Eksi işaretli tam sayı da tam sayıdır; onun sorunu aralıktır.
  if (!/^-?\d+$/.test(value)) return 'Tam sayı olmalı'
  const year = Number(value)
  if (year < MIN_YEAR || year > MAX_YEAR) return `${MIN_YEAR} ile ${MAX_YEAR} arasında olmalı`
  return null
}

/** Aktif yıl bilgisini (üst çubuk + ayar sayfası) paylaşan context. */
export type ActiveYearState = {
  activeYear: ActiveYear | null
  // Ayar sayfası kaydedince yeni değeri buraya verir; üst çubuk da hemen güncellenir.
  setActiveYear: (year: ActiveYear) => void
}

export const ActiveYearContext = createContext<ActiveYearState | null>(null)

export function useActiveYear(): ActiveYearState {
  const value = useContext(ActiveYearContext)
  if (!value) throw new Error('useActiveYear, ActiveYearProvider içinde kullanılmalı')
  return value
}
