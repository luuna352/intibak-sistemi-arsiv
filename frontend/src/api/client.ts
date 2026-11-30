// Backend'e istek atan tek yardımcı fonksiyon. Bütün sayfalar bunu kullanır; böylece CSRF token'ı ve hata
// mesajlarının okunması tek yerde yapılır.

/** Backend'in döndürdüğü hata: HTTP durum kodu + ekranda gösterilecek Türkçe mesaj. */
export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// Spring Security'nin yazdığı XSRF-TOKEN cookie'sini okur. GET dışındaki isteklerde header olarak geri gönderilir;
// başka bir site bu cookie'yi okuyamadığı için header'ı da koyamaz (CSRF koruması).
function csrfToken(): string | undefined {
  const cookie = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='))
  return cookie ? decodeURIComponent(cookie.substring('XSRF-TOKEN='.length)) : undefined
}

/**
 * 4.3: oturum düştüğünde (sunucu yeniden başlatıldı ya da oturum süresi doldu) yayılan olay. AuthProvider yakalar ve
 * sayfanın üstünde yeniden giriş penceresi açar; ekrandaki bilgiler silinmez.
 */
export const SESSION_LOST_EVENT = 'intibak:session-lost'

export const OFFLINE_MESSAGE =
  'Sunucuya ulaşılamıyor. Bağlantınızı ya da sunucunun açık olduğunu kontrol edip tekrar deneyin; ekrandaki bilgiler' +
  ' silinmedi.'

export const SESSION_LOST_MESSAGE =
  'Oturumunuz kapanmış, işlem yapılmadı. Yeniden giriş yapınca tekrar deneyin; ekrandaki bilgiler silinmedi.'

// Sunucu kapalıysa fetch hata fırlatır (ya da araya giren sunucu 502/503/504 döner): Türkçe, ne yapılacağını söyleyen
// bir mesaja çevrilir.
async function send(path: string, init: RequestInit): Promise<Response> {
  let res: Response
  try {
    res = await fetch(path, init)
  } catch {
    throw new ApiError(0, OFFLINE_MESSAGE)
  }
  if (res.status === 502 || res.status === 503 || res.status === 504) throw new ApiError(res.status, OFFLINE_MESSAGE)
  return res
}

type Options = { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown }

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const method = options.method ?? 'GET'
  const headers: Record<string, string> = {}
  // Dosya yüklemede (FormData) Content-Type yazılmaz: tarayıcı 'multipart/form-data; boundary=...' değerini kendisi koyar.
  const isForm = options.body instanceof FormData
  if (options.body !== undefined && !isForm) headers['Content-Type'] = 'application/json'
  if (method !== 'GET') {
    const token = csrfToken()
    if (token) headers['X-XSRF-TOKEN'] = token
  }

  // credentials: 'same-origin' -> session cookie'si (JSESSIONID) her istekle gönderilir.
  const res = await send(path, {
    method,
    headers,
    body: options.body === undefined ? undefined : isForm ? (options.body as FormData) : JSON.stringify(options.body),
    credentials: 'same-origin',
  })

  if (!res.ok) throw await errorOf(path, res)
  // 204 No Content: gövde yok.
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

// Backend hataları ProblemDetail JSON'u döner: { "detail": "Şifre hatalı." ... }. Gövde JSON değilse genel mesaj.
// Giriş işlemleri dışındaki bir istek 401 alırsa oturum düşmüştür: yeniden giriş penceresi açılsın diye olay yayılır.
async function errorOf(path: string, res: Response): Promise<ApiError> {
  if (res.status === 401 && !path.startsWith('/api/auth/')) {
    window.dispatchEvent(new Event(SESSION_LOST_EVENT))
    return new ApiError(401, SESSION_LOST_MESSAGE)
  }
  let message = `İstek başarısız (HTTP ${res.status})`
  try {
    const problem = (await res.json()) as { detail?: string }
    if (problem.detail) message = problem.detail
  } catch {
    // Gövde JSON değilse varsayılan mesaj kalır.
  }
  return new ApiError(res.status, message)
}

/**
 * Content-Disposition başlığından dosya adı. Türkçe harfli adlar "filename*=UTF-8''Intibak%20-%20..." biçiminde
 * gelir (RFC 5987); yoksa düz "filename=..." okunur.
 */
export function fileNameOf(header: string | null): string | null {
  if (!header) return null
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(header)
  if (encoded) return decodeURIComponent(encoded[1])
  const plain = /filename="?([^";]+)"?/i.exec(header)
  return plain ? plain[1] : null
}

/**
 * Dosya döndüren POST isteği (Word çıktısı): gelen dosya tarayıcıya "indir" olarak verilir. POST olduğu için CSRF
 * token'ı eklenir (istek kaydın durumunu da değiştirir).
 */
export async function downloadPost(path: string, fallbackName: string): Promise<void> {
  const headers: Record<string, string> = {}
  const token = csrfToken()
  if (token) headers['X-XSRF-TOKEN'] = token
  const res = await send(path, { method: 'POST', headers, credentials: 'same-origin' })
  if (!res.ok) throw await errorOf(path, res)
  const url = URL.createObjectURL(await res.blob())
  // Görünmeyen bir bağlantı oluşturulup tıklanır: tarayıcı dosyayı indirir.
  const link = document.createElement('a')
  link.href = url
  link.download = fileNameOf(res.headers.get('Content-Disposition')) ?? fallbackName
  link.click()
  URL.revokeObjectURL(url)
}
