// Ana akış, gerçek tarayıcıda (test kalite analizi, öneri 6): giriş -> yeni kayıt -> öğrenci dersi ve Yalova karşılığı
// -> kaydet ve Word'e aktar -> kaydı iptal et. Test kendi açtığı kaydı sonunda iptal eder; kayıt silinmez (sistemde
// silme yok), test veritabanında "İptal" durumunda kalır.
import { expect, test, type Page } from '@playwright/test'

const password = process.env.E2E_PASSWORD

async function login(page: Page) {
  await page.goto('/')
  await page.getByLabel('Kullanıcı').click()
  await page.getByRole('option', { name: 'Sekreter / Admin' }).click()
  await page.getByLabel('Parola').fill(password ?? '')
  await page.getByRole('button', { name: 'Giriş yap' }).click()
  await expect(page.getByRole('heading', { name: 'İNTİBAK KAYITLARI' })).toBeVisible()
}

test.skip(!password, 'E2E_PASSWORD verilmedi (test hesabının parolası)')

test('yeni kayıt açılır, Word çıktısı alınır, kayıt iptal edilir', async ({ page }) => {
  // Her çalıştırmada ayrı ad: önceki çalıştırmaların kayıtlarıyla karışmasın.
  const fullName = `Uçtan Uca ${Date.now()}`

  await login(page)
  await page.getByRole('button', { name: '+ Yeni kayıt' }).click()
  await expect(page.getByRole('heading', { name: 'YENİ İNTİBAK FORMU' })).toBeVisible()

  // Öğrenci bilgileri.
  await page.getByLabel('TC Kimlik No').fill('10000000146')
  await page.getByLabel('Ad-Soyad').fill(fullName)
  await page.getByRole('combobox', { name: 'Geldiği üniversite' }).fill('Deneme Üniversitesi')
  await page.keyboard.press('Escape')
  await page.getByRole('combobox', { name: 'Fakülte / Bölüm' }).fill('Mühendislik Fakültesi')
  await page.keyboard.press('Escape')
  await page.getByLabel('Kayıt tarihi').fill('2026-09-15')
  await page.getByLabel('Geçiş türü').click()
  await page.getByRole('option').first().click()

  // Öğrencinin bir dersi ve Yalova'daki karşılığı (plandaki ilk ders). Not 100'lük: varsayılan PT1 tablosu puan ister.
  await page.getByRole('button', { name: '+ Ders ekle' }).click()
  await page.getByRole('textbox', { name: 'Kod', exact: true }).last().fill('FIZ101')
  await page.getByRole('textbox', { name: 'Ders adı' }).last().fill('Fizik I')
  await page.getByRole('textbox', { name: 'Kredi', exact: true }).last().fill('4')
  await page.getByRole('textbox', { name: 'AKTS', exact: true }).last().fill('6')
  await page.getByRole('textbox', { name: 'Not', exact: true }).last().fill('85')
  await page.getByRole('button', { name: 'Yalova dersi seç' }).last().click()
  await page.getByPlaceholder('Kod ya da ad yazın').fill('B')
  await page.getByRole('option').first().click()
  await expect(page.getByRole('checkbox', { name: 'Sayılır' })).toBeVisible()

  // Onay kutusu, kaydet ve Word'e aktar: .docx iner, kayıt kilitlenir.
  await page.getByRole('checkbox', { name: /Kontrol ettim/ }).check()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: "Kaydet ve Word'e aktar" }).click()
  expect((await download).suggestedFilename()).toMatch(/\.docx$/)
  await expect(page.getByText("Kayıt kaydedildi ve Word'e aktarıldı.")).toBeVisible()
  await expect(page).toHaveURL(/\/kayitlar\/\d+$/)
  await expect(page.getByText(/kayıt kilitli/)).toBeVisible()

  // Kayıt iptal edilir: listede gizlenir, "İptal edilenleri göster" ile görünür.
  await page.getByRole('button', { name: 'İptal et' }).click()
  await expect(page.getByText('Kayıt iptal edildi.')).toBeVisible()
  await expect(page.getByText(/Bu kayıt iptal edilmiş/)).toBeVisible()

  await page.getByRole('button', { name: '← Listeye dön' }).click()
  await page.getByPlaceholder('Ara (TC, ad-soyad)').fill(fullName)
  await expect(page.getByText('Aramaya/filtreye uyan kayıt yok.')).toBeVisible()
  await page.getByLabel('İptal edilenleri göster').check()
  await expect(page.getByRole('row', { name: new RegExp(fullName) })).toBeVisible()
})
