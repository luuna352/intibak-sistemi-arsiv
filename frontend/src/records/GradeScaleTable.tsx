import { memo } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import {
  emptyScaleRow,
  hasScaleInput,
  lettersMissingFromScale,
  scaleFieldId,
  scaleOverlapWarnings,
  validateGradeScale,
  type EditScale,
} from './gradeScale'

type Props = {
  rows: EditScale[]
  onChange: (rows: EditScale[]) => void
  onFillYalova?: () => void
  // Öğrencinin ders listesindeki notlar: tabloda olmayan harfleri göstermek için.
  grades: (string | null)[]
  disabled?: boolean
}

/**
 * Öğrencinin geldiği üniversitenin not tablosu: her satırda harf ve puan aralığı (transkriptin altında/arkasında
 * yazar). Boş bırakılırsa notlar doğrudan seçilen PT
 * tablosunda aranır (docs/eslestirme-kurallari.md "Not çevirme").
 */
function GradeScaleTable({ rows, onChange, onFillYalova, grades, disabled }: Props) {
  const missing = lettersMissingFromScale(rows, grades)
  const hasInput = rows.some(hasScaleInput)
  const validation = validateGradeScale(rows)
  const overlaps = scaleOverlapWarnings(rows)

  const update = (key: string, field: 'letter' | 'minScore' | 'maxScore', value: string) =>
    onChange(rows.map((r) => (r.key === key ? { ...r, [field]: value } : r)))

  return (
    <Box sx={{ mb: 2 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
        Öğrencinin not tablosu (geldiği üniversite)
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Transkriptteki not tablosundan her harfin puan aralığını yazın. Öğrenci lehine aralığın üst puanı alınır ve
        seçilen PT tablosundan (puan için PT1) Yalova notuna çevrilir. Örnek: BB 73-80 → 80 puan → PT1. Boş bırakılırsa
        not doğrudan PT tablosunda aranır. {onFillYalova &&
          "Geldiği üniversite 100'lük puanı Yalova ile aynı aralıklarla harflendiriyorsa “Yalova ile aynı” ile tabloyu doldurabilirsiniz."}
      </Typography>
      {rows.map((r) => {
        const err = validation.rowErrors.get(r.key)
        return (
          <Box key={r.key} sx={{ display: 'flex', gap: 1, mb: 1, alignItems: 'flex-start' }}>
            <TextField id={scaleFieldId(r.key, 'letter')} size="small" label="Harf" value={r.letter}
              disabled={disabled} sx={{ width: 90 }} error={!!err?.letter} helperText={err?.letter}
              onChange={(e) => update(r.key, 'letter', e.target.value)} />
            <TextField id={scaleFieldId(r.key, 'minScore')} size="small" label="Alt puan" value={r.minScore}
              disabled={disabled} sx={{ width: 100 }} error={!!err?.minScore} helperText={err?.minScore}
              slotProps={{ htmlInput: { inputMode: 'decimal' } }}
              onChange={(e) => update(r.key, 'minScore', e.target.value)} />
            <TextField id={scaleFieldId(r.key, 'maxScore')} size="small" label="Üst puan" value={r.maxScore}
              disabled={disabled} sx={{ width: 100 }} error={!!err?.maxScore} helperText={err?.maxScore}
              slotProps={{ htmlInput: { inputMode: 'decimal' } }}
              onChange={(e) => update(r.key, 'maxScore', e.target.value)} />
            <IconButton aria-label={`${r.letter || 'satırı'} sil`} disabled={disabled} sx={{ mt: 0.5 }}
              onClick={() => onChange(rows.filter((x) => x.key !== r.key))}>
              ✕
            </IconButton>
          </Box>
        )
      })}
      <Button size="small" disabled={disabled} onClick={() => onChange([...rows, emptyScaleRow()])}>
        + Satır ekle
      </Button>
      {onFillYalova && (
        <span title={hasInput ? 'Not tablosunda girilmiş değerler var.' : undefined}>
          <Button size="small" variant="outlined" disabled={disabled || hasInput} onClick={onFillYalova} sx={{ ml: 1 }}>
            Yalova ile aynı
          </Button>
        </span>
      )}
      {overlaps.length > 0 && (
        <Alert severity="warning" sx={{ mt: 1 }}>
          Transkriptteki tabloyu kontrol edin; kayıt engellenmez. Hesap her harfin üst puanını kullandığı için sonuç
          değişmez.
          <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
            {overlaps.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </Box>
        </Alert>
      )}
      {validation.tooManyRows && (
        <Alert severity="error" sx={{ mt: 1 }}>
          {validation.tooManyRows}
        </Alert>
      )}
      {missing.length > 0 && (
        <Alert severity="warning" sx={{ mt: 1 }}>
          Ders listesindeki şu notlar tabloda yok: {missing.join(', ')}. Transkriptteki tabloyu kontrol edin (bu notlar
          doğrudan PT tablosunda aranır).
        </Alert>
      )}
    </Box>
  )
}

// memo: formun başka bir alanına yazınca not tablosu yeniden çizilmez.
export default memo(GradeScaleTable)
