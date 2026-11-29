// PlanCourseRow testleri: ders kodu yazılırken büyük harfe çevrilir (FE-C-18); yarıyıl sadece sekmenin sınıfının
// yarıyıllarından seçilir (FE-C-19).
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
  theory: '', practice: '', credit: '3', ects: '5', content: '',
}

function Harness({ semesters = ['1', '2'] }: { semesters?: string[] }) {
  const [row, setRow] = useState(empty)
  return (
    <Table>
      <TableBody>
        <PlanCourseRow row={row} semesters={semesters} open={false} onToggle={vi.fn()} onEditContent={vi.fn()} onDelete={vi.fn()}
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

  it('yarıyıl listesinde sadece verilen yarıyıllar var', async () => {
    render(<Harness semesters={['3', '4']} />)
    await userEvent.click(screen.getAllByRole('combobox')[0])
    const options = within(screen.getByRole('listbox')).getAllByRole('option').map((o) => o.textContent)
    expect(options).toEqual(['3', '4'])
  })

  it('havuz sekmesinde sadece "Havuz" seçilebilir', async () => {
    render(<Harness semesters={['']} />)
    await userEvent.click(screen.getAllByRole('combobox')[0])
    const options = within(screen.getByRole('listbox')).getAllByRole('option').map((o) => o.textContent)
    expect(options).toEqual(['Havuz'])
  })
})
