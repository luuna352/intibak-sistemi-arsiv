import { Fragment, memo } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import TableCell from '@mui/material/TableCell'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import DeleteOutlined from '@mui/icons-material/DeleteOutlined'
import KeyboardArrowDown from '@mui/icons-material/KeyboardArrowDown'
import KeyboardArrowRight from '@mui/icons-material/KeyboardArrowRight'

import { courseNumberError } from '../records/courseNumber'
import { NUMBER_FIELDS, numberFieldId, topicCount, topicsOf, type EditRow } from './planRow'

const NUMBER_LABELS = { theory: 'T', practice: 'U', credit: 'Kredi', ects: 'AKTS' } as const
// Sayı kutularının genişliği: ders saatleri (T, U) tek-iki haneli; kredi ve AKTS'de ondalık olabilir (7.5).
const NUMBER_WIDTHS = { theory: 46, practice: 46, credit: 52, ects: 52 } as const

// Konular satırı tablodaki bütün sütunları kaplar (ok + 11 sütun + silme; Grup gizliyse bir eksik).
const COLUMN_COUNT = 13

type Props = {
  row: EditRow
  // Seçilebilecek yarıyıllar ('' = Havuz): sekmenin sınıfına aittir (1. sınıf: 1 ve 2). Sabit dizi verilmeli (memo).
  semesters: string[]
  // Grup sütunu: sekmede grubu yazılı ders yoksa gizlenir (sayfa karar verir).
  showGroup: boolean
  open: boolean
  onChange: (key: number, field: keyof EditRow, value: string) => void
  onToggle: (key: number) => void
  onDelete: (key: number) => void
}

/**
 * Plan tablosunda bir ders satırı (ve açıksa altındaki konular). memo: satırın verisi ya da açık/kapalı durumu
 * değişmedikçe yeniden çizilmez. Böylece bir kutuya harf yazınca 100 küsur satırın hepsi değil, sadece o satır
 * yeniden çizilir; seçmeli havuzu gibi kalabalık sekmelerde yazma gecikmesi kalkar. Bunun çalışması için sayfanın
 * verdiği fonksiyonlar (onChange vb.) her çizimde aynı kalmalı (PlansPage'de useCallback).
 */
function PlanCourseRow({ row: r, semesters, showGroup, open, onChange, onToggle, onDelete }: Props) {
  return (
    // Fragment: ders satırı ve (açıksa) altındaki konular satırı birlikte döner.
    <Fragment>
      <TableRow>
        <TableCell padding="checkbox">
          {/* Ok: dersin konularını hemen altında açar/kapatır. */}
          <IconButton size="small" aria-label={open ? 'Konuları kapat' : 'Konuları aç'} onClick={() => onToggle(r.key)}>
            {open ? <KeyboardArrowDown fontSize="small" /> : <KeyboardArrowRight fontSize="small" />}
          </IconButton>
        </TableCell>
        <TableCell>
          {r.semester === '' ? (
            // Seçmeli havuzu dersinde yarıyıl yok; yerine türü seçilir. Tür değişince ders öbür seçmeli sekmesine geçer.
            <TextField
              select
              size="small"
              value={r.electiveType}
              slotProps={{ htmlInput: { 'aria-label': 'Seçmeli türü' } }}
              onChange={(e) => onChange(r.key, 'electiveType', e.target.value)}
              sx={{ width: 92 }}
            >
              <MenuItem value="TEKNIK">Teknik</MenuItem>
              <MenuItem value="SOSYAL">Sosyal</MenuItem>
            </TextField>
          ) : (
            <TextField
              select
              size="small"
              value={r.semester}
              onChange={(e) => onChange(r.key, 'semester', e.target.value)}
              sx={{ width: 78 }}
            >
              {semesters.map((s) => (
                <MenuItem key={s} value={s}>
                  {s}
                </MenuItem>
              ))}
            </TextField>
          )}
        </TableCell>
        {showGroup && (
          <TableCell>
            <TextField
              size="small"
              value={r.groupName}
              onChange={(e) => onChange(r.key, 'groupName', e.target.value)}
              sx={{ width: 116 }}
            />
          </TableCell>
        )}
        <TableCell>
          <TextField
            size="small"
            value={r.code}
            placeholder="kod yok"
            // Ders kodu büyük harfle yazılır (bsm -> BSM); Türkçe kuralıyla i -> İ (İSG, AİB gibi kodlar var).
            // Büyütülen yazı kutuya burada yazılır ve imleç yerinde bırakılır; yoksa kutu yeni değeri alınca imleç
            // sona atlar (kodun ortasında düzeltme yaparken, A13).
            onChange={(e) => {
              const input = e.target as HTMLInputElement
              const upper = input.value.toLocaleUpperCase('tr-TR')
              if (upper !== input.value) {
                const { selectionStart, selectionEnd } = input
                input.value = upper
                input.setSelectionRange(selectionStart, selectionEnd)
              }
              onChange(r.key, 'code', upper)
            }}
            sx={{ width: 82 }}
          />
        </TableCell>
        <TableCell className="plan-name">
          <TextField
            size="small"
            value={r.name}
            onChange={(e) => onChange(r.key, 'name', e.target.value)}
            sx={{ minWidth: 164 }}
            fullWidth
          />
        </TableCell>
        <TableCell>
          <TextField
            select
            size="small"
            value={r.zs}
            onChange={(e) => onChange(r.key, 'zs', e.target.value)}
            sx={{ width: 54 }}
          >
            <MenuItem value="Z">Z</MenuItem>
            <MenuItem value="S">S</MenuItem>
          </TextField>
        </TableCell>
        <TableCell>
          <TextField
            select
            size="small"
            value={r.language}
            onChange={(e) => onChange(r.key, 'language', e.target.value)}
            sx={{ width: 68 }}
          >
            <MenuItem value="TR">TR</MenuItem>
            <MenuItem value="EN">EN</MenuItem>
          </TextField>
        </TableCell>
        {NUMBER_FIELDS.map((field) => (
          <TableCell key={field}>
            {/* Negatif, 999.9'dan büyük ya da iki ondalıklı sayı anında kırmızı; açıklama üzerine gelince görünür. */}
            <TextField
              id={numberFieldId(r.key, field)}
              size="small"
              value={r[field]}
              error={!!courseNumberError(r[field])}
              slotProps={{ htmlInput: { 'aria-label': NUMBER_LABELS[field], title: courseNumberError(r[field]) ?? undefined } }}
              onChange={(e) => onChange(r.key, field, e.target.value)}
              sx={{ width: NUMBER_WIDTHS[field] }}
            />
          </TableCell>
        ))}
        <TableCell>
          {/* Dersin içeriği (kural 5): formda bu ders seçilince konular kendiliğinden gelir. Burada düzenlenmez,
              sadece gösterilir; içerik üniversitenin ders içerik belgesinden ("İçerik belgesi yükle") gelir. Konu sayısı
              yazılmaz; düğme konuları altta açar / kapatır. */}
          {topicCount(r.content) > 0 ? (
            <Button size="small" sx={{ whiteSpace: 'nowrap' }} onClick={() => onToggle(r.key)}>
              {open ? 'Gizle' : 'Göster'}
            </Button>
          ) : (
            <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
              İçerik yok
            </Typography>
          )}
        </TableCell>
        <TableCell>
          <IconButton size="small" aria-label="Dersi sil" onClick={() => onDelete(r.key)}>
            <DeleteOutlined fontSize="small" />
          </IconButton>
        </TableCell>
      </TableRow>
      {open && (
        // Konular satırı: bütün sütunları kaplar, konular numaralı liste (salt okunur).
        <TableRow sx={{ bgcolor: 'action.hover' }}>
          <TableCell colSpan={showGroup ? COLUMN_COUNT : COLUMN_COUNT - 1}>
            {topicCount(r.content) === 0 ? (
              <Typography variant="body2" color="text.secondary">
                İçerik girilmemiş.
              </Typography>
            ) : (
              <Box component="ol" sx={{ m: 0, pl: 4 }}>
                {topicsOf(r.content).map((topic, i) => (
                  <Typography component="li" variant="body2" key={i}>
                    {topic}
                  </Typography>
                ))}
              </Box>
            )}
          </TableCell>
        </TableRow>
      )}
    </Fragment>
  )
}

export default memo(PlanCourseRow)
