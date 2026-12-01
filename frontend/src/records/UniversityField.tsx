import Autocomplete from '@mui/material/Autocomplete'
import TextField from '@mui/material/TextField'
import { suggestUniversities } from '../settings/institutions'

type Props = {
  id: string
  value: string
  // YÖK Atlas listesindeki üniversite adları (1.6).
  names: string[]
  onChange: (text: string) => void
  onBlur: () => void
  error: boolean
  helperText: string | null
  disabled: boolean
}

/**
 * Formdaki "Geldiği üniversite" kutusu (2.4). Yazmaya başlayınca adı yazılan harflerle başlayan üniversiteler aşağıda
 * önerilir ("o" → O ile başlayanlar, "on" → ONDOKUZ MAYIS ...). Öneriye tıklanırsa o ad yazılır; listede olmayan bir
 * ad da yazılabilir ve yazıldığı gibi kaydedilir (kayıttaki alan metindir).
 */
export default function UniversityField({ id, value, names, onChange, onBlur, error, helperText, disabled }: Props) {
  return (
    <Autocomplete
      id={id}
      freeSolo
      options={names}
      value={value}
      inputValue={value}
      // Yazılan harfler; öneri seçilince MUI kutuyu seçilen adla doldurur ("reset").
      onInputChange={(_, text, reason) => {
        if (reason !== 'reset' || text !== value) onChange(text)
      }}
      onChange={(_, picked) => onChange(picked ?? '')}
      filterOptions={(options, state) => suggestUniversities(options, state.inputValue)}
      // Öneri kendiliğinden seçilmez: Enter ya da kutudan çıkış yazılanı değiştirmez.
      autoHighlight={false}
      autoSelect={false}
      disabled={disabled}
      onBlur={onBlur}
      renderInput={(params) => (
        <TextField {...params} label="Geldiği üniversite" error={error} helperText={helperText} />
      )}
    />
  )
}
