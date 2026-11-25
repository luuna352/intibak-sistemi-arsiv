import { createTheme } from '@mui/material/styles'

// Tarayıcının kayıtlı bilgiyle otomatik doldurmasını (autofill) MUI bu iki animasyonla fark eder (etiketi yukarı
// kaydırmak için). Adları MUI'deki InputBase ile aynı olmalı.
const AUTO_FILL = 'mui-auto-fill'
const AUTO_FILL_CANCEL = 'mui-auto-fill-cancel'

/**
 * Otomatik doldurma animasyonlarının tanımı. MUI bunu normalde her yazı kutusu için ayrı ekler; intibak formunda 400'ü
 * aşkın kutu olduğu için sayfaya binlerce aynı <style> etiketi giriyor ve kayıt açılırken sayfa saniyelerce
 * kilitleniyordu. Bu yüzden kutular eklemez (aşağıdaki disableInjectingGlobalStyles), main.tsx bir kez ekler.
 */
export const autoFillKeyframes = {
  [`@keyframes ${AUTO_FILL}`]: { from: { animationName: AUTO_FILL } },
  [`@keyframes ${AUTO_FILL_CANCEL}`]: { from: { animationName: AUTO_FILL_CANCEL } },
}

// Uygulamanın MUI teması. Renkler mockup'taki mavi-gri tonlardan alındı (üst çubuk #3a8abf).
export const theme = createTheme({
  palette: {
    primary: { main: '#3a8abf' },
    background: { default: '#eef1f5' },
  },
  shape: { borderRadius: 8 },
  components: {
    MuiInputBase: {
      // Kutular animasyon tanımını kendileri eklemesin (tanım main.tsx'te bir kez eklenir).
      defaultProps: { disableInjectingGlobalStyles: true },
      // Bu ayar açıkken MUI kutuya animasyonu da vermez; otomatik doldurmayı fark etmek için aynı kuralı biz veririz
      // (MUI InputBase'in kendi kuralıyla birebir aynı).
      styleOverrides: {
        input: {
          animationName: AUTO_FILL_CANCEL,
          animationDuration: '10ms',
          '&:-webkit-autofill': { animationDuration: '5000s', animationName: AUTO_FILL },
        },
      },
    },
  },
})
