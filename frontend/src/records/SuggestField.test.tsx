// Yazdıkça öneren kutu (2.4): "Geldiği üniversite" ve "Fakülte / Bölüm". Baş harflere göre öneri, öneri seçme,
// listede olmayan adı kabul etme.
import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import SuggestField from './SuggestField'
import { suggestDepartments, suggestUniversities } from '../settings/institutions'

const NAMES = ['ONDOKUZ MAYIS ÜNİVERSİTESİ (SAMSUN)', 'ORDU ÜNİVERSİTESİ', 'OSTİM TEKNİK ÜNİVERSİTESİ (ANKARA)',
  'YALOVA ÜNİVERSİTESİ']

const DEPARTMENTS = ['MÜHENDİSLİK FAKÜLTESİ / Bilgisayar Mühendisliği', 'MÜHENDİSLİK FAKÜLTESİ / Endüstri Mühendisliği',
  'YALOVA MESLEK YÜKSEKOKULU / Bilgisayar Programcılığı']

function Form({ label, options, suggest, hint }: {
  label: string
  options: string[]
  suggest: (options: string[], text: string) => string[]
  hint?: (option: string) => string | null
}) {
  const [value, setValue] = useState('')
  return (
    <>
      <SuggestField id="kutu" label={label} value={value} options={options} suggest={suggest} hint={hint}
        onChange={setValue} onBlur={() => {}} error={false} helperText={null} disabled={false} />
      <output data-testid="saved">{value}</output>
    </>
  )
}

const options = () => screen.queryAllByRole('option').map((o) => o.querySelector('p')?.textContent)

describe('SuggestField: Geldiği üniversite', () => {
  const renderUniversity = () =>
    render(<Form label="Geldiği üniversite" options={NAMES} suggest={suggestUniversities} />)

  it('boşken öneri yok; "o" O ile, "on" ON ile başlayanları önerir; seçilen ad kutuya yazılır', async () => {
    renderUniversity()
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
    renderUniversity()
    const box = screen.getByRole('combobox', { name: 'Geldiği üniversite' })
    await userEvent.type(box, 'Ondokuz Mayıs Üniversitesi Samsun Kampüsü')
    expect(options()).toEqual([])
    await userEvent.type(box, '{Enter}')
    await userEvent.tab()
    expect(box).toHaveValue('Ondokuz Mayıs Üniversitesi Samsun Kampüsü')
    expect(screen.getByTestId('saved')).toHaveTextContent('Ondokuz Mayıs Üniversitesi Samsun Kampüsü')
  })

  it('öneri varken de yazılan ad seçilmeden kabul edilir', async () => {
    renderUniversity()
    const box = screen.getByRole('combobox', { name: 'Geldiği üniversite' })
    await userEvent.type(box, 'Ordu')
    expect(options()).toEqual(['ORDU ÜNİVERSİTESİ'])
    await userEvent.tab()
    expect(box).toHaveValue('Ordu')
  })
})

describe('SuggestField: Fakülte / Bölüm', () => {
  it('fakülte ya da bölüm adının baş harflerine göre önerir, düzeyi altında yazar; seçilen yazılır', async () => {
    render(<Form label="Fakülte / Bölüm" options={DEPARTMENTS} suggest={suggestDepartments}
      hint={(o) => (o.startsWith('YALOVA MESLEK') ? 'Ön lisans' : 'Lisans')} />)
    const box = screen.getByRole('combobox', { name: 'Fakülte / Bölüm' })
    await userEvent.type(box, 'müh')
    expect(options()).toEqual(DEPARTMENTS.slice(0, 2))
    await userEvent.clear(box)
    await userEvent.type(box, 'bilg')
    expect(options()).toEqual([DEPARTMENTS[0], DEPARTMENTS[2]])
    expect(screen.getByText('Ön lisans')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('option', { name: /Bilgisayar Mühendisliği/ }))
    expect(box).toHaveValue('MÜHENDİSLİK FAKÜLTESİ / Bilgisayar Mühendisliği')
  })

  it('öneri yoksa yazılan kabul edilir', async () => {
    render(<Form label="Fakülte / Bölüm" options={[]} suggest={suggestDepartments} />)
    const box = screen.getByRole('combobox', { name: 'Fakülte / Bölüm' })
    await userEvent.type(box, 'Engineering Faculty / Computer Engineering')
    await userEvent.tab()
    expect(box).toHaveValue('Engineering Faculty / Computer Engineering')
    expect(screen.getByTestId('saved')).toHaveTextContent('Engineering Faculty / Computer Engineering')
  })
})
