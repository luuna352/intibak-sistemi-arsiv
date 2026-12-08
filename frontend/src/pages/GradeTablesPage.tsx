import { useEffect, useRef, useState } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import DeleteOutlined from '@mui/icons-material/DeleteOutlined'
import { keepIfSame, useAutoRefresh } from '../api/autoRefresh'
import { useBusy } from '../api/busy'
import { api, ApiError } from '../api/client'
import GradeTableHead from '../grades/GradeTableHead'
import {
  GRADE_SYSTEMS,
  SYSTEM_OPTIONS,
  emptyEditRow,
  gridSx,
  scoreCoverageError,
  tableNameError,
  toEditRow,
  toRowInput,
  twoDecimals,
  validateRows,
  type EditRow,
  type GradeRow,
  type GradeSystem,
  type RowValidation,
} from '../grades/gradeTable'
import ErrorSummary from '../components/ErrorSummary'
import { useErrorSummary, type Problem } from '../components/problems'
import { UNSAVED_WARNING, useUnsavedChanges } from '../components/unsaved'

const TABLE_NAME_FIELD = 'tablo-adi'
const sourceField = (row: number) => `not-satiri-${row}`
const numberField = (row: number) => `not-sayisi-${row}`
const targetField = (row: number) => `hedef-not-${row}`

// Backend'deki GradeTableService kayıtlarıyla aynı alanlar.
type Summary = { id: number; code: string; name: string; system: GradeSystem; rowCount: number; version: number }
type Detail = {
  id: number
  code: string
  name: string
  system: GradeSystem
  description: string | null
  createdByName: string
  createdAt: string
  updatedByName: string | null
  updatedAt: string | null
  version: number
  rows: GradeRow[]
}
type YalovaGrade = { letter: string; points: number }

// Ayarlar > Not dönüşüm tabloları (mockup: ekran 6). Tablolar Senato İntibak Esasları EK-1'deki gibi görünür:
// her tablo sadece kendi not sisteminin sütunlarını gösterir. Burada sadece kaydedilir; intibak formunda seçilen
// tablo öğrencinin notunu Yalova notuna çevirmek için kullanılır.
export default function GradeTablesPage() {
  const [tables, setTables] = useState<Summary[]>([])
  const [grades, setGrades] = useState<YalovaGrade[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [detail, setDetail] = useState<Detail | null>(null)
  const [name, setName] = useState('')
  const [rows, setRows] = useState<EditRow[]>([])
  const [deletedRows, setDeletedRows] = useState<{ row: EditRow; index: number }[]>([])
  const requestEpoch = useRef(0)
  const currentSelection = useRef<number | null>(null)
  // Yeni tablo oluşturulduktan hemen sonra setSelectedId'nin gereksiz GET ile ilk boş satırı silmesini önler.
  const skipFetchForId = useRef<number | null>(null)
  // Yeni tablo oluşturma: çift tıklama iki tablo açmasın.
  const { busy, run } = useBusy()
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [newOpen, setNewOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newSystem, setNewSystem] = useState<GradeSystem | ''>('')
  const [newTried, setNewTried] = useState(false)

  // Seçili tablonun bilgisini ekrana koyar (ad kutusu + düzenlenebilir satırlar).
  function show(d: Detail) {
    setDetail(d)
    setName(d.name)
    setRows(d.rows.map((r) => toEditRow(d.system, r)))
  }

  // Açılışta: tablo listesi ve Yalova harf notları; ilk tablo seçilir.
  useEffect(() => {
    Promise.all([api<Summary[]>('/api/grade-tables'), api<YalovaGrade[]>('/api/grade-tables/yalova-grades')])
      .then(([list, yalova]) => {
        setTables(list)
        setGrades(yalova)
        if (list.length > 0) setSelectedId(list[0].id)
      })
      .catch((e: Error) => setMessage({ type: 'error', text: e.message }))
  }, [])

  // Seçim değişince o tablonun satırları yüklenir.
  useEffect(() => {
    currentSelection.current = selectedId
    requestEpoch.current += 1
    let cancelled = false
    if (selectedId === null) return
    if (skipFetchForId.current === selectedId) {
      skipFetchForId.current = null
      return
    }
    api<Detail>(`/api/grade-tables/${selectedId}`)
      .then((d) => { if (!cancelled && currentSelection.current === d.id) show(d) })
      .catch((e: Error) => setMessage({ type: 'error', text: e.message }))
    return () => { cancelled = true }
  }, [selectedId])

  // Kaydedilmemiş değişiklik: ad ya da satırlar kayıtlı halinden farklı. Tamamen boş satırlar sayılmaz (yeni
  // tabloda doldurmak için eklenen boş satır değişiklik değildir).
  const filled = (list: EditRow[]) => list.filter((r) => r.source.trim() || r.number.trim() || r.targetLetter)
  const dirty =
    detail !== null &&
    (name !== detail.name ||
      JSON.stringify(filled(rows)) !== JSON.stringify(filled(detail.rows.map((r) => toEditRow(detail.system, r)))))

  // Menüden başka sayfaya geçerken, çıkış yaparken, sayfa yenilenip kapatılırken sorulur (A9).
  useUnsavedChanges(dirty)

  // Kaydedilmemiş değişiklik varsa başka tabloya geçmeden sorulur; vazgeçilirse ekran olduğu gibi kalır.
  const canLeave = () => !dirty || window.confirm(UNSAVED_WARNING)

  // 4.2: başka bir üyenin değişikliği sayfa yenilemeden gelir. Tablo listesi her zaman yenilenir; açık tablo sadece
  // kaydedilmemiş değişiklik yokken (yazılanlar silinmesin). Cevap gelince de bakılır: bu arada yazmaya
  // başlandıysa ya da başka tabloya geçildiyse gelen veri ekrana konmaz.
  const now = useRef({ dirty, detail, selectedId })
  useEffect(() => {
    now.current = { dirty, detail, selectedId }
  })
  useAutoRefresh(() => {
    api<Summary[]>('/api/grade-tables')
      .then((list) => setTables((prev) => keepIfSame(prev, list)))
      .catch(() => {})
    const shown = now.current.detail
    if (!shown || now.current.dirty) return
    const epoch = requestEpoch.current
    api<Detail>(`/api/grade-tables/${shown.id}`)
      .then((d) => {
        const cur = now.current
        if (epoch === requestEpoch.current && cur.selectedId === d.id && !cur.dirty && cur.detail?.id === d.id && JSON.stringify(cur.detail) !== JSON.stringify(d)) show(d)
      })
      .catch(() => {})
  })

  // Tüm not sistemleri için tablo adı, satır kuralları ve 100'lük kapsama uyarıları (GradeTableService ile aynı).
  const isScore = detail?.system === 'SCORE'
  const nameError = detail ? tableNameError(name) : null
  const rowValidations: RowValidation[] = detail ? validateRows(detail.system, rows) : []
  const coverageError = isScore && rows.length > 0 ? scoreCoverageError(rows) : null
  // Güncelle hiç kapanmaz: hata varken basılırsa gönderilmez, üstte özet çıkar (0.5).
  const problems: Problem[] = detail
    ? [
        ...(nameError ? [{ field: TABLE_NAME_FIELD, text: nameError }] : []),
        ...(rows.length === 0 ? [{ text: 'Tabloda en az bir satır olmalı.' }] : []),
        ...rowValidations.flatMap((v, i) => {
          const list: Problem[] = []
          const sourceErr = v.sourceImmediate ?? v.sourceRequired
          if (sourceErr) list.push({ field: sourceField(i), text: `${i + 1}. satır: ${sourceErr}` })
          if (v.numberImmediate) list.push({ field: numberField(i), text: `${i + 1}. satır: ${v.numberImmediate}` })
          if (v.targetRequired) list.push({ field: targetField(i), text: `${i + 1}. satır: ${v.targetRequired}` })
          return list
        }),
        ...(coverageError ? [{ text: `Puan aralıkları 0-100 arasını eksiksiz ve çakışmadan kapsamalı: ${coverageError}` }] : []),
      ]
    : []
  const summary = useErrorSummary()
  const newNameError = tableNameError(newName)
  const newSystemError = newSystem ? null : 'Not sistemi seçilmeli.'
  const shownNewNameError = newTried || newName.trim().length > 200 ? newNameError : null
  const shownNewSystemError = newTried ? newSystemError : null

  const pointsOf = (letter: string) => {
    const g = grades.find((x) => x.letter === letter)
    return g ? twoDecimals(g.points) : ''
  }

  function updateRow(index: number, field: keyof EditRow, value: string) {
    setRows(rows.map((r, i) => (i === index ? { ...r, [field]: value } : r)))
  }

  async function reloadList() {
    setTables(await api<Summary[]>('/api/grade-tables'))
  }

  async function save() {
    if (!detail) return
    setMessage(null)
    if (!summary.check(problems)) return
    summary.reset()
    try {
      const saved = await api<Detail>(`/api/grade-tables/${detail.id}`, {
        method: 'PUT',
        body: { name, rows: rows.map((r) => toRowInput(detail.system, r)), version: detail.version },
      })
      requestEpoch.current += 1
      if (currentSelection.current === saved.id) {
        show(saved)
        setDeletedRows([])
      }
      await reloadList()
      setMessage({ type: 'success', text: `${saved.code} kaydedildi.` })
    } catch (e) {
      setMessage({ type: 'error', text: (e as ApiError).status === 409
        ? 'Tablo başka biri tarafından değiştirildi. Yazdıklarınız korundu; güncel tabloyu kontrol edip yeniden deneyin.'
        : (e as Error).message })
    }
  }

  function closeNewDialog() {
    setNewOpen(false)
    setNewTried(false)
  }

  async function createTable() {
    setMessage(null)
    setNewTried(true)
    if (newNameError || newSystemError) return
    try {
      const created = await api<Detail>('/api/grade-tables', {
        method: 'POST',
        body: { name: newName, system: newSystem },
      })
      setNewOpen(false)
      setNewName('')
      setNewTried(false)
      summary.reset()
      setNewSystem('')
      const prevSelectedId = currentSelection.current
      requestEpoch.current += 1
      currentSelection.current = created.id
      setDetail(null)
      setName('')
      setRows([])
      setDeletedRows([])
      await reloadList()
      if (prevSelectedId !== created.id) {
        skipFetchForId.current = created.id
      }
      setSelectedId(created.id)
      // Yeni tablo boş gelir; doldurmaya başlamak için bir boş satır eklenir.
      show(created)
      setRows([emptyEditRow()])
      setMessage({ type: 'success', text: `${created.code} açıldı. Satırları doldurup Güncelle'ye basın.` })
    } catch (e) {
      setMessage({ type: 'error', text: (e as Error).message })
    }
  }

  function deleteRow(index: number) {
    const deleted = rows[index]
    if (!deleted) return
    setDeletedRows((previous) => [...previous, { row: deleted, index }])
    setRows((previous) => previous.filter((_, i) => i !== index))
  }

  function undoDelete() {
    const last = deletedRows[deletedRows.length - 1]
    if (!last) return
    setRows((previous) => {
      const next = [...previous]
      next.splice(last.index, 0, last.row)
      return next
    })
    setDeletedRows(deletedRows.slice(0, -1))
  }

  // "Diğer üniversite" hücreleri: tablonun not sistemine göre bir ya da iki kutu.
  function sourceInputs(system: GradeSystem, r: EditRow, i: number) {
    const v = rowValidations[i]
    const sourceError = v ? (v.sourceImmediate ?? (summary.tried ? v.sourceRequired : null)) : null
    if (system === 'SCORE') {
      return (
        <TableCell align="center">
          <TextField id={sourceField(i)} size="small" value={r.source} placeholder="90-100 ya da DEVAMSIZ"
            error={sourceError !== null}
            helperText={sourceError} onChange={(e) => updateRow(i, 'source', e.target.value)} sx={{ width: 200 }} />
        </TableCell>
      )
    }
    const numberError = v?.numberImmediate ?? null
    return (
      <>
        <TableCell align="center">
          <TextField id={sourceField(i)} size="small" value={r.source} placeholder={system === 'LETTER' ? 'A1' : 'A-'}
            error={sourceError !== null}
            helperText={sourceError}
            onChange={(e) => updateRow(i, 'source', e.target.value)} sx={{ width: 140 }} />
        </TableCell>
        {system === 'LETTER_NUMBER' && (
          <TableCell align="center">
            <TextField id={numberField(i)} size="small" value={r.number} placeholder="3.70"
              error={numberError !== null}
              helperText={numberError}
              onChange={(e) => updateRow(i, 'number', e.target.value)} sx={{ width: 130 }} />
          </TableCell>
        )}
      </>
    )
  }

  return (
    <>
      <Typography variant="h5">AYARLAR · Not Dönüşüm Tabloları</Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        PT1, PT2, PT3 Senato İntibak Esasları EK-1'deki üç tablodur. Burada sadece kaydedilir; intibak formunda seçilen
        tablo öğrencinin notunu Yalova notuna çevirir. Başka bir not sistemi çıkarsa yeni tablo eklenir; değerler
        dekanlık/senato kararlarına bakılarak elle girilir.
      </Typography>

      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center', mb: 2 }}>
        <TextField
          select
          size="small"
          label="Tablo"
          value={selectedId ?? ''}
          onChange={(e) => {
            if (!canLeave()) return
            summary.reset()
            setDeletedRows([])
            const nextId = Number(e.target.value)
            skipFetchForId.current = null
            requestEpoch.current += 1
            currentSelection.current = nextId
            setDetail(null)
            setName('')
            setRows([])
            setSelectedId(nextId)
          }}
          sx={{ minWidth: 300 }}
        >
          {tables.map((t) => (
            <MenuItem key={t.id} value={t.id}>
              {t.code} · {t.name}
            </MenuItem>
          ))}
        </TextField>
        <Button variant="contained" onClick={() => { if (canLeave()) { setNewTried(false); setNewOpen(true) } }}>
          + Yeni Puan Tablosu Ekle
        </Button>
      </Box>

      {message && (
        <Alert severity={message.type} sx={{ mb: 2 }} onClose={() => setMessage(null)}>
          {message.text}
        </Alert>
      )}
      {deletedRows.length > 0 && (
        <Alert severity="info" sx={{ mb: 2 }} action={<Button color="inherit" size="small" onClick={undoDelete}>Geri al</Button>}>
          Silinen satır kaydedilmedi.
        </Alert>
      )}
      <ErrorSummary problems={summary.tried ? problems : []} attempt={summary.attempt} />

      {detail && (
        // Form: bir kutuda Enter'a basınca tablo kaydedilir (Güncelle ile aynı). Hatalı satır varken Enter da
        // Güncelle de bir şey göndermez; üstte özet çıkar.
        <Box
          component="form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void run(save)
          }}
        >
          <TextField
            id={TABLE_NAME_FIELD}
            label={`${detail.code} adı`}
            size="small"
            value={name}
            error={nameError !== null}
            helperText={nameError}
            onChange={(e) => setName(e.target.value)}
            sx={{ mb: 1, minWidth: 360 }}
          />
          {/* Not sistemi tablo açılırken seçilir; sütunlar ve satır kuralları buna göredir. */}
          <Typography variant="body2" sx={{ mb: 0.5 }}>
            <b>Not sistemi:</b> {GRADE_SYSTEMS[detail.system].label}. {GRADE_SYSTEMS[detail.system].description}
          </Typography>
          {detail.description && (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Kaynak: {detail.description}
            </Typography>
          )}

          <Paper sx={{ overflowX: 'auto', mb: 2, display: 'inline-block', maxWidth: '100%' }}>
            <Table size="small" sx={gridSx}>
              <GradeTableHead system={detail.system} withAction />
              <TableBody>
                {rows.map((r, i) => {
                  const targetError = summary.tried ? (rowValidations[i]?.targetRequired ?? null) : null
                  return (
                    <TableRow key={i}>
                      {sourceInputs(detail.system, r, i)}
                      <TableCell align="center">
                        <TextField
                          id={targetField(i)}
                          select
                          size="small"
                          value={r.targetLetter}
                          error={targetError !== null}
                          helperText={targetError}
                          onChange={(e) => updateRow(i, 'targetLetter', e.target.value)}
                          sx={{ width: 120 }}
                        >
                          {grades.map((g) => (
                            <MenuItem key={g.letter} value={g.letter}>
                              {g.letter}
                            </MenuItem>
                          ))}
                        </TextField>
                      </TableCell>
                      {/* Sayı girilmez: seçilen Yalova harfinden gelir (AA = 4.00 ...). */}
                      <TableCell align="center" sx={{ minWidth: 70 }}>
                        {pointsOf(r.targetLetter)}
                      </TableCell>
                      <TableCell align="center">
                        <IconButton size="small" aria-label="Satırı sil" onClick={() => deleteRow(i)}>
                          <DeleteOutlined fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </Paper>
          {coverageError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              Puan aralıkları 0-100 arasını eksiksiz ve çakışmadan kapsamalı: {coverageError}
            </Alert>
          )}

          <Box sx={{ display: 'flex', gap: 2, mb: 1 }}>
            <Button variant="outlined" onClick={() => setRows([...rows, emptyEditRow()])}>
              + Satır ekle
            </Button>
            <Button type="submit" variant="contained" disabled={busy}>
              Güncelle
            </Button>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Oluşturan: {detail.createdByName}
            {detail.updatedByName &&
              detail.updatedAt &&
              ` · Son değiştiren: ${detail.updatedByName} · ${new Date(detail.updatedAt).toLocaleString('tr-TR')}`}
          </Typography>
        </Box>
      )}

      <Alert severity="warning" sx={{ mb: 1 }}>
        Not eşleştirmeyi kişisel takdirle yapmak hukuki sorumluluk doğurur. Tablolar dekanlık/fakülte kurulu ve senato
        esaslarına tam uygun olmalıdır.
      </Alert>
      <Typography variant="body2" color="text.secondary">
        Puan aralıkları üst üste binemez. Puan iki aralığın arasında kalırsa öğrenci lehine üstteki aralığın notu
        verilir. Hiçbir tablo uymuyorsa iş dekanlığa/manuel incelemeye aktarılır.
      </Typography>

      <Dialog open={newOpen} onClose={closeNewDialog} fullWidth maxWidth="sm">
        <DialogTitle>Yeni puan tablosu</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            label="Tablo adı (örn. 10'luk not sistemi)"
            value={newName}
            error={shownNewNameError !== null}
            helperText={shownNewNameError}
            onChange={(e) => setNewName(e.target.value)}
            sx={{ mt: 1, mb: 2 }}
          />
          {/* Tablonun sütunları bu seçime göre olur; sonradan değiştirilemez. */}
          <TextField
            select
            fullWidth
            label="Karşı üniversitenin not sistemi"
            value={newSystem}
            error={shownNewSystemError !== null}
            onChange={(e) => setNewSystem(e.target.value as GradeSystem)}
            helperText={
              shownNewSystemError ??
              (newSystem ? GRADE_SYSTEMS[newSystem].description : 'Tablonun sütunları buna göre belirlenir.')
            }
          >
            {SYSTEM_OPTIONS.map((o) => (
              <MenuItem key={o.value} value={o.value}>
                {o.label}
              </MenuItem>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeNewDialog}>Vazgeç</Button>
          <Button variant="contained" onClick={() => run(createTable)} disabled={busy}>
            Oluştur
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
