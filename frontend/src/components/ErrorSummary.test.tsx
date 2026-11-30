// Ortak hata özeti (0.5): sorun yoksa görünmez, maddeye tıklanınca kutuya gidilir, gerekirse önce kutu gösterilir.
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import ErrorSummary from './ErrorSummary'

describe('ErrorSummary', () => {
  it('sorun yoksa hiçbir şey göstermez', () => {
    const { container } = render(<ErrorSummary problems={[]} attempt={1} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('maddeye tıklanınca o kutuya gider; kutusu olmayan madde düz yazıdır', async () => {
    render(
      <>
        <ErrorSummary attempt={1}
          problems={[{ field: 'ad', text: 'Ad: girilmeli' }, { text: 'Aralıklar çakışıyor' }]} />
        <input id="ad" aria-label="Ad" />
      </>,
    )
    expect(screen.getByText('Kaydedilmedi. Şunları düzeltin:')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Aralıklar çakışıyor' })).not.toBeInTheDocument()
    expect(screen.getByText('Aralıklar çakışıyor')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Ad: girilmeli' }))
    expect(screen.getByLabelText('Ad')).toHaveFocus()
  })

  it('kutu o an ekranda yoksa önce gösterir, sonra kutuya gider', async () => {
    function Tabs() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <ErrorSummary attempt={1} problems={[{ field: 'kredi', text: 'Kredi: Negatif olamaz', reveal: () => setOpen(true) }]} />
          {open && <input id="kredi" aria-label="Kredi" />}
        </>
      )
    }
    render(<Tabs />)
    await userEvent.click(screen.getByRole('button', { name: 'Kredi: Negatif olamaz' }))
    await screen.findByLabelText('Kredi')
    await vi.waitFor(() => expect(screen.getByLabelText('Kredi')).toHaveFocus())
  })
})
