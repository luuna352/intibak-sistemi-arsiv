// Kaydedilmemiş değişiklik uyarısı (A9): başka sayfaya geçerken, çıkış yaparken ve sayfa kapatılırken sorulur.
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { Link } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { renderWithRouter } from '../test/renderWithRouter'
import { confirmLeave, UNSAVED_WARNING, useUnsavedChanges } from './unsaved'

// Bir kutusu olan ekran: yazınca kaydedilmemiş değişiklik olur; "Kaydet ve listeye dön" kaydedip hemen başka
// sayfaya geçer (kayıt formunun yeni kayıttan sonra kaydın adresine geçmesi gibi).
function Screen() {
  const [text, setText] = useState('')
  const [saved, setSaved] = useState('')
  const { markSaved } = useUnsavedChanges(text !== saved)
  return (
    <>
      <input aria-label="Ad" value={text} onChange={(e) => setText(e.target.value)} />
      <Link to="/liste">Menü: Liste</Link>
      <Link to="/?sekme=2">Aynı sayfa, başka sekme</Link>
      <SaveAndGo onSave={() => { markSaved(); setSaved(text) }} />
    </>
  )
}
function SaveAndGo({ onSave }: { onSave: () => void }) {
  return (
    <Link to="/liste" onClick={onSave}>
      Kaydet ve listeye dön
    </Link>
  )
}

const render = () => renderWithRouter(<Screen />, '/', [{ path: '/liste', element: <p>Liste sayfası</p> }])

describe('useUnsavedChanges (A9)', () => {
  it('değişiklik yokken sormadan geçer', async () => {
    const confirm = vi.spyOn(window, 'confirm')
    render()
    await userEvent.click(screen.getByText('Menü: Liste'))
    expect(confirm).not.toHaveBeenCalled()
    expect(screen.getByText('Liste sayfası')).toBeInTheDocument()
  })

  it('değişiklik varken menüden geçmeden sorar; "İptal"de sayfa ve yazılan yerinde kalır', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    render()
    await userEvent.type(screen.getByLabelText('Ad'), 'Deneme')
    await userEvent.click(screen.getByText('Menü: Liste'))
    expect(confirm).toHaveBeenCalledWith(UNSAVED_WARNING)
    expect(screen.queryByText('Liste sayfası')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Ad')).toHaveValue('Deneme')
  })

  it('"Tamam"da geçer', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    render()
    await userEvent.type(screen.getByLabelText('Ad'), 'Deneme')
    await userEvent.click(screen.getByText('Menü: Liste'))
    expect(screen.getByText('Liste sayfası')).toBeInTheDocument()
  })

  it('aynı sayfada adresin sorgu kısmı değişince sormaz', async () => {
    const confirm = vi.spyOn(window, 'confirm')
    const { router } = render()
    await userEvent.type(screen.getByLabelText('Ad'), 'Deneme')
    await userEvent.click(screen.getByText('Aynı sayfa, başka sekme'))
    expect(confirm).not.toHaveBeenCalled()
    expect(router.state.location.search).toBe('?sekme=2')
  })

  it('kaydedip hemen başka sayfaya geçince sormaz', async () => {
    const confirm = vi.spyOn(window, 'confirm')
    render()
    await userEvent.type(screen.getByLabelText('Ad'), 'Deneme')
    await userEvent.click(screen.getByText('Kaydet ve listeye dön'))
    expect(confirm).not.toHaveBeenCalled()
    expect(screen.getByText('Liste sayfası')).toBeInTheDocument()
  })

  it('çıkış yapmadan önce sorar (confirmLeave); değişiklik yokken sormaz', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    render()
    expect(confirmLeave()).toBe(true)
    expect(confirm).not.toHaveBeenCalled()

    await userEvent.type(screen.getByLabelText('Ad'), 'Deneme')
    expect(confirmLeave()).toBe(false)
    expect(confirm).toHaveBeenCalledWith(UNSAVED_WARNING)
  })

  it('sayfa yenilenip kapatılırken tarayıcıya sordurur', async () => {
    render()
    const before = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(before)
    expect(before.defaultPrevented).toBe(false)

    await userEvent.type(screen.getByLabelText('Ad'), 'Deneme')
    const after = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(after)
    expect(after.defaultPrevented).toBe(true)
  })
})
