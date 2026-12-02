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

// Yazı tipi: bilgisayarda zaten olan sistem yazı tipleri (Windows'ta Segoe UI). Dışarıdan yazı tipi indirilmez;
// Roboto yüklü olmadığı için önceden tarayıcı Arial'a düşüyordu.
const FONT = '"Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif'
const BORDER = '#e2e7ee'

// Uygulamanın MUI teması. Renkler mockup'taki mavi-gri tonlardan alındı (üst çubuk #3a8abf).
export const theme = createTheme({
  palette: {
    primary: { main: '#3a8abf' },
    background: { default: '#eef1f5' },
    text: { primary: '#1f2a37', secondary: '#5b6675' },
    divider: BORDER,
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: FONT,
    h5: { fontWeight: 600, fontSize: '1.6rem', letterSpacing: 0.2 },
    h6: { fontWeight: 600, fontSize: '1.25rem' },
    subtitle2: { fontWeight: 600 },
    // Düğmelerde büyük harf yok: "Kaydet ve Word'e aktar" yazıldığı gibi okunur.
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    // Kutular (kartlar): yumuşak gölge ve ince kenar; açılır menüler (daha yüksek gölgeli) değişmez.
    MuiPaper: {
      styleOverrides: {
        elevation1: { boxShadow: '0 1px 2px rgba(16, 24, 40, 0.05)', border: `1px solid ${BORDER}` },
      },
    },
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiTableCell: {
      styleOverrides: {
        head: { fontWeight: 600, color: '#3b4654', backgroundColor: '#f6f8fb' },
      },
    },
    MuiChip: { styleOverrides: { root: { fontWeight: 500 } } },
    // Yan menüde seçili sayfa: açık mavi zemin ve mavi yazı.
    MuiListItemButton: {
      styleOverrides: {
        root: {
          '&.Mui-selected': { backgroundColor: 'rgba(58, 138, 191, 0.12)', color: '#2a6f9e' },
          '&.Mui-selected:hover': { backgroundColor: 'rgba(58, 138, 191, 0.18)' },
        },
      },
    },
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
