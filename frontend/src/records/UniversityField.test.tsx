// "Geldiği üniversite" kutusu (2.4): yazdıkça baş harflere göre öneri, öneri seçme, listede olmayan adı kabul etme.
import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import UniversityField from './UniversityField'

const NAMES = ['ONDOKUZ MAYIS ÜNİVERSİTESİ (SAMSUN)', 'ORDU ÜNİVERSİTESİ', 'OSTİM TEKNİK ÜNİVERSİTESİ (ANKARA)',
  'YALOVA ÜNİVERSİTESİ']

function Form() {
  const [value, setValue] = useState('')
  return (
    <>
      <UniversityField id="uni" value={value} names={NAMES} onChange={setValue} onBlur={() => {}} error={false}
        helperText={null} disabled={false} />
      <output data-testid="saved">{value}</output>
    </>
  )
}

const options = () => screen.queryAllByRole('option').map((o) => o.textContent)

describe('UniversityField', () => {
  it('boşken öneri yok; "o" O ile, "on" ON ile başlayanları önerir; seçilen ad kutuya yazılır', async () => {
    render(<Form />)
    const box = screen.getByRole('combobox', { name: 'Geldiği üniversite' })
    await userEvent.click(box)
    expect(options()).toEqual([])

    await userEvent.type(box, 'o')
    expect(options()).toEqual(NAMES.slice(0, 3))
    await userEvent.type(box, 'n')
    expect(options()).toEqual(['ONDOKUZ MAYIS ÜNİVERSİTESİ (SAMSUN)'])

    await userEvent.click(screen.getByRole('option', { name: 'ONDOKUZ MAYIS ÜNİVERSİTESİ (SAMSUN)' }))
    expect(box).toHaveValue('ONDOKUZ MAYIS ÜNİVERSİTESİ (SAMSUN)')
    expect(screen.getByTestId('saved')).toHaveTextContent('ONDOKUZ MAYIS ÜNİVERSİTESİ (SAMSUN)')
  })

  it('listede olmayan ad yazıldığı gibi kalır; Enter ve kutudan çıkış onu değiştirmez', async () => {
    render(<Form />)
    const box = screen.getByRole('combobox', { name: 'Geldiği üniversite' })
    await userEvent.type(box, 'Ondokuz Mayıs Üniversitesi Samsun Kampüsü')
    expect(options()).toEqual([])
    await userEvent.type(box, '{Enter}')
    await userEvent.tab()
    expect(box).toHaveValue('Ondokuz Mayıs Üniversitesi Samsun Kampüsü')
    expect(screen.getByTestId('saved')).toHaveTextContent('Ondokuz Mayıs Üniversitesi Samsun Kampüsü')
  })

  it('öneri varken de yazılan ad seçilmeden kabul edilir', async () => {
    render(<Form />)
    const box = screen.getByRole('combobox', { name: 'Geldiği üniversite' })
    await userEvent.type(box, 'Ordu')
    expect(options()).toEqual(['ORDU ÜNİVERSİTESİ'])
    await userEvent.tab()
    expect(box).toHaveValue('Ordu')
    expect(screen.getByTestId('saved')).toHaveTextContent('Ordu')
  })
})
