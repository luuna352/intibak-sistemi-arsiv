import { useState } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'
import TextField from '@mui/material/TextField'
import { api } from '../api/client'
import { useBusy } from '../api/busy'
import { useAuth } from '../auth/auth'

/**
 * 4.3 (E2E-08): oturum düşünce (sunucu yeniden başlatıldı ya da süre doldu) sayfanın üstünde açılan yeniden giriş
 * penceresi. Sayfa arkada olduğu gibi kalır: formda yazılanlar silinmez; şifre girilince kaldığı yerden devam edilir.
 * Pencerenin kapatma olayı yok (Esc ya da dışına tıklama kapatmaz); ya giriş yapılır ya da giriş ekranına dönülür.
 */
export default function SessionLostDialog() {
  const { user, sessionLost, login, leave } = useAuth()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const { busy, run } = useBusy()
  if (!user) return null
  // Görünen ad rol adıyla aynıysa iki kez yazılmaz ("Komisyon Başkanı (Komisyon Başkanı)" olmasın).
  const who = user.displayName === user.roleLabel ? user.roleLabel : `${user.roleLabel} (${user.displayName})`

  const submit = () =>
    run(async () => {
      setError(null)
      try {
        // Sunucu yeniden başladıysa güvenlik çerezi de tazelenir.
        await api<void>('/api/auth/csrf')
        await login(user.role, password)
        setPassword('')
      } catch (e) {
        setError((e as Error).message)
      }
    })

  return (
    <Dialog open={!!sessionLost} aria-labelledby="session-lost-title">
      <DialogTitle id="session-lost-title">Oturum kapandı</DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ mb: 2 }}>
          Sunucu yeniden başlatıldı ya da oturumun süresi doldu. Ekrandaki bilgiler silinmedi, ama son değişiklikler
          kaydedilmemiş olabilir. Kaldığınız yerden devam etmek için {who} şifrenizi girin.
        </DialogContentText>
        <Box
          component="form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            if (password) void submit()
          }}
        >
          <TextField type="password" label="Parola" autoComplete="current-password" autoFocus fullWidth
            value={password} onChange={(e) => setPassword(e.target.value)} />
        </Box>
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={leave}>Giriş ekranına dön</Button>
        <Button variant="contained" onClick={() => void submit()} disabled={busy || !password}>
          Giriş yap
        </Button>
      </DialogActions>
    </Dialog>
  )
}
