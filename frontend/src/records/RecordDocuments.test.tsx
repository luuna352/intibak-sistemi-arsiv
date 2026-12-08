// RecordDocuments bileşen testleri: transkript/içerik yuvaları, dosya yükleme ve değiştirme,
// "içerikler transkriptte" ile ayrı içerik belgesini kaldırma ve salt okunur (disabled) mod.
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import RecordDocuments from './RecordDocuments'
import { EMPTY_PENDING, type Documents } from './documents'

const STORED_BOTH: Documents = {
  contentInTranscript: false,
  documents: [
    {
      kind: 'TRANSCRIPT',
      fileName: 'transkript.pdf',
      sizeBytes: 2048,
      uploadedByName: 'Üye 1',
      uploadedAt: '2026-11-23T10:00:00Z',
    },
    {
      kind: 'CONTENT',
      fileName: 'icerikler.pdf',
      sizeBytes: 1_572_864,
      uploadedByName: 'Üye 2',
      uploadedAt: '2026-11-23T11:00:00Z',
    },
  ],
}

const SECTIONS = {
  fileName: 'icerikler.pdf',
  sections: [
    { code: 'FIZ101', heading: 'FIZ101 Fizik I', content: 'Kinematik\nDinamik' },
    { code: null, heading: 'Belgenin başı', content: 'Genel bilgi' },
  ],
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('RecordDocuments', () => {
  it('yeni kayıtta boş transkript ve içerik yuvalarını çizer; seçilen dosyayı beklemeye alır ve bölümleri okur', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify(SECTIONS)))
    vi.stubGlobal('fetch', fetch)
    const onPendingChange = vi.fn()
    const onSections = vi.fn()

    const { container } = render(
      <RecordDocuments
        recordId={null}
        pending={EMPTY_PENDING}
        onPendingChange={onPendingChange}
        onSections={onSections}
        disabled={false}
      />,
    )

    expect(screen.getByText('Transkript')).toBeInTheDocument()
    expect(screen.getByText('Ders içerik belgesi')).toBeInTheDocument()
    expect(screen.getAllByText('Yüklenmedi')).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: 'Yükle' })).toHaveLength(2)

    const inputs = container.querySelectorAll('input[type="file"]')
    const contentFile = new File(['%PDF-1.7'], 'icerik.pdf', { type: 'application/pdf' })
    await userEvent.upload(inputs[1] as HTMLInputElement, contentFile)

    expect(onPendingChange).toHaveBeenCalledWith({
      ...EMPTY_PENDING,
      content: contentFile,
    })
    await waitFor(() => expect(onSections).toHaveBeenCalledWith(SECTIONS.sections))
    expect(await screen.findByText('İçerik kaynağında 2 bölüm, 1 ders başlığı bulundu.')).toBeInTheDocument()
  })

  it('kayıtlı kayıtta yüklü dosyaları, Aç bağlantılarını ve bölüm özetini gösterir; yeni dosya yükleme PUT atar', async () => {
    let current = STORED_BOTH
    const fetch = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      if (url === '/api/records/7/documents' && (!init?.method || init.method === 'GET')) {
        return Promise.resolve(new Response(JSON.stringify(current)))
      }
      if (url === '/api/records/7/documents/sections') {
        return Promise.resolve(new Response(JSON.stringify(SECTIONS)))
      }
      if (url === '/api/records/7/documents/TRANSCRIPT' && init?.method === 'PUT') {
        current = {
          ...current,
          documents: current.documents.map((d) =>
            d.kind === 'TRANSCRIPT' ? { ...d, fileName: 'yeni-transkript.pdf' } : d,
          ),
        }
        return Promise.resolve(new Response(JSON.stringify(current)))
      }
      return Promise.resolve(new Response(JSON.stringify({})))
    })
    vi.stubGlobal('fetch', fetch)
    const onSections = vi.fn()

    const { container } = render(
      <RecordDocuments
        recordId={7}
        pending={EMPTY_PENDING}
        onPendingChange={vi.fn()}
        onSections={onSections}
        disabled={false}
      />,
    )

    expect(await screen.findByText(/transkript\.pdf/)).toBeInTheDocument()
    expect(screen.getByText(/icerikler\.pdf/)).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Değiştir' })).toHaveLength(2)
    const links = screen.getAllByRole('link', { name: 'Aç' })
    expect(links[0]).toHaveAttribute('href', '/api/records/7/documents/TRANSCRIPT/file')
    expect(links[1]).toHaveAttribute('href', '/api/records/7/documents/CONTENT/file')
    await waitFor(() => expect(onSections).toHaveBeenCalledWith(SECTIONS.sections))

    const inputs = container.querySelectorAll('input[type="file"]')
    const replacement = new File(['%PDF-1.7 yeni'], 'yeni-transkript.pdf', { type: 'application/pdf' })
    await userEvent.upload(inputs[0] as HTMLInputElement, replacement)

    expect(await screen.findByText(/yeni-transkript\.pdf/)).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledWith(
      '/api/records/7/documents/TRANSCRIPT',
      expect.objectContaining({ method: 'PUT' }),
    )
  })

  it('içerikler transkriptte işaretlenince ayrı içerik belgesini kaldırmak için onay ister', async () => {
    let current = STORED_BOTH
    const fetch = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      if (url === '/api/records/7/documents/content-in-transcript' && init?.method === 'PUT') {
        current = {
          contentInTranscript: true,
          documents: [STORED_BOTH.documents[0]],
        }
        return Promise.resolve(new Response(JSON.stringify(current)))
      }
      if (url === '/api/records/7/documents') {
        return Promise.resolve(new Response(JSON.stringify(current)))
      }
      if (url === '/api/records/7/documents/sections') {
        return Promise.resolve(new Response(JSON.stringify(SECTIONS)))
      }
      return Promise.resolve(new Response(JSON.stringify({})))
    })
    vi.stubGlobal('fetch', fetch)
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)

    render(
      <RecordDocuments
        recordId={7}
        pending={EMPTY_PENDING}
        onPendingChange={vi.fn()}
        onSections={vi.fn()}
        disabled={false}
      />,
    )

    expect(await screen.findByText(/icerikler\.pdf/)).toBeInTheDocument()
    const checkbox = screen.getByRole('checkbox', { name: /Ders içerikleri transkriptin içinde/ })

    // İlk denemede onay reddedilir: içerik belgesi kalır ve PUT atılmaz.
    await userEvent.click(checkbox)
    expect(confirm).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Ders içerik belgesi')).toBeInTheDocument()
    expect(fetch.mock.calls.some(([u]) => u === '/api/records/7/documents/content-in-transcript')).toBe(false)

    // Onaylanınca ayrı içerik belgesi kaldırılır ve içerik yuvası gizlenir.
    await userEvent.click(checkbox)
    await waitFor(() =>
      expect(fetch).toHaveBeenCalledWith(
        '/api/records/7/documents/content-in-transcript',
        expect.objectContaining({ method: 'PUT', body: JSON.stringify({ value: true }) }),
      ),
    )
    await waitFor(() => expect(screen.queryByText('Ders içerik belgesi')).not.toBeInTheDocument())
  })

  it('yükleme sunucu hatasında hata uyarısı gösterir', async () => {
    const fetch = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      if (url === '/api/records/7/documents') {
        return Promise.resolve(new Response(JSON.stringify({ contentInTranscript: false, documents: [] })))
      }
      if (url === '/api/records/7/documents/TRANSCRIPT' && init?.method === 'PUT') {
        return Promise.resolve(
          new Response(JSON.stringify({ detail: 'Sadece PDF ya da DOCX dosyası yüklenebilir.' }), { status: 400 }),
        )
      }
      return Promise.resolve(new Response(JSON.stringify({})))
    })
    vi.stubGlobal('fetch', fetch)

    const { container } = render(
      <RecordDocuments
        recordId={7}
        pending={EMPTY_PENDING}
        onPendingChange={vi.fn()}
        onSections={vi.fn()}
        disabled={false}
      />,
    )

    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/records/7/documents', expect.anything()))
    const inputs = container.querySelectorAll('input[type="file"]')
    await userEvent.upload(inputs[0] as HTMLInputElement, new File(['bad'], 'sahte.pdf', { type: 'application/pdf' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Sadece PDF ya da DOCX dosyası yüklenebilir.')
  })

  it('disabled (salt okunur) modda yükleme düğmeleri ve onay kutusu kapalı, Aç bağlantısı erişilebilir kalır', async () => {
    const fetch = vi.fn().mockImplementation((url: string) => {
      if (url === '/api/records/7/documents') return Promise.resolve(new Response(JSON.stringify(STORED_BOTH)))
      if (url === '/api/records/7/documents/sections') return Promise.resolve(new Response(JSON.stringify(SECTIONS)))
      return Promise.resolve(new Response(JSON.stringify({})))
    })
    vi.stubGlobal('fetch', fetch)

    render(
      <RecordDocuments
        recordId={7}
        pending={EMPTY_PENDING}
        onPendingChange={vi.fn()}
        onSections={vi.fn()}
        disabled
      />,
    )

    expect(await screen.findByText(/transkript\.pdf/)).toBeInTheDocument()
    for (const button of screen.getAllByRole('button', { name: 'Değiştir' })) {
      expect(button).toBeDisabled()
    }
    expect(screen.getByRole('checkbox', { name: /Ders içerikleri transkriptin içinde/ })).toBeDisabled()
    expect(screen.getAllByRole('link', { name: 'Aç' })).toHaveLength(2)
  })
})
