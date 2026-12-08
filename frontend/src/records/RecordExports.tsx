import { useEffect, useState } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { useBusy } from '../api/busy'
import { api } from '../api/client'
import { formatSize } from './documents'

/** Backend'deki bir Word çıktısının özeti (V18; dosyanın kendisi indirilirken gelir). */
export type ExportSummary = {
  id: number
  version: number
  fileName: string
  sizeBytes: number
  createdByName: string
  createdAt: string
}

type Props = {
  recordId: number
  // Değişince liste yeniden okunur ("Kaydet ve Word'e aktar" sonrası yeni çıktı görünsün).
  refreshKey: number
  // Kayıt son çıktıdan sonra değiştirildi mi ("Değiştiriliyor" durumu): eski Word ekrandakinden farklı olabilir.
  changedSinceExport: boolean
  // Kayıt kilitli (Word'e aktarılmış) ya da iptalse arşivden silme kapalıdır.
  disabled?: boolean
}

/**
 * Formdaki "Word çıktıları" listesi: kaydın her "Word'e aktar"ıyla üretilen dosya sistemde saklanır (en yenisi üstte).
 * İmzaya giden form sonradan da aynen indirilebilir; kayıt değiştirilip yeniden aktarılınca eskisi silinmez, ancak
 * kayıt kilitli/iptal değilse kullanıcı gereksiz çıktıyı arşivden silebilir.
 */
export default function RecordExports({ recordId, refreshKey, changedSinceExport, disabled = false }: Props) {
  const [exports, setExports] = useState<ExportSummary[]>([])
  const [loadError, setLoadError] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const { busy, run } = useBusy()

  useEffect(() => {
    api<ExportSummary[]>(`/api/records/${recordId}/exports`)
      .then((list) => {
        setExports(list)
        setLoadError(null)
        setDeleteError(null)
      })
      .catch((e: Error) => setLoadError(e.message))
  }, [recordId, refreshKey])

  function remove(exp: ExportSummary) {
    if (!window.confirm(`${exp.version}. çıktı (${exp.fileName}) arşivden silinecek. Devam edilsin mi?`)) {
      return
    }
    void run(async () => {
      setDeleteError(null)
      try {
        await api<void>(`/api/records/${recordId}/exports/${exp.id}`, { method: 'DELETE' })
        setExports((prev) => prev.filter((item) => item.id !== exp.id))
      } catch (e) {
        setDeleteError((e as Error).message)
      }
    })
  }

  if (loadError) return <Alert severity="error">Word çıktıları okunamadı: {loadError}</Alert>
  if (exports.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        Henüz Word çıktısı alınmadı.
      </Typography>
    )
  }
  return (
    <Box>
      {changedSinceExport && (
        <Alert severity="warning" sx={{ mb: 1 }}>
          Kayıt son Word çıktısından sonra değiştirildi; aşağıdaki dosyalar eski halini gösterir.
        </Alert>
      )}
      {exports.map((e) => (
        <Box key={e.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 0.5 }}>
          <Typography variant="body2">
            {/* GET bağlantısı: oturum çerezi gider, dosya "indir" olarak gelir (Content-Disposition: attachment). */}
            <Link href={`/api/records/${recordId}/exports/${e.id}/file`}>
              {e.version}. çıktı: {e.fileName}
            </Link>{' '}
            · {formatSize(e.sizeBytes)} · {e.createdByName} · {new Date(e.createdAt).toLocaleString('tr-TR')}
          </Typography>
          <Button size="small" color="error" disabled={disabled || busy} onClick={() => remove(e)}>
            Sil
          </Button>
        </Box>
      ))}
      {deleteError && (
        <Alert severity="error" sx={{ mt: 1 }}>
          {deleteError}
        </Alert>
      )}
    </Box>
  )
}
