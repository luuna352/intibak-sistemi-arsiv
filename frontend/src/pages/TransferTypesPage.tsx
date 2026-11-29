import { useEffect, useState } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { api } from '../api/client'
import {
  CLASS_LEVELS,
  EMPTY_TYPE,
  MAX_TYPE_NAME,
  semestersOf,
  toTypeForm,
  toTypeInput,
  typeFormError,
  type ClassRule,
  type TransferType,
  type TypeForm,
} from '../settings/transferTypes'

// Ayarlar > Kayıt Türleri (S11). Yeni bir tür (ör. yeni bir af) veritabanına girmeden buradan eklenir. Her türün
// sınıf kuralı vardır: krediye göre ya da sabit sınıf/dönem (DGS: 3. sınıf, 5. dönem). Kayıtta kullanılan tür
// silinmez, pasif yapılır.
export default function TransferTypesPage() {
  const [types, setTypes] = useState<TransferType[]>([])
  // Üstteki kutu: yeni tür ya da düzenlenen tür (editing: düzenlenen türün kimliği).
  const [form, setForm] = useState<TypeForm>(EMPTY_TYPE)
  const [editing, setEditing] = useState<TransferType | null>(null)
  const [tried, setTried] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const load = () =>
    api<TransferType[]>('/api/transfer-types')
      .then(setTypes)
      .catch((e: Error) => setMessage({ type: 'error', text: e.message }))

  useEffect(() => {
    void load()
  }, [])

  const error = typeFormError(form)
  const shownError = tried ? error : null

  function reset() {
    setForm(EMPTY_TYPE)
    setEditing(null)
    setTried(false)
  }

  function startEdit(t: TransferType) {
    setEditing(t)
    setForm(toTypeForm(t))
    setTried(false)
    setMessage(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function save() {
    setTried(true)
    if (error) return
    setMessage(null)
    try {
      const saved = editing
        ? await api<TransferType>(`/api/transfer-types/${editing.id}`, {
            method: 'PUT',
            body: toTypeInput(form, editing.active),
          })
        : await api<TransferType>('/api/transfer-types', { method: 'POST', body: toTypeInput(form, true) })
      setMessage({ type: 'success', text: `"${saved.name}" ${editing ? 'güncellendi' : 'eklendi'}.` })
      reset()
      await load()
    } catch (e) {
      setMessage({ type: 'error', text: (e as Error).message })
    }
  }

  async function setActive(t: TransferType, active: boolean) {
    setMessage(null)
    try {
      await api<TransferType>(`/api/transfer-types/${t.id}`, { method: 'PUT', body: toTypeInput(toTypeForm(t), active) })
      setMessage({
        type: 'success',
        text: active
          ? `"${t.name}" yeniden aktif: yeni kayıtlarda seçilebilir.`
          : `"${t.name}" pasif yapıldı: yeni kayıtlarda seçilemez, onu kullanan kayıtlar değişmez.`,
      })
      if (editing?.id === t.id) reset()
      await load()
    } catch (e) {
      setMessage({ type: 'error', text: (e as Error).message })
    }
  }

  async function remove(t: TransferType) {
    if (!window.confirm(`"${t.name}" silinsin mi? Bu işlem geri alınamaz.`)) return
    setMessage(null)
    try {
      await api(`/api/transfer-types/${t.id}`, { method: 'DELETE' })
      setMessage({ type: 'success', text: `"${t.name}" silindi.` })
      if (editing?.id === t.id) reset()
      await load()
    } catch (e) {
      setMessage({ type: 'error', text: (e as Error).message })
    }
  }

  const set = (field: keyof TypeForm) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setForm((f) => {
      const next = { ...f, [field]: value }
      // Sınıf değişince dönem o sınıfın ilk dönemi olur (3. sınıf -> 5. dönem).
      if (field === 'fixedClassLevel') next.fixedSemester = String(semestersOf(Number(value))[0])
      if (field === 'classRule' && value === 'BY_CREDIT') {
        next.fixedClassLevel = ''
        next.fixedSemester = ''
      }
      return next
    })
  }

  const ruleChanged =
    editing !== null &&
    (form.classRule !== editing.classRule ||
      (form.classRule === 'FIXED' &&
        (form.fixedClassLevel !== String(editing.fixedClassLevel) ||
          form.fixedSemester !== String(editing.fixedSemester))))

  return (
    <>
      <Typography variant="h5">AYARLAR · Kayıt Türleri</Typography>
      <Typography color="text.secondary" sx={{ mb: 2, maxWidth: 820 }}>
        Formdaki "Geçiş türü" listesi buradan gelir. Her türün sınıf kuralı vardır: krediye göre (sayılan Yalova
        kredisi 30'dan az 1. sınıf, 30-60 arası 2. sınıf, 60'tan fazla 3. sınıf) ya da sabit sınıf ve dönem (ör. DGS:
        3. sınıf, 5. dönem). Komisyon formda sınıfı yine kendisi değiştirebilir.
      </Typography>

      {message && (
        <Alert severity={message.type} sx={{ mb: 2, maxWidth: 820 }} onClose={() => setMessage(null)}>
          {message.text}
        </Alert>
      )}

      <Paper
        component="form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
        sx={{ p: 2, mb: 2, maxWidth: 820 }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
          {editing ? `Türü düzenle: ${editing.name}` : 'Yeni tür ekle'}
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <TextField label="Tür adı" value={form.name} onChange={set('name')} sx={{ flex: '1 1 240px' }}
            error={shownError?.startsWith('Tür adı') ?? false}
            helperText={shownError?.startsWith('Tür adı') ? shownError : 'Örn. Yatay geçiş, Dikey geçiş (DGS), Af'}
            slotProps={{ htmlInput: { maxLength: MAX_TYPE_NAME + 1 } }} />
          <TextField select label="Sınıf kuralı" value={form.classRule} onChange={set('classRule')}
            sx={{ width: 180 }}>
            {(['BY_CREDIT', 'FIXED'] as ClassRule[]).map((r) => (
              <MenuItem key={r} value={r}>
                {r === 'BY_CREDIT' ? 'Krediye göre' : 'Sabit sınıf'}
              </MenuItem>
            ))}
          </TextField>
          {form.classRule === 'FIXED' && (
            <>
              <TextField select label="Sınıf" value={form.fixedClassLevel} onChange={set('fixedClassLevel')}
                sx={{ width: 120 }} error={shownError === 'Sınıf seçilmeli'}
                helperText={shownError === 'Sınıf seçilmeli' ? shownError : ' '}>
                {CLASS_LEVELS.map((c) => (
                  <MenuItem key={c} value={String(c)}>
                    {c}. sınıf
                  </MenuItem>
                ))}
              </TextField>
              <TextField select label="Dönem" value={form.fixedSemester} onChange={set('fixedSemester')}
                sx={{ width: 120 }} disabled={form.fixedClassLevel === ''} error={shownError === 'Dönem seçilmeli'}
                helperText={shownError === 'Dönem seçilmeli' ? shownError : ' '}>
                {(form.fixedClassLevel === '' ? [] : semestersOf(Number(form.fixedClassLevel))).map((s) => (
                  <MenuItem key={s} value={String(s)}>
                    {s}. dönem
                  </MenuItem>
                ))}
              </TextField>
            </>
          )}
        </Box>
        {ruleChanged && editing.recordCount > 0 && (
          <Alert severity="info" sx={{ mt: 1 }}>
            Bu tür {editing.recordCount} kayıtta kullanılıyor. Kural değişince o kayıtlardaki sınıf kendiliğinden
            değişmez; kayıt açılınca "Yeniden hesapla" düğmesi çıkar.
          </Alert>
        )}
        <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
          <Button type="submit" variant="contained">
            {editing ? 'Kaydet' : 'Ekle'}
          </Button>
          {editing && <Button onClick={reset}>Vazgeç</Button>}
        </Box>
      </Paper>

      <Paper sx={{ maxWidth: 820, overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Tür adı</TableCell>
              <TableCell>Sınıf kuralı</TableCell>
              <TableCell>Kullanan kayıt</TableCell>
              <TableCell>Durum</TableCell>
              <TableCell align="right">İşlem</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {types.map((t) => (
              <TableRow key={t.id} selected={editing?.id === t.id}>
                <TableCell sx={t.active ? undefined : { color: 'text.secondary' }}>{t.name}</TableCell>
                <TableCell>{t.placementLabel}</TableCell>
                <TableCell>{t.recordCount}</TableCell>
                <TableCell>
                  <Chip size="small" label={t.active ? 'Aktif' : 'Pasif'} color={t.active ? 'success' : 'default'} />
                </TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  <Button size="small" onClick={() => startEdit(t)}>
                    Düzenle
                  </Button>
                  <Button size="small" onClick={() => void setActive(t, !t.active)}>
                    {t.active ? 'Pasif yap' : 'Aktif yap'}
                  </Button>
                  {/* Kayıtta kullanılan tür silinemez; pasif yapılır. */}
                  {t.recordCount === 0 && (
                    <Button size="small" color="error" onClick={() => void remove(t)}>
                      Sil
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1, maxWidth: 820 }}>
        Pasif tür yeni kayıtlarda seçilemez; onu kullanan eski kayıtlar ve Word çıktıları değişmez. Hiçbir kayıtta
        kullanılmayan tür silinebilir.
      </Typography>
    </>
  )
}
