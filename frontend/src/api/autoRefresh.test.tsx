// 4.2: sayfa yenilemeden güncelleme için ortak kanca. 30 saniyede bir ve sekmeye dönünce çağrılır; kapalıyken hiç.
import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AUTO_REFRESH_MS, keepIfSame, useAutoRefresh } from './autoRefresh'

describe('useAutoRefresh', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('30 saniyede bir ve pencereye dönünce çağrılır; sayfadan çıkınca durur', () => {
    const refresh = vi.fn()
    const { unmount } = renderHook(() => useAutoRefresh(refresh))
    expect(refresh).not.toHaveBeenCalled()
    vi.advanceTimersByTime(AUTO_REFRESH_MS)
    expect(refresh).toHaveBeenCalledTimes(1)
    window.dispatchEvent(new Event('focus'))
    expect(refresh).toHaveBeenCalledTimes(2)
    unmount()
    vi.advanceTimersByTime(AUTO_REFRESH_MS * 3)
    window.dispatchEvent(new Event('focus'))
    expect(refresh).toHaveBeenCalledTimes(2)
  })

  it('kapalıyken (örn. kaydedilmemiş değişiklik varken) çağrılmaz', () => {
    const refresh = vi.fn()
    const { rerender } = renderHook(({ on }) => useAutoRefresh(refresh, on), { initialProps: { on: false } })
    vi.advanceTimersByTime(AUTO_REFRESH_MS * 2)
    window.dispatchEvent(new Event('focus'))
    expect(refresh).not.toHaveBeenCalled()
    rerender({ on: true })
    vi.advanceTimersByTime(AUTO_REFRESH_MS)
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('fonksiyonun en son hali çağrılır', () => {
    const first = vi.fn()
    const second = vi.fn()
    const { rerender } = renderHook(({ fn }) => useAutoRefresh(fn), { initialProps: { fn: first } })
    rerender({ fn: second })
    vi.advanceTimersByTime(AUTO_REFRESH_MS)
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)
  })
})

describe('keepIfSame', () => {
  it('veri aynıysa eski nesne kalır, farklıysa yenisi gelir', () => {
    const prev = [{ id: 1, name: 'A' }]
    expect(keepIfSame(prev, [{ id: 1, name: 'A' }])).toBe(prev)
    const next = [{ id: 1, name: 'B' }]
    expect(keepIfSame(prev, next)).toBe(next)
  })
})
