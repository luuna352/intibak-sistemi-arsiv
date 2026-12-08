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
import { keepIfSame, useAutoRefresh } from '../api/autoRefresh'
import { useBusy } from '../api/busy'
import { api } from '../api/client'
import { CLASS_CHOICES, choicesWith } from '../records/placement'
import {
  EMPTY_TYPE,
  MAX_TYPE_NAME,
  toTypeForm,
  toTypeInput,
  typeFormErrors,
  type ClassRule,
  type TransferType,
  type TypeForm,
} from '../settings/transferTypes'
import ErrorSummary from '../components/ErrorSummary'
import { useErrorSummary, type Problem } from '../components/problems'
import { UNSAVED_WARNING, useUnsavedChanges } from '../components/unsaved'

const NAME_FIELD = 'tur-adi'
const CHOICE_FIELD = 'tur-sinif'

// Ayarlar > Kayıt Türleri (S11). Yeni bir tür (ör. yeni bir af) veritabanına girmeden buradan eklenir. Her türün
// sınıf kuralı vardır: krediye göre ya da sabit sınıf/dönem (DGS: 3. sınıf, 5. dönem). Kayıtta kullanılan tür
// silinmez, pasif yapılır.
export default function TransferTypesPage() {
  const [types, setTypes] = useState<TransferType[]>([])
  // Üstteki kutu: yeni tür ya da düzenlenen tür (editing: düzenlenen türün kimliği).
  const [form, setForm] = useState<TypeForm>(EMPTY_TYPE)
  const [editing, setEditing] = useState<TransferType | null>(null)
  // Ekle / Güncelle: biri sürerken ikincisi başlamaz (çift tıklama aynı türü iki kez eklemesin).
  const { busy, run } = useBusy()
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const load = () =>
    api<TransferType[]>('/api/transfer-types')
      .then((next) => setTypes((prev) => keepIfSame(prev, next)))
      .catch((e: Error) => setMessage({ type: 'error', text: e.message }))

  useEffect(() => {
    void load()
  }, [])

  // 4.2: başka bir üyenin eklediği / değiştirdiği türler sayfa yenilemeden gelir. Üstteki kutuda yazılanlara
  // dokunulmaz (sadece liste yenilenir).
  useAutoRefresh(() => void load())

  // Alanlar Ekle / Güncelle'ye basılınca kırmızı olur (boş formda baştan kırmızı olmasın); üstte özet çıkar (0.5).
  const summary = useErrorSummary()
  // Üstteki kutuda kaydedilmemiş bir şey varsa sayfadan çıkmadan ya da başka türü düzenlemeye geçmeden sorulur (A9).
  const dirty = JSON.stringify(form) !== JSON.stringify(editing ? toTypeForm(editing) : EMPTY_TYPE)
  useUnsavedChanges(dirty)
  const errors = typeFormErrors(form)
  const shown = summary.tried ? errors : { name: null, fixedChoice: null }
  const problems: Problem[] = [
    ...(errors.name ? [{ field: NAME_FIELD, text: errors.name }] : []),
    ...(errors.fixedChoice ? [{ field: CHOICE_FIELD, text: errors.fixedChoice }] : []),
  ]

  function reset() {
    setForm(EMPTY_TYPE)
    setEditing(null)
    summary.reset()
  }

  function startEdit(t: TransferType) {
    if (dirty && !window.confirm(UNSAVED_WARNING)) return
    setEditing(t)
    setForm(toTypeForm(t))
    summary.reset()
    setMessage(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function save() {
    setMessage(null)
    if (!summary.check(problems)) return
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
      if (field === 'classRule' && value === 'BY_CREDIT') next.fixedChoice = ''
      return next
    })
  }

  const ruleChanged =
    editing !== null &&
    (form.classRule !== editing.classRule ||
      (form.classRule === 'FIXED' && form.fixedChoice !== toTypeForm(editing).fixedChoice))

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
      <Box sx={{ maxWidth: 820 }}>
        <ErrorSummary problems={summary.tried ? problems : []} attempt={summary.attempt} />
      </Box>

      <Paper
        component="form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void run(save)
        }}
        sx={{ p: 2, mb: 2, maxWidth: 820 }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
          {editing ? `Türü düzenle: ${editing.name}` : 'Yeni tür ekle'}
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <TextField id={NAME_FIELD} label="Tür adı" value={form.name} onChange={set('name')} sx={{ flex: '1 1 240px' }}
            error={shown.name !== null}
            helperText={shown.name ?? 'Örn. Yatay geçiş, Dikey geçiş (DGS), Af'}
            slotProps={{ htmlInput: { maxLength: MAX_TYPE_NAME + 1 } }} />
          <TextField select label="Sınıf kuralı" value={form.classRule} onChange={set('classRule')}
            sx={{ width: 180 }}>
            {(['BY_CREDIT', 'FIXED'] as ClassRule[]).map((r) => (
              <MenuItem key={r} value={r}>
                {r === 'BY_CREDIT' ? 'Krediye göre' : 'Sabit sınıf'}
              </MenuItem>
            ))}
          </TextField>
          {/* Seçenekler formdaki "Yerleşeceği sınıf / dönem" ile aynı. */}
          {form.classRule === 'FIXED' && (
            <TextField select id={CHOICE_FIELD} label="Sınıf / dönem" value={form.fixedChoice}
              onChange={set('fixedChoice')} sx={{ width: 220 }} error={shown.fixedChoice !== null}
              helperText={shown.fixedChoice ?? ' '}>
              {(form.fixedChoice === '' ? CLASS_CHOICES : choicesWith(form.fixedChoice)).map((c) => (
                <MenuItem key={c.value} value={c.value}>
                  {c.classLevel}. Sınıf / {c.semester}. Dönem
                </MenuItem>
              ))}
            </TextField>
          )}
        </Box>
        {ruleChanged && editing.recordCount > 0 && (
          <Alert severity="info" sx={{ mt: 1 }}>
            Bu tür {editing.recordCount} kayıtta kullanılıyor. Kural değişince o kayıtlardaki sınıf kendiliğinden
            değişmez; kayıt açılınca "Yeniden hesapla" düğmesi çıkar.
          </Alert>
        )}
        <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
          <Button type="submit" variant="contained" disabled={busy}>
            {editing ? 'Güncelle' : 'Ekle'}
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
                  <Button size="small" disabled={busy} onClick={() => void run(() => setActive(t, !t.active))}>
                    {t.active ? 'Pasif yap' : 'Aktif yap'}
                  </Button>
                  {/* Kayıtta kullanılan tür silinemez; pasif yapılır. */}
                  {t.recordCount === 0 && (
                    <Button size="small" color="error" disabled={busy} onClick={() => void run(() => remove(t))}>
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
