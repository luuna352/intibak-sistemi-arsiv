// UniversitiesPage (1.6): üniversite seçme, fakülte / bölüm görünümü, ekleme, hata özeti ve silme onayı.
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithRouter } from '../test/renderWithRouter'
import UniversitiesPage from './UniversitiesPage'
import type { Faculty, University } from '../settings/institutions'

const universities: University[] = [
  { id: 1, name: 'YALOVA ÜNİVERSİTESİ', facultyCount: 2, departmentCount: 3 },
  { id: 2, name: 'İSTANBUL ÜNİVERSİTESİ', facultyCount: 0, departmentCount: 0 },
]

const yalovaFaculties: Faculty[] = [
  {
    id: 10,
    name: 'MÜHENDİSLİK FAKÜLTESİ',
    departments: [
      { id: 100, name: 'Bilgisayar Mühendisliği', level: 'LISANS' },
      { id: 101, name: 'Endüstri Mühendisliği', level: 'LISANS' },
    ],
  },
  { id: 11, name: 'YALOVA MESLEK YÜKSEKOKULU', departments: [{ id: 110, name: 'Bilgisayar Programcılığı', level: 'ONLISANS' }] },
]

type Call = [string, RequestInit | undefined]

function renderPage(postError?: string) {
  const fetch = vi.fn().mockImplementation((path: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET'
    if (method === 'POST') {
      if (postError) {
        return Promise.resolve(new Response(JSON.stringify({ detail: postError }), {
          status: 400, headers: { 'Content-Type': 'application/problem+json' },
        }))
      }
      const { name } = JSON.parse(init!.body as string) as { name: string }
      return Promise.resolve(new Response(JSON.stringify({ id: 99, name, departments: [] }), { status: 201 }))
    }
    if (method === 'DELETE') return Promise.resolve(new Response(null, { status: 204 }))
    if (path === '/api/universities/1/faculties') return Promise.resolve(new Response(JSON.stringify(yalovaFaculties)))
    if (path.endsWith('/faculties')) return Promise.resolve(new Response('[]'))
    return Promise.resolve(new Response(JSON.stringify(universities)))
  })
  vi.stubGlobal('fetch', fetch)
  renderWithRouter(<UniversitiesPage />)
  const calls = (method: string) =>
    (fetch.mock.calls as Call[]).filter(([, init]) => (init?.method ?? 'GET') === method)
  return { calls }
}

async function pickYalova() {
  const box = await screen.findByRole('combobox', { name: 'Üniversite' })
  await userEvent.type(box, 'yalova univ')
  await userEvent.click(await screen.findByRole('option', { name: /YALOVA ÜNİVERSİTESİ/ }))
  return screen.findByRole('region', { name: 'MÜHENDİSLİK FAKÜLTESİ' })
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('UniversitiesPage', () => {
  it('Türkçe harf farkı gözetmeden üniversite bulunur; fakülteler ve bölümler düzeyleriyle görünür', async () => {
    renderPage()
    const box = await screen.findByRole('combobox', { name: 'Üniversite' })
    await userEvent.type(box, 'istanbul')
    expect(screen.getByRole('option', { name: /İSTANBUL ÜNİVERSİTESİ/ })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: /YALOVA/ })).not.toBeInTheDocument()
    await userEvent.clear(box)

    const engineering = await pickYalova()
    expect(within(engineering).getByText('Bilgisayar Mühendisliği')).toBeInTheDocument()
    expect(within(engineering).getAllByText('Lisans')).toHaveLength(2)
    const vocational = screen.getByRole('region', { name: 'YALOVA MESLEK YÜKSEKOKULU' })
    expect(within(vocational).getByText('Ön lisans')).toBeInTheDocument()
    expect(screen.getByText('2 fakülte · 3 bölüm')).toBeInTheDocument()
  })

  it('boş adla fakülte eklenmez; ad kırpılıp gönderilir', async () => {
    const { calls } = renderPage()
    await pickYalova()
    await userEvent.click(screen.getByRole('button', { name: 'Fakülte ekle' }))
    await userEvent.click(screen.getByRole('button', { name: 'Ekle' }))
    expect(calls('POST')).toHaveLength(0)
    expect(screen.getByText('Kaydedilmedi. Şunları düzeltin:')).toBeInTheDocument()
    expect(screen.getAllByText('Fakülte adı girilmeli').length).toBeGreaterThan(0)

    await userEvent.type(screen.getByLabelText('Fakülte adı'), '  Teknoloji   Fakültesi {Enter}')
    expect(await screen.findByText('"Teknoloji Fakültesi" eklendi.')).toBeInTheDocument()
    expect(calls('POST')).toHaveLength(1)
    expect(calls('POST')[0][0]).toBe('/api/universities/1/faculties')
    expect(JSON.parse(calls('POST')[0][1]!.body as string)).toEqual({ name: 'Teknoloji Fakültesi' })
  })

  it('bölüm eklerken lisans / ön lisans seçilmeli', async () => {
    const { calls } = renderPage()
    const engineering = await pickYalova()
    await userEvent.click(within(engineering).getByRole('button', { name: 'Bölüm ekle' }))
    await userEvent.type(screen.getByLabelText('Bölüm adı'), 'Yazılım Mühendisliği{Enter}')
    expect(calls('POST')).toHaveLength(0)
    expect(screen.getAllByText('Lisans ya da ön lisans seçilmeli').length).toBeGreaterThan(0)

    await userEvent.click(screen.getByRole('combobox', { name: 'Düzey' }))
    await userEvent.click(screen.getByRole('option', { name: 'Lisans' }))
    await userEvent.click(screen.getByRole('button', { name: 'Ekle' }))
    expect(await screen.findByText('"Yazılım Mühendisliği" eklendi.')).toBeInTheDocument()
    expect(calls('POST')[0][0]).toBe('/api/faculties/10/departments')
    expect(JSON.parse(calls('POST')[0][1]!.body as string)).toEqual({ name: 'Yazılım Mühendisliği', level: 'LISANS' })
  })

  it('sunucunun "zaten var" hatası kutuda görünür, yazılan silinmez', async () => {
    renderPage('Bu üniversitede "Tıp Fakültesi" adında bir fakülte zaten var.')
    await pickYalova()
    await userEvent.click(screen.getByRole('button', { name: 'Fakülte ekle' }))
    await userEvent.type(screen.getByLabelText('Fakülte adı'), 'Tıp Fakültesi{Enter}')
    expect(await screen.findByText('Bu üniversitede "Tıp Fakültesi" adında bir fakülte zaten var.')).toBeInTheDocument()
    expect(screen.getByLabelText('Fakülte adı')).toHaveValue('Tıp Fakültesi')
  })

  it('üniversite silinirken altındaki fakülte ve bölüm sayısı ve kayıtların değişmediği söylenir', async () => {
    const { calls } = renderPage()
    await pickYalova()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const header = screen.getByRole('button', { name: 'Fakülte ekle' }).parentElement!
    await userEvent.click(within(header).getByRole('button', { name: 'Sil' }))
    expect(confirm).toHaveBeenCalledTimes(1)
    const question = confirm.mock.calls[0][0] as string
    expect(question).toContain('"YALOVA ÜNİVERSİTESİ" silinsin mi?')
    expect(question).toContain('2 fakülte ve 3 bölüm de silinir.')
    expect(question).toContain('Kayıtlardaki üniversite ve bölüm yazıları değişmez.')
    expect(calls('DELETE')).toHaveLength(0)

    confirm.mockReturnValue(true)
    await userEvent.click(within(header).getByRole('button', { name: 'Sil' }))
    expect(await screen.findByText('"YALOVA ÜNİVERSİTESİ" silindi.')).toBeInTheDocument()
    expect(calls('DELETE').map(([path]) => path)).toEqual(['/api/universities/1'])
  })

  it('fakülte silinirken bölüm sayısı söylenir', async () => {
    const { calls } = renderPage()
    const engineering = await pickYalova()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    await userEvent.click(within(engineering).getAllByRole('button', { name: 'Sil' })[0])
    expect(confirm.mock.calls[0][0]).toContain('2 bölüm de silinir.')
    await screen.findByText('"MÜHENDİSLİK FAKÜLTESİ" silindi.')
    expect(calls('DELETE').map(([path]) => path)).toEqual(['/api/faculties/10'])
  })
})
