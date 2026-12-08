import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import GradeScaleTable from './GradeScaleTable'
import { emptyScaleRow, MAX_SCALE_ROWS, scaleProblems, type EditScale } from './gradeScale'

const row = (letter: string, minScore: string, maxScore: string): EditScale => ({
  ...emptyScaleRow(),
  letter,
  minScore,
  maxScore,
})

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

  it('boş satırda hata göstermez', () => {
    const rows = [emptyScaleRow()]
    render(<GradeScaleTable rows={rows} grades={[]} onChange={vi.fn()} />)
    expect(scaleProblems(rows)).toEqual([])
    expect(screen.getByLabelText('Harf')).toHaveAttribute('aria-invalid', 'false')
    expect(screen.getByLabelText('Alt puan')).toHaveAttribute('aria-invalid', 'false')
    expect(screen.getByLabelText('Üst puan')).toHaveAttribute('aria-invalid', 'false')
  })

  it('harf veya üst puan boşsa satır içi hata gösterir', () => {
    const rows = [row('', '70', '80'), row('BB', '60', '')]
    render(<GradeScaleTable rows={rows} grades={[]} onChange={vi.fn()} />)
    expect(screen.getByText('Harf girilmeli')).toBeInTheDocument()
    expect(screen.getByText('Üst puan girilmeli')).toBeInTheDocument()
    expect(scaleProblems(rows)).toHaveLength(2)
  })

  it('alt puan üst puandan büyükse hata gösterir', () => {
    const rows = [row('BA', '90', '80')]
    render(<GradeScaleTable rows={rows} grades={[]} onChange={vi.fn()} />)
    expect(screen.getByText('Alt puan üst puandan büyük olamaz')).toBeInTheDocument()
    expect(screen.getByLabelText('Alt puan')).toHaveAttribute('aria-invalid', 'true')
    expect(scaleProblems(rows)).toHaveLength(1)
  })

  it('negatif veya 100 üstü puanlarda hata gösterir', () => {
    const rows = [row('FF', '-5', '105')]
    render(<GradeScaleTable rows={rows} grades={[]} onChange={vi.fn()} />)
    expect(screen.getAllByText('0-100 arasında olmalı')).toHaveLength(2)
    expect(scaleProblems(rows)).toHaveLength(2)
  })

  it('aynı harf birden fazla satırda yazılırsa hata gösterir', () => {
    const rows = [row('aa', '90', '100'), row('AA', '80', '89')]
    render(<GradeScaleTable rows={rows} grades={[]} onChange={vi.fn()} />)
    expect(screen.getAllByText('Bu harf tabloda birden fazla kez yazılmış')).toHaveLength(2)
    expect(scaleProblems(rows)).toHaveLength(2)
  })

  it('SC-15: çakışan ve uçları değen aralıklarda uyarı gösterir, hata saymaz', () => {
    const rows = [row('BB', '73', '80'), row('BA', '80', '89'), row('CB', '66', '75')]
    render(<GradeScaleTable rows={rows} grades={[]} onChange={vi.fn()} />)
    expect(screen.getByText(/Transkriptteki tabloyu kontrol edin; kayıt engellenmez/)).toBeInTheDocument()
    expect(screen.getByText('BB (73-80) ve BA (80-89) aralıkları 80 puanda birleşiyor: 80 iki harfte de var.')).toBeInTheDocument()
    expect(screen.getByText('CB (66-75) ve BB (73-80) puan aralıkları üst üste biniyor.')).toBeInTheDocument()
    expect(scaleProblems(rows)).toEqual([])
  })

  it('40 satırdan fazla girildiğinde hata gösterir', () => {
    const rows = Array.from({ length: MAX_SCALE_ROWS + 1 }, (_, i) =>
      row(`H${i}`, String(i * 2), String(i * 2 + 1)),
    )
    render(<GradeScaleTable rows={rows} grades={[]} onChange={vi.fn()} />)
    expect(screen.getByText(/en fazla 40 satır girilebilir/)).toBeInTheDocument()
    expect(scaleProblems(rows).some((p) => p.text.includes('40 satır'))).toBe(true)
  })

  it('bilimsel gösterim ve 10 karakterden uzun harf için hata gösterir; devamsiz için eksik harf uyarısı vermez', () => {
    const rows = [row('HARFCOKUZUN', '70', '1e2')]
    render(<GradeScaleTable rows={rows} grades={['devamsiz', 'DEVAMSİZ']} onChange={vi.fn()} />)
    expect(screen.getByText('En fazla 10 karakter olabilir')).toBeInTheDocument()
    expect(screen.getByText('Geçerli bir sayı girin')).toBeInTheDocument()
    expect(screen.queryByText(/not tablosunda yok/)).not.toBeInTheDocument()
  })
})
