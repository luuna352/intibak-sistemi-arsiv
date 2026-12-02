// PlanCourseRow testleri: ders kodu yazılırken büyük harfe çevrilir (FE-C-18); yarıyıl sadece sekmenin sınıfının
// yarıyıllarından seçilir (FE-C-19); içerik sadece gösterilir, düzenlenmez.
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import PlanCourseRow from './PlanCourseRow'
import type { EditRow } from './planRow'

const empty: EditRow = {
  key: 1, semester: '1', groupName: '', code: '', name: 'Ders', zs: 'Z', language: 'TR',
  theory: '', practice: '', credit: '3', ects: '5', content: '', electiveType: '',
}

function Harness({ semesters = ['1', '2'], content = '', pool = false }:
  { semesters?: string[]; content?: string; pool?: boolean }) {
  const [row, setRow] = useState<EditRow>(
    pool ? { ...empty, content, semester: '', electiveType: 'TEKNIK' } : { ...empty, content })
  const [open, setOpen] = useState(false)
  return (
    <Table>
      <TableBody>
        <PlanCourseRow row={row} semesters={semesters} showGroup open={open} onToggle={() => setOpen(!open)} onDelete={vi.fn()}
          onChange={(_, field, value) => setRow((r) => ({ ...r, [field]: value }))} />
      </TableBody>
    </Table>
  )
}

describe('PlanCourseRow', () => {
  it('kodu Türkçe büyük harfe çevirir (isg → İSG)', async () => {
    render(<Harness />)
    await userEvent.type(screen.getByPlaceholderText('kod yok'), 'isg101 bsm')
    expect(screen.getByPlaceholderText('kod yok')).toHaveValue('İSG101 BSM')
  })

  it('kodun ortasına harf yazılınca imleç orada kalır (A13)', async () => {
    render(<Harness />)
    const code = screen.getByPlaceholderText('kod yok') as HTMLInputElement
    await userEvent.type(code, 'BSM101')
    await userEvent.type(code, 'ab', { initialSelectionStart: 3, initialSelectionEnd: 3 })
    expect(code).toHaveValue('BSMAB101')
    expect(code.selectionStart).toBe(5)
    expect(code.selectionEnd).toBe(5)
  })

  it('yarıyıl listesinde sadece verilen yarıyıllar var', async () => {
    render(<Harness semesters={['3', '4']} />)
    await userEvent.click(screen.getAllByRole('combobox')[0])
    const options = within(screen.getByRole('listbox')).getAllByRole('option').map((o) => o.textContent)
    expect(options).toEqual(['3', '4'])
  })

  it('içerik sütunu yok; soldaki ok konuları dersin altında açar ve kapatır, düzenleme kutusu yok', async () => {
    render(<Harness content={'Diziler\nAğaçlar'} />)
    expect(screen.queryByText(/konu$/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Göster|Gizle/ })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Konuları aç' }))
    expect(screen.getByText('Ağaçlar')).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: /Konular/ })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Konuları kapat' }))
    expect(screen.queryByText('Ağaçlar')).not.toBeInTheDocument()
  })

  it('içeriği olmayan ders açılınca "İçerik girilmemiş." yazar', async () => {
    render(<Harness />)
    await userEvent.click(screen.getByRole('button', { name: 'Konuları aç' }))
    expect(screen.getByText('İçerik girilmemiş.')).toBeInTheDocument()
  })

  it('negatif ya da iki ondalıklı sayı anında kırmızı olur', async () => {
    render(<Harness />)
    const [theory] = screen.getAllByRole('textbox').filter((t) => t.getAttribute('aria-label') === 'T')
    await userEvent.type(theory, '-1')
    expect(theory).toHaveAttribute('aria-invalid', 'true')
    expect(theory).toHaveAttribute('title', 'Negatif olamaz')
  })

  it('seçmeli havuzu dersinde yarıyıl yerine tür (Teknik / Sosyal) seçilir', async () => {
    render(<Harness semesters={['']} pool />)
    await userEvent.click(screen.getByRole('combobox', { name: 'Seçmeli türü' }))
    const options = within(screen.getByRole('listbox')).getAllByRole('option').map((o) => o.textContent)
    expect(options).toEqual(['Teknik', 'Sosyal'])
  })
})
