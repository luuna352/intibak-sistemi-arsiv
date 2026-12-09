// Kayıt düzenleme ve iptal akışları, gerçek tarayıcıda (test planı E2E-04, E2E-05). Her test kendi öğrencisini açar;
// kayıtlar silinmez (sistemde silme yok), test veritabanında kalır.
import { expect, test } from '@playwright/test'
import { addMatchedCourse, login, password, startRecord, statusChip, uniqueName } from './helpers'

test.skip(!password, 'E2E_PASSWORD verilmedi (test hesabının parolası)')

test('E2E-04: Word çıktısı alınmış kayıt açılır, not değişir, durum "Değiştiriliyor" olur', async ({ page }) => {
  const fullName = uniqueName('Düzenleme')
  await login(page)
  await startRecord(page, fullName)
  await addMatchedCourse(page, { code: 'E2E999', name: 'Deneme Kaynak Dersi', grade: '85' })
  await page.getByRole('checkbox', { name: /Kontrol ettim/ }).check()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: "Kaydet ve Word'e aktar" }).click()
  await download
  await expect(page.getByText(/kayıt kilitli/)).toBeVisible()
  await expect(statusChip(page)).toHaveText("Word'e aktarıldı")

  // Kilitli kayıtta alanlar kapalı; "Düzenlemeyi Aç" önce uyarı sorar.
  await expect(page.getByRole('textbox', { name: 'Not', exact: true }).last()).toBeDisabled()
  const suggestion = page.getByText('Önerilen sınıf').locator('..')
  await expect(suggestion).toBeVisible()
  page.once('dialog', (d) => {
    expect(d.message()).toContain('Word çıktısı alınmıştır')
    void d.accept()
  })
  await page.getByRole('button', { name: 'Düzenlemeyi Aç' }).click()
  await expect(page.getByText(/Düzenleme açıldı/)).toBeVisible()
  await expect(statusChip(page)).toHaveText('Değiştiriliyor')

  // Not değiştirilir; onay kutusu olmadan kaydedilemez, tiklenince kaydedilir.
  const grade = page.getByRole('textbox', { name: 'Not', exact: true }).last()
  await expect(grade).toBeEnabled()
  await grade.fill('70')
  await expect(page.getByRole('button', { name: 'Kaydet', exact: true })).toBeDisabled()
  await page.getByRole('checkbox', { name: /Kontrol ettim/ }).check()
  await page.getByRole('button', { name: 'Kaydet', exact: true }).click()
  await expect(page.getByText('Kayıt kaydedildi.')).toBeVisible()
  await expect(statusChip(page)).toHaveText('Değiştiriliyor')

  // Sayfa yenilenince yeni not kayıtlı gelir; sınıf önerisi yine hesaplanmış görünür.
  await page.reload()
  await expect(page.getByRole('textbox', { name: 'Not', exact: true }).last()).toHaveValue('70')
  await expect(page.getByText('Önerilen sınıf')).toBeVisible()
  await expect(statusChip(page)).toHaveText('Değiştiriliyor')
})

test('E2E-05: iptal edilen kayıt listeden gizlenir, "İptali geri al" önceki durumuna döndürür (listeden)', async ({ page }) => {
  const fullName = uniqueName('İptal Geri')
  await login(page)
  await startRecord(page, fullName)
  await addMatchedCourse(page, { code: 'E2E998', name: 'Deneme Kaynak Dersi', grade: '85' })
  await page.getByRole('checkbox', { name: /Kontrol ettim/ }).check()
  await page.getByRole('button', { name: 'Kaydet', exact: true }).click()
  await expect(page.getByText('Kayıt kaydedildi.')).toBeVisible()
  const before = (await statusChip(page).innerText()).trim()

  await page.getByRole('button', { name: 'İptal et' }).click()
  await expect(page.getByText('Kayıt iptal edildi.')).toBeVisible()
  await expect(statusChip(page)).toHaveText('İptal')

  // Listede gizli; "İptal edilenleri göster" ile görünür, satırdan geri alınır.
  await page.getByRole('button', { name: '← Listeye dön' }).click()
  await page.getByPlaceholder('Ara (TC, ad-soyad)').fill(fullName)
  await expect(page.getByText('Aramaya/filtreye uyan kayıt yok.')).toBeVisible()
  await page.getByLabel('İptal edilenleri göster').check()
  const row = page.getByRole('row', { name: new RegExp(fullName) })
  await expect(row).toBeVisible()
  await row.getByRole('button', { name: 'İptali geri al' }).click()
  await expect(page.getByText(`${fullName} kaydının iptali geri alındı.`)).toBeVisible()

  // Bayrak kapatılınca satır kalır ve eski durumuna dönmüştür.
  await page.getByLabel('İptal edilenleri göster').uncheck()
  const restored = page.getByRole('row', { name: new RegExp(fullName) })
  await expect(restored).toBeVisible()
  await expect(restored.locator('.MuiChip-label')).toHaveText(before)
})

test('E2E-05: iptal edilen kayıt formdaki "İptali geri al" ile önceki durumuna döner', async ({ page }) => {
  const fullName = uniqueName('İptal Form')
  await login(page)
  await startRecord(page, fullName)
  await addMatchedCourse(page, { code: 'E2E997', name: 'Deneme Kaynak Dersi', grade: '85' })
  await page.getByRole('checkbox', { name: /Kontrol ettim/ }).check()
  await page.getByRole('button', { name: 'Kaydet', exact: true }).click()
  await expect(page.getByText('Kayıt kaydedildi.')).toBeVisible()
  const before = (await statusChip(page).innerText()).trim()

  await page.getByRole('button', { name: 'İptal et' }).click()
  await expect(page.getByText(/Bu kayıt iptal edilmiş/)).toBeVisible()
  await page.getByRole('button', { name: 'İptali geri al' }).click()
  await expect(page.getByText('İptal geri alındı.')).toBeVisible()
  await expect(statusChip(page)).toHaveText(before)
  await expect(page.getByText(/Bu kayıt iptal edilmiş/)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'İptal et' })).toBeVisible()
})
