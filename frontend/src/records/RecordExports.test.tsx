// RecordExports testleri: kaydın Word çıktıları listelenir, indirme bağlantısı doğru adrese gider, arşivden silinir.
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import RecordExports from './RecordExports'

const SAMPLE = [
  {
    id: 9,
    version: 2,
    fileName: 'Intibak - Deneme.docx',
    sizeBytes: 40960,
    createdByName: 'Üye 1',
    createdAt: '2026-11-25T10:00:00Z',
  },
]

function fakeBackend(body: unknown) {
  const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status: 200 }))
  vi.stubGlobal('fetch', fetch)
  return fetch
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('RecordExports', () => {
  it('çıktı yoksa bunu söyler', async () => {
    fakeBackend([])
    render(<RecordExports recordId={4} refreshKey={0} changedSinceExport={false} />)
    expect(await screen.findByText('Henüz Word çıktısı alınmadı.')).toBeInTheDocument()
  })

  it('çıktıları indirme bağlantısıyla listeler ve kayıt sonradan değiştiyse uyarır', async () => {
    const fetch = fakeBackend(SAMPLE)
    render(<RecordExports recordId={4} refreshKey={0} changedSinceExport />)
    const link = await screen.findByRole('link', { name: /2\. çıktı: Intibak - Deneme\.docx/ })
    expect(link).toHaveAttribute('href', '/api/records/4/exports/9/file')
    expect(fetch).toHaveBeenCalledWith('/api/records/4/exports', expect.anything())
    expect(screen.getByText(/son Word çıktısından sonra değiştirildi/)).toBeInTheDocument()
  })

  it('onay verilince çıktıyı DELETE ile siler ve listeden kaldırır', async () => {
    const user = userEvent.setup()
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(SAMPLE), { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetch)
    vi.spyOn(window, 'confirm').mockReturnValue(true)

    render(<RecordExports recordId={4} refreshKey={0} changedSinceExport={false} />)
    const deleteBtn = await screen.findByRole('button', { name: 'Sil' })
    await user.click(deleteBtn)

    await waitFor(() => expect(screen.getByText('Henüz Word çıktısı alınmadı.')).toBeInTheDocument())
    expect(fetch).toHaveBeenLastCalledWith('/api/records/4/exports/9', expect.objectContaining({ method: 'DELETE' }))
  })

  it('onay iptal edilirse silme isteği göndermez', async () => {
    const user = userEvent.setup()
    const fetch = fakeBackend(SAMPLE)
    vi.spyOn(window, 'confirm').mockReturnValue(false)

    render(<RecordExports recordId={4} refreshKey={0} changedSinceExport={false} />)
    const deleteBtn = await screen.findByRole('button', { name: 'Sil' })
    await user.click(deleteBtn)

    expect(fetch).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('link', { name: /2\. çıktı/ })).toBeInTheDocument()
  })

  it('silme hata verirse mesajı gösterir ve öğeyi listede tutar', async () => {
    const user = userEvent.setup()
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(SAMPLE), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ detail: 'Kayıt kilitli.' }), { status: 400 }))
    vi.stubGlobal('fetch', fetch)
    vi.spyOn(window, 'confirm').mockReturnValue(true)

    render(<RecordExports recordId={4} refreshKey={0} changedSinceExport={false} />)
    await user.click(await screen.findByRole('button', { name: 'Sil' }))

    expect(await screen.findByText('Kayıt kilitli.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /2\. çıktı/ })).toBeInTheDocument()
  })

  it('kayıt kilitliyse Sil düğmesi pasif olur', async () => {
    fakeBackend(SAMPLE)
    render(<RecordExports recordId={4} refreshKey={0} changedSinceExport={false} disabled />)
    expect(await screen.findByRole('button', { name: 'Sil' })).toBeDisabled()
  })
})
