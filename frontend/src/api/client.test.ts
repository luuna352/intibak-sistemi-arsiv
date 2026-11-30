// api() testleri: CSRF header'ı, JSON gövde ve backend hata mesajının okunması. fetch sahte (vi.fn) olduğu için
// backend çalışmadan test edilir.
import { describe, expect, it, vi } from 'vitest'
import { api, ApiError, fileNameOf, OFFLINE_MESSAGE, SESSION_LOST_EVENT, SESSION_LOST_MESSAGE } from './client'

function fakeFetch(status: number, body?: unknown) {
  const fetch = vi.fn().mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
  vi.stubGlobal('fetch', fetch)
  return fetch
}

describe('api', () => {
  it('sunucuya ulaşılamazsa ne yapılacağını söyleyen Türkçe mesaj verir (4.3)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(api('/api/x')).rejects.toMatchObject({ status: 0, message: OFFLINE_MESSAGE })
    fakeFetch(502)
    await expect(api('/api/x')).rejects.toMatchObject({ message: OFFLINE_MESSAGE })
  })

  it('giriş dışındaki istek 401 alırsa oturum düştü olayı yayılır (4.3)', async () => {
    const lost = vi.fn()
    window.addEventListener(SESSION_LOST_EVENT, lost)
    fakeFetch(401)
    await expect(api('/api/records/1', { method: 'PUT', body: {} })).rejects.toMatchObject({
      status: 401,
      message: SESSION_LOST_MESSAGE,
    })
    expect(lost).toHaveBeenCalledTimes(1)
    // Yanlış şifre (giriş isteği) oturum düşmesi değildir: sunucunun mesajı gösterilir.
    fakeFetch(401, { detail: 'Şifre hatalı.' })
    await expect(api('/api/auth/login', { method: 'POST', body: {} })).rejects.toThrow('Şifre hatalı.')
    expect(lost).toHaveBeenCalledTimes(1)
    window.removeEventListener(SESSION_LOST_EVENT, lost)
  })

  it('GET isteğinde CSRF header\'ı göndermez, JSON cevabı döner', async () => {
    const fetch = fakeFetch(200, { ok: 1 })
    document.cookie = 'XSRF-TOKEN=abc'
    expect(await api('/api/x')).toEqual({ ok: 1 })
    const [, init] = fetch.mock.calls[0]
    expect(init.method).toBe('GET')
    expect(init.headers['X-XSRF-TOKEN']).toBeUndefined()
  })

  it('POST isteğinde cookie\'deki CSRF token\'ını header\'a koyar ve gövdeyi JSON yapar', async () => {
    const fetch = fakeFetch(200, {})
    document.cookie = 'XSRF-TOKEN=t%3D1'
    await api('/api/x', { method: 'POST', body: { a: 1 } })
    const [, init] = fetch.mock.calls[0]
    expect(init.headers['X-XSRF-TOKEN']).toBe('t=1')
    expect(init.headers['Content-Type']).toBe('application/json')
    expect(init.body).toBe('{"a":1}')
  })

  it('dosya yüklemede (FormData) Content-Type yazmaz, tarayıcıya bırakır', async () => {
    const fetch = fakeFetch(200, {})
    await api('/api/x', { method: 'PUT', body: new FormData() })
    expect(fetch.mock.calls[0][1].headers['Content-Type']).toBeUndefined()
  })

  it('hata cevabındaki Türkçe mesajı ApiError olarak fırlatır', async () => {
    fakeFetch(400, { detail: 'TC Kimlik No geçersiz.' })
    const error = await api('/api/x').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(400)
    expect((error as ApiError).message).toBe('TC Kimlik No geçersiz.')
  })

  it('204 cevabında gövde okumaz', async () => {
    fakeFetch(204)
    expect(await api('/api/x', { method: 'POST' })).toBeUndefined()
  })
})

// İndirilen dosyanın adı: backend Türkçe harfli adı RFC 5987 biçiminde (filename*=UTF-8''...) gönderir.
describe('fileNameOf', () => {
  it('UTF-8 kodlu adı çözer', () => {
    const header = "attachment; filename=\"=?UTF-8?Q?x?=\"; filename*=UTF-8''Intibak%20-%20Deneme%20%C3%96%C4%9Frenci.docx"
    expect(fileNameOf(header)).toBe('Intibak - Deneme Öğrenci.docx')
  })

  it('düz adı okur, başlık yoksa boş döner', () => {
    expect(fileNameOf('attachment; filename="intibak.docx"')).toBe('intibak.docx')
    expect(fileNameOf(null)).toBeNull()
  })
})
