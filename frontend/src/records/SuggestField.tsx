import Autocomplete from '@mui/material/Autocomplete'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'

type Props = {
  id: string
  label: string
  value: string
  // Önerilebilecek adlar (YÖK Atlas listesinden, 1.6).
  options: string[]
  // Yazılana göre önerilecekler (ör. yazılan harflerle başlayanlar).
  suggest: (options: string[], text: string) => string[]
  // Önerinin altında küçük yazı (ör. "Lisans").
  hint?: (option: string) => string | null
  onChange: (text: string) => void
  onBlur: () => void
  error: boolean
  helperText: string | null
  disabled: boolean
}

/**
 * Yazdıkça öneren yazı kutusu (2.4): "Geldiği üniversite" ve "Fakülte / Bölüm". Yazmaya başlayınca öneriler aşağıda
 * açılır; öneriye tıklanırsa o ad yazılır. Listede olmayan bir ad da yazılabilir ve yazıldığı gibi kaydedilir
 * (kayıttaki alanlar metindir).
 */
export default function SuggestField(props: Props) {
  const { id, label, value, options, suggest, hint, onChange, onBlur, error, helperText, disabled } = props
  return (
    <Autocomplete
      id={id}
      freeSolo
      options={options}
      value={value}
      inputValue={value}
      // Yazılan harfler; öneri seçilince MUI kutuyu seçilen adla doldurur ("reset").
      onInputChange={(_, text, reason) => {
        if (reason !== 'reset' || text !== value) onChange(text)
      }}
      onChange={(_, picked) => onChange(picked ?? '')}
      filterOptions={(all, state) => suggest(all, state.inputValue)}
      // Öneri kendiliğinden seçilmez: Enter ya da kutudan çıkış yazılanı değiştirmez.
      autoHighlight={false}
      autoSelect={false}
      disabled={disabled}
      onBlur={onBlur}
      renderOption={(optionProps, option) => {
        const { key, ...rest } = optionProps
        const small = hint?.(option) ?? null
        return (
          <Box component="li" key={key} {...rest} sx={{ display: 'block !important' }}>
            <Typography variant="body2">{option}</Typography>
            {small && (
              <Typography variant="caption" color="text.secondary">
                {small}
              </Typography>
            )}
          </Box>
        )
      }}
      renderInput={(params) => <TextField {...params} label={label} error={error} helperText={helperText} />}
    />
  )
}
