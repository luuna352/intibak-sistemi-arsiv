// RecordExports testleri: kaydın Word çıktıları listelenir, indirme bağlantısı doğru adrese gider.
import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import RecordExports from './RecordExports'

function fakeBackend(body: unknown) {
  const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status: 200 }))
  vi.stubGlobal('fetch', fetch)
  return fetch
}

afterEach(() => vi.unstubAllGlobals())

describe('RecordExports', () => {
  it('çıktı yoksa bunu söyler', async () => {
    fakeBackend([])
    render(<RecordExports recordId={4} refreshKey={0} changedSinceExport={false} />)
    expect(await screen.findByText('Henüz Word çıktısı alınmadı.')).toBeInTheDocument()
  })

  it('çıktıları indirme bağlantısıyla listeler ve kayıt sonradan değiştiyse uyarır', async () => {
    const fetch = fakeBackend([
      { id: 9, version: 2, fileName: 'Intibak - Deneme.docx', sizeBytes: 40960, createdByName: 'Üye 1',
        createdAt: '2026-11-25T10:00:00Z' },
    ])
    render(<RecordExports recordId={4} refreshKey={0} changedSinceExport />)
    const link = await screen.findByRole('link', { name: /2\. çıktı: Intibak - Deneme\.docx/ })
    expect(link).toHaveAttribute('href', '/api/records/4/exports/9/file')
    expect(fetch).toHaveBeenCalledWith('/api/records/4/exports', expect.anything())
    expect(screen.getByText(/son Word çıktısından sonra değiştirildi/)).toBeInTheDocument()
  })
})
