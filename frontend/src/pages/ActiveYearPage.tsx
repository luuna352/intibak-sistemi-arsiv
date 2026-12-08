import { useState } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Paper from '@mui/material/Paper'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useBusy } from '../api/busy'
import { api } from '../api/client'
import ErrorSummary from '../components/ErrorSummary'
import { useErrorSummary, type Problem } from '../components/problems'
import { useUnsavedChanges } from '../components/unsaved'
import { MAX_YEAR, MIN_YEAR, useActiveYear, yearError, type ActiveYear } from '../settings/activeYear'

const YEAR_FIELD = 'aktif-yil'

// Ayarlar > Aktif eğitim-öğretim yılı (mockup: ekran 7). İlk yıl yazılır, ikinci yıl otomatik bir fazlasıdır.
export default function ActiveYearPage() {
  const { activeYear, setActiveYear } = useActiveYear()
  // Kutudaki metin; boşsa kayıtlı değer gösterilir. Kullanıcı yazınca kendi metni geçerli olur.
  const [input, setInput] = useState<string | null>(null)
  const { busy, run } = useBusy()
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const text = input ?? (activeYear ? String(activeYear.startYear) : '')
  // Geçerlilik her zaman kutudaki metne göre; kırmızı uyarı ise kullanıcı yazmaya başlayınca gösterilir. Yıl daha
  // yüklenmemişken kutu boştur: önizleme çıkmaz, düğme pasif kalır ama kutu kırmızı olmaz.
  const invalid = yearError(text)
  const error = input === null ? null : invalid
  const year = invalid ? null : Number(text.trim())
  // Yazarken canlı önizleme: 2026 -> 2026-2027. Hatalı yılda önizleme yok.
  const preview = year === null ? '' : `${year}-${year + 1}`
  const summary = useErrorSummary()
  // Kutuya kayıtlı yıldan farklı bir şey yazılıp Güncelle'ye basılmadıysa sayfadan çıkmadan önce sorulur (A9).
  useUnsavedChanges(input !== null && input.trim() !== (activeYear ? String(activeYear.startYear) : ''))
  const problems: Problem[] = invalid ? [{ field: YEAR_FIELD, text: `İlk yıl: ${invalid}` }] : []

  async function save() {
    setMessage(null)
    // Hatalı yılda hiçbir şey gönderilmez; kutu kırmızı olur, üstte özet çıkar (0.5).
    if (!summary.check(problems) || year === null) {
      setInput(text) // kutu kırmızı görünsün
      return
    }
    summary.reset()
    try {
      const saved = await api<ActiveYear>('/api/settings/active-year', {
        method: 'PUT',
        body: { startYear: year },
      })
      setActiveYear(saved)
      setInput(null)
      setMessage({ type: 'success', text: `Aktif yıl ${saved.label} olarak kaydedildi.` })
    } catch (e) {
      setMessage({ type: 'error', text: (e as Error).message })
    }
  }

  return (
    <>
      <Typography variant="h5">AYARLAR · Aktif Eğitim-Öğretim Yılı</Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Tek bir yerde tutulur. Bir üye değiştirince giriş yapan herkes yeni yılı görür.
      </Typography>

      {message && (
        <Alert severity={message.type} sx={{ mb: 2, maxWidth: 620 }} onClose={() => setMessage(null)}>
          {message.text}
        </Alert>
      )}
      <Box sx={{ maxWidth: 620 }}>
        <ErrorSummary problems={summary.tried ? problems : []} attempt={summary.attempt} />
      </Box>

      {/* form: kutudayken Enter da kaydeder (Güncelle'ye basmakla aynı). Hatalı yılda save() bir şey göndermez. */}
      <Paper
        component="form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void run(save)
        }}
        sx={{ p: 2, mb: 2, maxWidth: 420 }}
      >
        {/* type="number" değil: tarayıcı 2026.5 ve 2e3'ü sessizce kabul ediyordu. Metin alınır, kurala göre denetlenir.
            Uzunluk sınırı da yok: 2026.5 sessizce 2026'ya kesilmesin, uyarı görünsün. */}
        <TextField
          id={YEAR_FIELD}
          label="İlk yıl"
          fullWidth
          value={text}
          onChange={(e) => setInput(e.target.value)}
          error={error !== null}
          helperText={error ?? `${MIN_YEAR} ile ${MAX_YEAR} arasında bir yıl, örn. 2026`}
          slotProps={{ htmlInput: { inputMode: 'numeric' } }}
        />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          Aktif yıl (otomatik)
        </Typography>
        <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>
          {preview || '-'}
        </Typography>
        {/* Sadece yıl daha yüklenmemişken kapalı; hatalı yılda açık kalır, basınca ne yapılacağı söylenir. */}
        <Button type="submit" variant="contained" disabled={busy || (activeYear === null && input === null)}>
          Güncelle
        </Button>
        {activeYear?.updatedByName && activeYear.updatedAt && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Son değiştiren: {activeYear.updatedByName} · {new Date(activeYear.updatedAt).toLocaleString('tr-TR')}
          </Typography>
        )}
      </Paper>

      <Paper sx={{ p: 2, maxWidth: 620 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
          Aktif yıl, ders planı eşleştirmesini belirler
        </Typography>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Sınıf</TableCell>
              <TableCell>Öğrencilerin başlama yılı</TableCell>
              <TableCell>Kullanılacak ders planı</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {activeYear?.classPlans.map((p) => (
              <TableRow key={p.classLevel}>
                <TableCell>{p.classLevel}. Sınıf</TableCell>
                <TableCell>{p.startYear}</TableCell>
                {/* Sistemde gerçekten olan plan: o yılınki yoksa en yakın eski plan, hiç yoksa uyarı. */}
                <TableCell sx={p.planLabel ? undefined : { color: 'error.main', fontWeight: 600 }}>
                  {p.planLabel ?? 'Plan yok'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          İlgili yılın planı yüklenmemişse en yakın eski plan kullanılır. Planlar Ayarlar &gt; Ders Plan ve İçerikleri sayfasından
          yüklenir.
        </Typography>
      </Paper>
    </>
  )
}
