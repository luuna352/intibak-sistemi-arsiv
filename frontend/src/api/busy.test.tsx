// 4.3: çift tıklama koruması. İş sürerken ikinci çağrı başlamaz; iş bitince (hata olsa da) yeniden çalışır.
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useBusy } from './busy'

describe('useBusy', () => {
  it('iş bitmeden gelen ikinci tıklama yok sayılır', async () => {
    const { result } = renderHook(() => useBusy())
    let finish = () => {}
    const work = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)))
    let first: Promise<void> = Promise.resolve()
    act(() => {
      first = result.current.run(work)
      void result.current.run(work)
    })
    expect(work).toHaveBeenCalledTimes(1)
    expect(result.current.busy).toBe(true)
    await act(async () => {
      finish()
      await first
    })
    expect(result.current.busy).toBe(false)
  })

  it('hata olsa da kilit açılır, sonraki tıklama çalışır', async () => {
    const { result } = renderHook(() => useBusy())
    await act(async () => {
      await result.current.run(() => Promise.reject(new Error('x'))).catch(() => {})
    })
    const work = vi.fn(() => Promise.resolve())
    await act(async () => {
      await result.current.run(work)
    })
    expect(work).toHaveBeenCalledTimes(1)
    expect(result.current.busy).toBe(false)
  })
})
