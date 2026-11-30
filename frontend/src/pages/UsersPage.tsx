import { useEffect, useState } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Paper from '@mui/material/Paper'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { api } from '../api/client'
import { useAuth, type Role, type User } from '../auth/auth'
import { ME_REFRESH_MS } from '../auth/AuthProvider'
import { displayNameErrors } from '../auth/displayName'
import ErrorSummary from '../components/ErrorSummary'
import { useErrorSummary, type Problem } from '../components/problems'
import { useUnsavedChanges } from '../components/unsaved'

const nameField = (role: string) => `gorunen-ad-${role}`

// Ayarlar > Kullanıcılar (mockup: ekran 4). 4 sabit rol; görünen ad değiştirilir, şifre sıfırlanır.
export default function UsersPage() {
  const { refreshMe } = useAuth()
  const [users, setUsers] = useState<User[]>([])
  // Ekranda düzenlenen görünen adlar (rol -> metin). Kaydet'e basılınca sadece değişenler gönderilir.
  const [names, setNames] = useState<Record<string, string>>({})
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Backend'den gelen listeyi ekrana koyar: tablo satırları + düzenlenebilir ad kutularının başlangıç değerleri.
  function show(list: User[]) {
    setUsers(list)
    setNames(Object.fromEntries(list.map((u) => [u.role, u.displayName])))
  }

  async function load() {
    show(await api<User[]>('/api/users'))
  }

  // Sayfa açılınca liste bir kez yüklenir.
  useEffect(() => {
    api<User[]>('/api/users')
      .then(show)
      .catch((e: Error) => setMessage({ type: 'error', text: e.message }))
  }, [])

  const saved = Object.fromEntries(users.map((u) => [u.role, u.displayName]))
  // Yazarken anında gösterilen hatalar (rol -> mesaj).
  const errors = displayNameErrors(names, saved)
  const problems: Problem[] = users
    .filter((u) => errors[u.role] !== undefined)
    .map((u) => ({ field: nameField(u.role), text: `${u.roleLabel}: ${errors[u.role]}` }))
  const summary = useErrorSummary()
  const dirty = users.some((u) => names[u.role] !== u.displayName)
  // Kaydedilmemiş ad varken sayfadan çıkmadan önce sorulur (A9).
  useUnsavedChanges(dirty)

  // Başka bir üye ad değiştirirse tablo da yenilemeden güncellensin; ama kullanıcı bir şey yazmışsa yazdığı silinmesin
  // diye sadece kaydedilmemiş değişiklik yokken okunur.
  useEffect(() => {
    if (dirty) return
    const refresh = () => {
      api<User[]>('/api/users')
        .then(show)
        .catch(() => {})
    }
    const timer = setInterval(refresh, ME_REFRESH_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
    }
  }, [dirty])

  async function saveNames() {
    // Bir satır bile hatalıysa hiçbiri gönderilmez: yarısı kaydedilip yarısı kalmasın. Üstte özet çıkar (0.5).
    setMessage(null)
    if (!summary.check(problems)) return
    summary.reset()
    const changed = users.filter((u) => names[u.role] !== u.displayName)
    const done: string[] = []
    try {
      for (const u of changed) {
        await api(`/api/users/${u.role}/display-name`, { method: 'PUT', body: { displayName: names[u.role].trim() } })
        done.push(u.roleLabel)
      }
      setMessage({ type: 'success', text: changed.length ? 'Görünen adlar kaydedildi.' : 'Değişiklik yok.' })
    } catch (e) {
      // Sunucu bir satırı reddederse (örn. aynı anda başka biri aynı adı aldıysa): hangi satır olduğu ve öncekilerin
      // kaydedildiği söylenir.
      const before = done.length ? ` (Kaydedilenler: ${done.join(', ')})` : ''
      setMessage({ type: 'error', text: `${changed[done.length].roleLabel}: ${(e as Error).message}${before}` })
    } finally {
      // Hata olsa da olmasa da: tablo sunucudaki hali gösterir, kendi adımız değiştiyse sağ üst de tazelenir.
      await load().catch(() => undefined)
      await refreshMe().catch(() => undefined)
    }
  }

  async function resetPassword(role: Role, label: string) {
    if (!window.confirm(`${label} hesabının şifresi sıfırlansın mı? Hesabın sahibi girişte yeni şifresini yazacak.`)) {
      return
    }
    setMessage(null)
    try {
      await api(`/api/users/${role}/reset-password`, { method: 'POST' })
      await load()
      setMessage({ type: 'success', text: `${label}: şifre sıfırlandı. Girişte yazılan parola yeni şifre olacak.` })
    } catch (e) {
      setMessage({ type: 'error', text: (e as Error).message })
    }
  }

  return (
    // form: bir ad kutusundayken Enter da kaydeder (Güncelle'ye basmakla aynı).
    <Box
      component="form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void saveNames()
      }}
    >
      <Typography variant="h5">AYARLAR · Kullanıcılar</Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        4 sabit rol hesabı. Komisyon üyeleri değişince yeni hesap açılmaz, rolün ekranda görünen adı güncellenir. Tüm
        roller eşit yetkilidir.
      </Typography>

      {message && (
        <Alert severity={message.type} sx={{ mb: 2 }} onClose={() => setMessage(null)}>
          {message.text}
        </Alert>
      )}
      <ErrorSummary problems={summary.tried ? problems : []} attempt={summary.attempt} />

      <Paper sx={{ overflowX: 'auto', mb: 2 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Rol (sabit hesap)</TableCell>
              <TableCell>Ekranda görünen ad</TableCell>
              <TableCell>Şifre</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {users.map((u) => (
              <TableRow key={u.role}>
                <TableCell>{u.roleLabel}</TableCell>
                <TableCell>
                  <TextField
                    id={nameField(u.role)}
                    size="small"
                    fullWidth
                    // Kutu sıkışıp okunmaz hale gelmesin; ama 700 px'lik pencerede tablo yana kaymasın (A8). Telefonda
                    // tablo kendi içinde yana kayar.
                    sx={{ minWidth: { xs: 140, sm: 170, md: 240 } }}
                    value={names[u.role] ?? ''}
                    onChange={(e) => setNames({ ...names, [u.role]: e.target.value })}
                    // Uzunluk sınırı kutuya konmaz: 200'ü geçen ad sessizce kesilmesin, uyarı görünsün.
                    error={errors[u.role] !== undefined}
                    helperText={errors[u.role]}
                  />
                </TableCell>
                <TableCell>
                  {/* Şifrenin kendisi hiçbir zaman gösterilmez; sadece belirlenip belirlenmediği. */}
                  {u.passwordSet ? (
                    <Chip size="small" label="Belirlendi" />
                  ) : (
                    <Chip size="small" color="warning" label="İlk girişte belirlenecek" />
                  )}
                </TableCell>
                <TableCell align="right">
                  <Button
                    type="button"
                    size="small"
                    variant="outlined"
                    sx={{ whiteSpace: 'nowrap' }}
                    onClick={() => resetPassword(u.role, u.roleLabel)}
                  >
                    Şifreyi sıfırla
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
      {/* Hata varken de açık: basınca hiçbir ad gönderilmez, üstte neyin düzeltileceği yazar. */}
      <Button type="submit" variant="contained" sx={{ mb: 3 }}>
        Güncelle
      </Button>

      <Paper sx={{ p: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
          Şifre unutulursa
        </Typography>
        <Box component="ol" sx={{ m: 0, pl: 3, lineHeight: 1.8 }}>
          <li>Şifresini unutan kişi, başka bir yetkili üyeye (Başkan, diğer üye veya Sekreter) bildirir.</li>
          <li>
            O üye bu ekranda unutan hesabın yanındaki <b>Şifreyi sıfırla</b> düğmesine basar. Kimse başkasının
            şifresini göremez.
          </li>
          <li>Şifresi sıfırlanan kişi giriş ekranında rolünü seçer ve yazdığı yeni parola hesabın şifresi olur.</li>
        </Box>
      </Paper>
    </Box>
  )
}
