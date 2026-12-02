import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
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
  // Panelin sağında duran düğmeler (formdaki onay kutusu, Kaydet, Word'e aktar): kaydırınca da görünür.
  actions?: ReactNode
}

const classLabel = (classLevel: number, semester: number) => `${classLevel}. sınıf / ${semester}. dönem`

/**
 * Formun en üstünde, sayfa kaydırılınca da görünen panel (3.4, AC-04): sayılan toplam kredi, sistemin önerdiği sınıf
 * ve gerekçesi, seçilen sınıf. Değerler sunucunun hesabıdır (MatchCalculator.place); sınıf sınırları (30, 60...)
 * burada yazılmaz, gerekçe metniyle sunucudan gelir. Böylece kural değişirse sadece sunucu değişir. Dersler
 * eşleştirildikçe sayfa yenilenmeden güncellenir (önizleme her değişiklikte yeniden hesaplanır).
 */
export default function PlacementPanel({ placement, chosen, warning, disabled, onChooseSuggested, actions }: Props) {
  return (
    <Paper
      elevation={3}
      role="region"
      aria-label="Kredi ve sınıf"
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: 10,
        mb: 2,
        px: 2,
        py: 1,
        borderLeft: 5,
        borderColor: warning ? 'error.main' : 'primary.main',
        display: 'flex',
        gap: 2,
        flexWrap: 'wrap',
        alignItems: 'center',
      }}
    >
      <Box sx={{ flex: '1 1 380px', minWidth: 0 }}>
        {placement ? (
          <>
            <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', alignItems: 'center' }}>
              <Value label="Sayılan kredi" value={placement.countedCredit.toLocaleString('tr-TR')} />
              <Value label="Önerilen sınıf" value={classLabel(placement.classLevel, placement.semester)} />
              <Value label="Seçilen sınıf" value={chosen ? classLabel(chosen.classLevel, chosen.semester) : '-'}
                error={warning !== null} />
              {warning && (
                <Button size="small" color="error" variant="outlined" disabled={disabled} onClick={onChooseSuggested}>
                  Önerilen sınıfı seç
                </Button>
              )}
            </Box>
            <Typography variant="body2" color="text.secondary">
              {placement.reason}
            </Typography>
            {warning && (
              <Typography variant="body2" color="error" sx={{ fontWeight: 600 }}>
                {warning} Kayıt engellenmez; karar komisyonundur.
              </Typography>
            )}
          </>
        ) : (
          <Typography variant="body2" color="text.secondary">
            Sayılan kredi ve önerilen sınıf hesaplanıyor…
          </Typography>
        )}
      </Box>
      {actions && <Box sx={{ flex: '0 1 auto', ml: 'auto', maxWidth: 560 }}>{actions}</Box>}
    </Paper>
  )
}

function Value({ label, value, error = false }: { label: string; value: string; error?: boolean }) {
  return (
    <Typography component="div" sx={{ display: 'flex', gap: 0.75, alignItems: 'baseline' }}>
      <Typography component="span" variant="body2" color="text.secondary">
        {label}:
      </Typography>
      <Typography component="span" sx={{ fontWeight: 700, fontSize: '1.1rem' }} color={error ? 'error' : 'text.primary'}>
        {value}
      </Typography>
    </Typography>
  )
}
