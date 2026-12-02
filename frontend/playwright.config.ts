import { defineConfig, devices } from '@playwright/test'

// Uçtan uca (E2E) testler: gerçek tarayıcı (Chromium), çalışan test sitesine karşı. Sunucular bu dosyadan açılmaz;
// test sitesi (frontend 5176, backend 8081, veritabanı intibak_sistemi_test) önceden açık olmalı.
// Çalıştırma: E2E_PASSWORD ortam değişkenine test hesabının parolası verilir, sonra `npx playwright test`.
// GitHub CI'da çalışmaz (orada açık site yok); vitest de bu klasörü okumaz (sadece src/**/*.test.*).
const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:5176'

// Gerçek site (5173 / 8080) test verisiyle kirlenmesin: oraya karşı çalıştırılmaz.
if (/:(5173|8080)\b/.test(baseURL)) {
  throw new Error(`E2E testleri gerçek siteye karşı çalıştırılmaz: ${baseURL}`)
}

export default defineConfig({
  testDir: './e2e',
  // Testler aynı veritabanını kullanır; sırayla çalışsın.
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 60_000,
  reporter: [['list']],
  outputDir: './e2e-results',
  use: {
    baseURL,
    locale: 'tr-TR',
    timezoneId: 'Europe/Istanbul',
    acceptDownloads: true,
    // Hata olursa ne olduğunu görmek için ekran görüntüsü ve iz (trace) saklanır.
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }],
})
