// ContentImportDialog bileşen testleri: dosya seçme penceresi açma/kapama, içerik öneri isteği,
// varsayılan seçim/uygulama ve hata gösterimi.
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ContentImportDialog, { type ContentProposal } from './ContentImportDialog'

const PROPOSALS: ContentProposal[] = [
  { code: 'BSM101', name: 'Programlamaya Giriş', content: 'Değişkenler\nKoşullar\nDöngüler\nFonksiyonlar', hasContent: false },
  { code: 'BSM201', name: 'Veri Yapıları', content: 'Diziler\nAğaçlar', hasContent: true },
]

afterEach(() => vi.unstubAllGlobals())

describe('ContentImportDialog', () => {
  it('open=false iken çizilmez; open=true iken açılır ve Vazgeç ile kapanır', async () => {
    const onClose = vi.fn()
    const { rerender } = render(
      <ContentImportDialog planId={11} open={false} onClose={onClose} onApply={vi.fn()} />,
    )
    expect(screen.queryByText('Ders içerik belgesi yükle')).not.toBeInTheDocument()

    rerender(<ContentImportDialog planId={11} open onClose={onClose} onApply={vi.fn()} />)
    expect(screen.getByText('Ders içerik belgesi yükle')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Seçilenleri uygula (0)' })).toBeDisabled()

    await userEvent.click(screen.getByRole('button', { name: 'Vazgeç' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('dosya yüklenince POST isteği atar, içeriği olmayanları seçili getirir ve seçilenleri uygular', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify(PROPOSALS)))
    vi.stubGlobal('fetch', fetch)
    const onApply = vi.fn()
    const onClose = vi.fn()

    render(<ContentImportDialog planId={11} open onClose={onClose} onApply={onApply} />)

    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File(['PK\u0003\u0004'], 'icerikler.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    })
    await userEvent.upload(input, file)

    await waitFor(() =>
      expect(fetch).toHaveBeenCalledWith(
        '/api/plans/11/content-document',
        expect.objectContaining({ method: 'POST', body: expect.any(FormData) }),
      ),
    )

    expect(await screen.findByText('BSM101 Programlamaya Giriş')).toBeInTheDocument()
    expect(screen.getByText(/Değişkenler · Koşullar · Döngüler … \(toplam 4 satır\)/)).toBeInTheDocument()
    expect(screen.getByText('İçeriği var: seçerseniz değişir')).toBeInTheDocument()

    // İçeriği olmayan BSM101 varsayılan seçili, içeriği zaten olan BSM201 seçili değil.
    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes[0]).toBeChecked()
    expect(checkboxes[1]).not.toBeChecked()
    expect(screen.getByRole('button', { name: 'Seçilenleri uygula (1)' })).toBeEnabled()

    // İkinci dersi de seçip uygula.
    await userEvent.click(checkboxes[1])
    await userEvent.click(screen.getByRole('button', { name: 'Seçilenleri uygula (2)' }))

    expect(onApply).toHaveBeenCalledWith(PROPOSALS)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('sunucu hata dönerse hata mesajını gösterir ve uygula düğmesi kapalı kalır', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ detail: 'Belgede yazı bulunamadı.' }), { status: 400 })),
    )

    render(<ContentImportDialog planId={11} open onClose={vi.fn()} onApply={vi.fn()} />)

    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    await userEvent.upload(input, new File(['%PDF-1.7'], 'taranmis.pdf', { type: 'application/pdf' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Belgede yazı bulunamadı.')
    expect(screen.getByRole('button', { name: 'Seçilenleri uygula (0)' })).toBeDisabled()
  })
})
