import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import type { ClassChoice } from './placement'
import type { Placement } from './records'

type Props = {
  placement: Placement | undefined
  chosen: ClassChoice | null
  // Seçilen sınıf öneriden farklıysa uyarı metni (classWarning), değilse null.
  warning: string | null
  disabled: boolean
  onChooseSuggested: () => void
  // Sağdaki ayrı kutuda duran onay kutusu ve Kaydet / Word'e aktar düğmeleri.
  actions?: ReactNode
}

const classLabel = (classLevel: number, semester: number) => `${classLevel}. sınıf / ${semester}. dönem`

/**
 * Formun en üstündeki iki kutu (3.4, AC-04). Soldaki: sayılan toplam kredi, sistemin önerdiği sınıf ve gerekçesi,
 * seçilen sınıf. Değerler sunucunun hesabıdır (MatchCalculator.place); sınıf sınırları (30, 60...) burada yazılmaz,
 * gerekçe metniyle sunucudan gelir. Böylece kural değişirse sadece sunucu değişir. Dersler eşleştirildikçe sayfa
 * yenilenmeden güncellenir. Sağdaki: onay kutusu ve kayıt düğmeleri. Kutular sayfayla birlikte kayar, formun üstüne
 * binmez.
 */
export default function PlacementPanel({ placement, chosen, warning, disabled, onChooseSuggested, actions }: Props) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', sm: actions ? 'minmax(0, 1fr) minmax(260px, 340px)' : '1fr' },
        gap: 2,
        mb: 2,
      }}
    >
      <Paper
        role="region"
        aria-label="Kredi ve sınıf"
        sx={{ p: 2.5, borderLeft: 5, borderLeftColor: warning ? 'error.main' : 'primary.main' }}
      >
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1.5, letterSpacing: 0.3 }}>
          Kredi ve sınıf
        </Typography>
        {placement ? (
          <>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 2,
              alignItems: 'end' }}>
              <Value label="Sayılan kredi" value={placement.countedCredit.toLocaleString('tr-TR')} />
              <Value label="Önerilen sınıf" value={classLabel(placement.classLevel, placement.semester)} />
              <Value label="Seçilen sınıf" value={chosen ? classLabel(chosen.classLevel, chosen.semester) : '-'}
                error={warning !== null} />
              {warning && (
                <Button size="small" color="error" variant="outlined" disabled={disabled} onClick={onChooseSuggested}
                  sx={{ textTransform: 'none', justifySelf: 'start' }}>
                  Önerilen sınıfı seç
                </Button>
              )}
            </Box>
            <Divider sx={{ my: 1.5 }} />
            <Typography variant="body2" color="text.secondary">
              {placement.reason}
            </Typography>
            {warning && (
              <Typography variant="body2" color="error" sx={{ mt: 0.5, fontWeight: 500 }}>
                {warning} Kayıt engellenmez; karar komisyonundur.
              </Typography>
            )}
          </>
        ) : (
          <Typography variant="body2" color="text.secondary">
            Sayılan kredi ve önerilen sınıf hesaplanıyor…
          </Typography>
        )}
      </Paper>
      {actions && (
        <Paper role="region" aria-label="Onay ve kayıt" sx={{ p: 2.5 }}>
          <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1, letterSpacing: 0.3 }}>
            Onay ve kayıt
          </Typography>
          {actions}
        </Paper>
      )}
    </Box>
  )
}

function Value({ label, value, error = false }: { label: string; value: string; error?: boolean }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.4 }}>
        {label}
      </Typography>
      <Typography sx={{ fontWeight: 600, fontSize: '1.15rem', lineHeight: 1.3, whiteSpace: 'nowrap' }}
        color={error ? 'error' : 'text.primary'}>
        {value}
      </Typography>
    </Box>
  )
}
