import { useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import Alert from '@mui/material/Alert'
import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Collapse from '@mui/material/Collapse'
import IconButton from '@mui/material/IconButton'
import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemText from '@mui/material/ListItemText'
import Toolbar from '@mui/material/Toolbar'
import Typography from '@mui/material/Typography'
import ExpandLess from '@mui/icons-material/ExpandLess'
import ExpandMore from '@mui/icons-material/ExpandMore'
import MenuIcon from '@mui/icons-material/Menu'
import { useAuth } from '../auth/auth'
import { useActiveYear } from '../settings/activeYear'

// Ayarlar menüsünün alt sayfaları (mockup'taki sıra).
const settings = [
  { to: '/ayarlar/kullanicilar', label: 'Kullanıcılar' },
  { to: '/ayarlar/ders-planlari', label: 'Ders Planları' },
  { to: '/ayarlar/not-tablolari', label: 'Not Tabloları' },
  { to: '/ayarlar/aktif-yil', label: 'Aktif Eğitim Yılı' },
  { to: '/ayarlar/kayit-turleri', label: 'Kayıt Türleri' },
]

// Girişten sonraki ortak çerçeve: üst çubuk + ☰ ile açılıp kapanan sol menü + sayfa içeriği.
export default function Layout({ children }: { children: ReactNode }) {
  const { user, logout, notice, clearNotice } = useAuth()
  const { activeYear } = useActiveYear()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(true)
  // Bir ayar sayfasındaysak Ayarlar grubu açık başlar.
  const [settingsOpen, setSettingsOpen] = useState(pathname.startsWith('/ayarlar'))

  // Menü satırı: tıklanınca adrese gider, o adresteysek seçili görünür.
  const item = (to: string, label: string, indent = false) => (
    <ListItemButton key={to} component={Link} to={to} selected={pathname === to} sx={{ pl: indent ? 4 : 2 }}>
      <ListItemText primary={label} slotProps={{ primary: { sx: { fontWeight: indent ? 500 : 700 } } }} />
    </ListItemButton>
  )

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AppBar position="static" elevation={0}>
        <Toolbar>
          <IconButton color="inherit" edge="start" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menüyü aç/kapat">
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap sx={{ ml: 1, flexGrow: 1, minWidth: 0 }}>
            İntibak Sistemi
          </Typography>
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
            onClick={logout}
            sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}
          >
            Çıkış yap
          </Button>
        </Toolbar>
      </AppBar>

      <Box sx={{ display: 'flex', flexGrow: 1 }}>
        {menuOpen && (
          <Box component="nav" sx={{ width: 270, flexShrink: 0, bgcolor: '#f8f9fb', borderRight: '1px solid #dfe3ea' }}>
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
              <ListItemButton onClick={logout}>
                <ListItemText primary="ÇIKIŞ YAP" slotProps={{ primary: { sx: { fontWeight: 700, color: 'error.main' } } }} />
              </ListItemButton>
            </List>
          </Box>
        )}
        <Box component="main" sx={{ flexGrow: 1, p: 3, minWidth: 0 }}>
          {notice && (
            <Alert severity="success" onClose={clearNotice} sx={{ mb: 2 }}>
              {notice}
            </Alert>
          )}
          {children}
        </Box>
      </Box>
    </Box>
  )
}
