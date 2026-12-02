// 3.4 (AC-04, FE-C-09): formun üstündeki kredi / sınıf paneli sunucunun hesabını gösterir.
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import PlacementPanel from './PlacementPanel'
import { classWarning, parseChoice } from './placement'

const placement = (countedCredit: number, classLevel: number, semester: number, reason: string) =>
  ({ countedCredit, classLevel, semester, reason })

describe('PlacementPanel', () => {
  it('sunucunun verdiği krediyi, önerilen sınıfı ve gerekçeyi gösterir', () => {
    render(<PlacementPanel placement={placement(31.5, 2, 3, 'Sunucunun gerekçesi.')} chosen={parseChoice('2-3')}
      warning={null} disabled={false} onChooseSuggested={() => {}} />)
    const panel = screen.getByRole('region', { name: 'Kredi ve sınıf' })
    expect(panel).toHaveTextContent('Sayılan kredi31,5')
    expect(panel).toHaveTextContent('Önerilen sınıf2. sınıf / 3. dönem')
    expect(panel).toHaveTextContent('Seçilen sınıf2. sınıf / 3. dönem')
    expect(panel).toHaveTextContent('Sunucunun gerekçesi.')
    expect(screen.queryByRole('button', { name: 'Önerilen sınıfı seç' })).not.toBeInTheDocument()
  })

  it('sınıf sınırlarını kendisi yazmaz: gerekçe metni sunucudan geldiği gibi', () => {
    render(<PlacementPanel placement={placement(10, 1, 1, 'Başka bir kural.')} chosen={parseChoice('1-1')}
      warning={null} disabled={false} onChooseSuggested={() => {}} />)
    const panel = screen.getByRole('region', { name: 'Kredi ve sınıf' })
    expect(panel).not.toHaveTextContent('30')
    expect(panel).not.toHaveTextContent('60')
  })

  it('seçilen sınıf öneriden farklıysa kırmızı uyarı ve önerilen sınıfı seçme düğmesi çıkar', async () => {
    const suggested = placement(45, 2, 3, 'Gerekçe.')
    const chosen = parseChoice('1-1')
    const choose = vi.fn()
    render(<PlacementPanel placement={suggested} chosen={chosen} warning={classWarning(chosen, suggested)}
      disabled={false} onChooseSuggested={choose} />)
    expect(screen.getByText(/sistemin önerisinden .* farklı\. Kayıt engellenmez/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Önerilen sınıfı seç' }))
    expect(choose).toHaveBeenCalledOnce()
  })

  it('hesap gelmeden boş kalmaz, hesaplandığını söyler', () => {
    render(<PlacementPanel placement={undefined} chosen={null} warning={null} disabled={false}
      onChooseSuggested={() => {}} />)
    expect(screen.getByText('Sayılan kredi ve önerilen sınıf hesaplanıyor…')).toBeInTheDocument()
  })

  it('formun düğmeleri (onay, Kaydet) kredi kutusundan ayrı, kendi kutusunda durur', () => {
    render(<PlacementPanel placement={placement(10, 1, 1, 'Gerekçe.')} chosen={parseChoice('1-1')} warning={null}
      disabled={false} onChooseSuggested={() => {}} actions={<button type="button">Kaydet</button>} />)
    const actions = screen.getByRole('region', { name: 'Onay ve kayıt' })
    expect(within(actions).getByRole('button', { name: 'Kaydet' })).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Kredi ve sınıf' })).queryByRole('button', { name: 'Kaydet' }))
      .not.toBeInTheDocument()
  })
})
