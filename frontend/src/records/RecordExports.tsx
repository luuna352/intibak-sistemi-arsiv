import { useEffect, useState } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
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
}

/**
 * Formdaki "Word çıktıları" listesi: kaydın her "Word'e aktar"ıyla üretilen dosya sistemde saklanır (en yenisi üstte).
 * İmzaya giden form sonradan da aynen indirilebilir; kayıt değiştirilip yeniden aktarılınca eskisi silinmez.
 */
export default function RecordExports({ recordId, refreshKey, changedSinceExport }: Props) {
  const [exports, setExports] = useState<ExportSummary[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api<ExportSummary[]>(`/api/records/${recordId}/exports`)
      .then((list) => {
        setExports(list)
        setError(null)
      })
      .catch((e: Error) => setError(e.message))
  }, [recordId, refreshKey])

  if (error) return <Alert severity="error">Word çıktıları okunamadı: {error}</Alert>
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
        <Typography key={e.id} variant="body2" sx={{ mb: 0.5 }}>
          {/* GET bağlantısı: oturum çerezi gider, dosya "indir" olarak gelir (Content-Disposition: attachment). */}
          <Link href={`/api/records/${recordId}/exports/${e.id}/file`}>
            {e.version}. çıktı: {e.fileName}
          </Link>{' '}
          · {formatSize(e.sizeBytes)} · {e.createdByName} · {new Date(e.createdAt).toLocaleString('tr-TR')}
        </Typography>
      ))}
    </Box>
  )
}
