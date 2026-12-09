// Belge yükleme + "Belgede bul" ve çıkış sonrası geri tuşu (test planı E2E-06, E2E-09), gerçek tarayıcıda.
import { expect, test } from '@playwright/test'
import { addMatchedCourse, login, makeDocx, makePdf, password, startRecord, uniqueName } from './helpers'

test.skip(!password, 'E2E_PASSWORD verilmedi (test hesabının parolası)')

test('E2E-06: transkript ve içerik belgesi yüklenir, "Belgede bul" dersin içeriğini kutuya yazar', async ({ page }) => {
  const fullName = uniqueName('Belge')
  await login(page)
  await startRecord(page, fullName)
  // Başlık satırı ders koduyla başlar (DKD301); altındaki satırlar dersin içeriğidir.
  await addMatchedCourse(page, { code: 'DKD301', name: 'Deneme Kaynak Dersi', grade: '85' })

  // "Yükle" düğmesi dosya seçtirir; ilk "Yükle" transkriptin, yüklenince "Değiştir"e döner, sonraki içerik belgesinin.
  const transcript = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Yükle', exact: true }).first().click()
  await (await transcript).setFiles({
    name: 'transkript.pdf', mimeType: 'application/pdf',
    buffer: makePdf(['DKD301 Deneme Kaynak Dersi 4 6 AA']),
  })
  await expect(page.getByText(/transkript\.pdf/)).toBeVisible()

  const content = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Yükle', exact: true }).click()
  await (await content).setFiles({
    name: 'icerik.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    buffer: makeDocx(['DKD301 Deneme Kaynak Dersi', 'Veri yapilarina giris', 'Agaclar ve graflar', 'Siralama algoritmalari',
      'DKD302 Baska Ders', 'Baska konu']),
  })
  await expect(page.getByText(/icerik\.docx/)).toBeVisible()
  await expect(page.getByText(/İçerik kaynağında 2 bölüm, 2 ders başlığı bulundu/)).toBeVisible()

  // İçerik karşılaştırması açılır; kutu boştur, "Belgede bul" adıyla bölümü bulup yazar.
  await page.getByRole('button', { name: 'İçerik karşılaştırması', exact: true }).click()
  const box = page.getByLabel('Karşı ders: Deneme Kaynak Dersi · içerik')
  await expect(box).toBeVisible()
  await expect(box).toHaveValue('')
  await page.getByRole('button', { name: 'Belgede bul' }).click()
  await expect(box).toHaveValue('Veri yapilarina giris\nAgaclar ve graflar\nSiralama algoritmalari')
  await expect(page.getByText('Belgede bu adla başlık bulunamadı')).toHaveCount(0)
})

test('E2E-09: çıkış yapıldıktan sonra geri tuşu korumalı sayfayı göstermez', async ({ page }) => {
  await login(page)
  await page.goto('/kayitlar')
  await expect(page.getByRole('heading', { name: 'İNTİBAK KAYITLARI' })).toBeVisible()
  // Kaydedilmemiş değişiklik uyarısı çıkarsa kabul edilir.
  page.on('dialog', (d) => void d.accept())
  await page.getByRole('button', { name: 'Çıkış yap' }).click()
  await expect(page.getByRole('button', { name: 'Giriş yap' })).toBeVisible()

  await page.goBack()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Giriş yap' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'İNTİBAK KAYITLARI' })).toHaveCount(0)
  await expect(page.getByRole('row')).toHaveCount(0)

  // Korumalı adrese doğrudan gitmek de girişe düşer; sunucu da oturumsuz isteği reddeder.
  await page.goto('/kayitlar')
  await expect(page.getByRole('button', { name: 'Giriş yap' })).toBeVisible()
  const status = await page.evaluate(async () => (await fetch('/api/records')).status)
  expect([401, 403]).toContain(status)
})
