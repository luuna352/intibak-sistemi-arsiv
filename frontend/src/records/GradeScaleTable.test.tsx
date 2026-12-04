import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import GradeScaleTable from './GradeScaleTable'
import { emptyScaleRow } from './gradeScale'

describe('GradeScaleTable', () => {
  it('tablo boşken Yalova ile aynı düğmesi doldurma işlemini çağırır', () => {
    const onFillYalova = vi.fn()
    render(<GradeScaleTable rows={[emptyScaleRow()]} grades={[]} onChange={vi.fn()} onFillYalova={onFillYalova} />)

    fireEvent.click(screen.getByRole('button', { name: 'Yalova ile aynı' }))
    expect(onFillYalova).toHaveBeenCalledTimes(1)
  })

  it.each([
    { letter: 'AA' },
    { minScore: '0' },
    { maxScore: '100' },
  ])('satırda %o girilmişse doldurma düğmesi kapalıdır', (input) => {
    const onFillYalova = vi.fn()
    render(<GradeScaleTable rows={[{ ...emptyScaleRow(), ...input }]} grades={[]}
      onChange={vi.fn()} onFillYalova={onFillYalova} />)

    expect(screen.getByRole('button', { name: 'Yalova ile aynı' })).toBeDisabled()
    expect(screen.getByTitle('Not tablosunda girilmiş değerler var.')).toBeInTheDocument()
  })
})
