// PlanCourseRow testleri: ders kodu yazılırken büyük harfe çevrilir (FE-C-18).
import { render, screen } from '@testing-library/react'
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

function Harness() {
  const [row, setRow] = useState(empty)
  return (
    <Table>
      <TableBody>
        <PlanCourseRow row={row} open={false} onToggle={vi.fn()} onEditContent={vi.fn()} onDelete={vi.fn()}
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
})
