import { useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import Alert from '@mui/material/Alert'
import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Collapse from '@mui/material/Collapse'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemText from '@mui/material/ListItemText'
import Toolbar from '@mui/material/Toolbar'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'
import ExpandLess from '@mui/icons-material/ExpandLess'
import ExpandMore from '@mui/icons-material/ExpandMore'
import MenuIcon from '@mui/icons-material/Menu'
import { useAuth } from '../auth/auth'
import SessionLostDialog from './SessionLostDialog'
import { confirmLeave } from './unsaved'
import { useActiveYear } from '../settings/activeYear'

// Ayarlar menüsünün alt sayfaları (mockup'taki sıra).
const settings = [
  { to: '/ayarlar/kullanicilar', label: 'Kullanıcılar' },
  { to: '/ayarlar/ders-planlari', label: 'Ders Planları' },
  { to: '/ayarlar/not-tablolari', label: 'Not Tabloları' },
  { to: '/ayarlar/aktif-yil', label: 'Aktif Eğitim Yılı' },
  { to: '/ayarlar/kayit-turleri', label: 'Kayıt Türleri' },
  { to: '/ayarlar/universiteler', label: 'Üniversiteler' },
]

// Geniş ekranda menünün açık / kapalı tercihi tarayıcıda hatırlanır (sayfa yenilenince de aynı kalır).
const MENU_KEY = 'intibak.menuOpen'

function readMenuOpen(): boolean {
  try {
    return localStorage.getItem(MENU_KEY) !== 'false'
  } catch {
    return true
  }
}

function saveMenuOpen(open: boolean) {
  try {
    localStorage.setItem(MENU_KEY, String(open))
  } catch {
    // Tarayıcı izin vermiyorsa tercih hatırlanmaz; menü yine çalışır.
  }
}

/**
 * Girişten sonraki ortak çerçeve: üst çubuk + ☰ ile açılıp kapanan sol menü + sayfa içeriği (4.1).
 * - "İntibak Sistemi" yazısı ana sayfaya (İntibak Kayıtları) götürür.
 * - ☰ düğmesi sol menüyü gizler / gösterir. Geniş ekranda menü sayfanın yanında durur ve tercih hatırlanır. Dar
 *   ekranda (telefon, küçük tablet) menü kapalı başlar, açılınca sayfanın üstüne gelir (sayfayı daraltmaz) ve bir
 *   sayfa seçilince kapanır.
 */
export default function Layout({ children }: { children: ReactNode }) {
  const { user, logout, notice, clearNotice } = useAuth()
  // Açık ekranda kaydedilmemiş değişiklik varsa çıkmadan önce sorulur (A9).
  const leave = () => {
    if (confirmLeave()) void logout()
  }
  const { activeYear } = useActiveYear()
  const { pathname } = useLocation()
  // MUI temasından (tema yoksa varsayılan) md = 900 px altı dar ekran sayılır.
  const theme = useTheme()
  const narrow = useMediaQuery(theme.breakpoints.down('md'), { noSsr: true })
  const [wideOpen, setWideOpen] = useState(readMenuOpen)
  const [narrowOpen, setNarrowOpen] = useState(false)
  const menuOpen = narrow ? narrowOpen : wideOpen
  const toggleMenu = () => {
    if (narrow) {
      setNarrowOpen(!narrowOpen)
    } else {
      setWideOpen(!wideOpen)
      saveMenuOpen(!wideOpen)
    }
  }
  // Bir ayar sayfasındaysak Ayarlar grubu açık başlar.
  const [settingsOpen, setSettingsOpen] = useState(pathname.startsWith('/ayarlar'))

  // Menü satırı: tıklanınca adrese gider, o adresteysek seçili görünür.
  const item = (to: string, label: string, indent = false) => (
    // Dar ekranda bir sayfa seçilince açılır menü kapanır.
    <ListItemButton key={to} component={Link} to={to} selected={pathname === to} sx={{ pl: indent ? 4 : 2 }}
      onClick={() => setNarrowOpen(false)}>
      <ListItemText primary={label} slotProps={{ primary: { sx: { fontWeight: indent ? 500 : 700 } } }} />
    </ListItemButton>
  )

  // Menü listesi: geniş ekranda sayfanın yanında, dar ekranda açılır panelde aynı liste.
  const menu = (
    <List disablePadding>
      {/* Ana başlıklar tamamen büyük harf, Ayarlar'ın alt başlıklarında her kelimenin ilk harfi büyük (kullanıcı
          isteği; sayfa başlıkları da aynı düzende).
          Büyük harf CSS ile değil elle yazıldı: CSS dönüşümü "i" harfini Türkçe "İ" yerine "I" yapabilir. */}
      {item('/kayitlar', 'İNTİBAK KAYITLARI')}
      {item('/yeni-form', 'YENİ İNTİBAK FORMU')}
      <ListItemButton onClick={() => setSettingsOpen(!settingsOpen)}>
        <ListItemText primary="AYARLAR" slotProps={{ primary: { sx: { fontWeight: 700 } } }} />
        {settingsOpen ? <ExpandLess /> : <ExpandMore />}
      </ListItemButton>
      <Collapse in={settingsOpen}>{settings.map((s) => item(s.to, s.label, true))}</Collapse>
      <ListItemButton onClick={leave}>
        <ListItemText primary="ÇIKIŞ YAP" slotProps={{ primary: { sx: { fontWeight: 700, color: 'error.main' } } }} />
      </ListItemButton>
    </List>
  )

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AppBar position="static" elevation={0}>
        <Toolbar>
          <Tooltip title={menuOpen ? 'Menüyü gizle' : 'Menüyü göster'}>
            <IconButton color="inherit" edge="start" onClick={toggleMenu} aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Menüyü gizle' : 'Menüyü göster'}>
              <MenuIcon />
            </IconButton>
          </Tooltip>
          <Box sx={{ ml: 1, flexGrow: 1, minWidth: 0, display: 'flex' }}>
            <Tooltip title="Ana sayfa: İntibak kayıtları">
              <Typography variant="h6" noWrap component={Link} to="/kayitlar"
                sx={{ color: 'inherit', textDecoration: 'none', minWidth: 0 }}>
                İntibak Sistemi
              </Typography>
            </Tooltip>
          </Box>
          {/* Aktif yıl ve giriş yapanın adı her genişlikte görünür: geniş ekranda yan yana, telefonda alt alta.
              Uzun ad tek satırda "…" ile kısalır; üzerine gelince tamamı görünür. */}
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              alignItems: { xs: 'flex-end', sm: 'center' },
              gap: { sm: 3 },
              mr: 2,
              minWidth: 0,
              fontSize: { xs: 12, sm: 14 },
            }}
          >
            {activeYear && (
              // Yıl hiç kısalmaz; yer daralınca önce ad kısalır.
              <Typography variant="body2" noWrap sx={{ fontSize: 'inherit', flexShrink: 0 }}>
                Aktif yıl: <b>{activeYear.label}</b>
              </Typography>
            )}
            <Typography
              variant="body2"
              noWrap
              title={user?.displayName}
              sx={{ fontSize: 'inherit', maxWidth: { xs: 150, sm: 320 } }}
            >
              {user?.displayName}
            </Typography>
          </Box>
          <Button
            color="inherit"
            variant="outlined"
            size="small"
            onClick={leave}
            sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}
          >
            Çıkış yap
          </Button>
        </Toolbar>
      </AppBar>

      <Box sx={{ display: 'flex', flexGrow: 1 }}>
        {narrow ? (
          <Drawer open={narrowOpen} onClose={() => setNarrowOpen(false)}>
            <Box component="nav" aria-label="Menü" sx={{ width: 270, bgcolor: '#f8f9fb', flexGrow: 1 }}>
              {menu}
            </Box>
          </Drawer>
        ) : (
          wideOpen && (
            <Box component="nav" aria-label="Menü"
              sx={{ width: 270, flexShrink: 0, bgcolor: '#f8f9fb', borderRight: '1px solid #dfe3ea' }}>
              {menu}
            </Box>
          )
        )}
        <Box component="main" sx={{ flexGrow: 1, p: { xs: 2, sm: 3 }, minWidth: 0 }}>
          {notice && (
            <Alert severity="success" onClose={clearNotice} sx={{ mb: 2 }}>
              {notice}
            </Alert>
          )}
          {children}
        </Box>
        <SessionLostDialog />
      </Box>
    </Box>
  )
}
