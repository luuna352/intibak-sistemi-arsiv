import { useEffect, useRef, useState } from 'react'
import Alert from '@mui/material/Alert'
import Autocomplete from '@mui/material/Autocomplete'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { keepIfSame, useAutoRefresh } from '../api/autoRefresh'
import { useBusy } from '../api/busy'
import { api, ApiError } from '../api/client'
import ErrorSummary from '../components/ErrorSummary'
import { useErrorSummary, type Problem } from '../components/problems'
import { UNSAVED_WARNING, useUnsavedChanges } from '../components/unsaved'
import {
  cleanName,
  deleteDepartmentQuestion,
  deleteFacultyQuestion,
  deleteUniversityQuestion,
  LEVEL_LABELS,
  MAX_INSTITUTION_NAME,
  nameError,
  searchUniversities,
  type Department,
  type DepartmentLevel,
  type Faculty,
  type University,
} from '../settings/institutions'

const PICK_FIELD = 'universite-sec'
const NAME_FIELD = 'kurum-adi'
const LEVEL_FIELD = 'bolum-duzeyi'

// Açık düzenleme kutusu: neyin eklendiği ya da değiştirildiği. target boşsa yeni ekleme.
type Editor =
  | { kind: 'university'; target: University | null }
  | { kind: 'faculty'; target: Faculty | null }
  | { kind: 'department'; faculty: Faculty; target: Department | null }

type Form = { name: string; level: DepartmentLevel | '' }

const EMPTY_FORM: Form = { name: '', level: '' }

const WHAT: Record<Editor['kind'], string> = { university: 'Üniversite', faculty: 'Fakülte', department: 'Bölüm' }

function initialForm(editor: Editor | null): Form {
  if (!editor?.target) return EMPTY_FORM
  return { name: editor.target.name, level: editor.kind === 'department' ? (editor.target?.level ?? '') : '' }
}

// Ayarlar > Üniversiteler (1.6). Üniversite seçilir; fakülteleri ve bölümleri (lisans / ön lisans) görünür. Her düzeyde
// ekleme, ad değiştirme ve silme. Liste YÖK Atlas'tan geldi; kayıtlar bu listeye bağlı değildir.
export default function UniversitiesPage() {
  const [universities, setUniversities] = useState<University[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  // Fakülteler hangi üniversiteninse onunla birlikte tutulur; başka üniversite seçilince eskisi hiç görünmez.
  const [loaded, setLoaded] = useState<{ universityId: number; faculties: Faculty[] } | null>(null)
  const [editor, setEditor] = useState<Editor | null>(null)
  const [form, setForm] = useState<Form>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  // Ekle / Güncelle / Sil: biri sürerken ikincisi başlamaz (çift tıklama aynı şeyi iki kez eklemesin).
  const { busy, run } = useBusy()
  const summary = useErrorSummary()
  // Hızlı üniversite değiştirince eski üniversitenin geç gelen fakülteleri yenisinin yerine yazılmasın.
  const shownId = useRef<number | null>(null)

  const selected = universities.find((u) => u.id === selectedId) ?? null
  const faculties = loaded !== null && loaded.universityId === selectedId ? loaded.faculties : []

  const loadUniversities = () =>
    api<University[]>('/api/universities')
      .then((next) => setUniversities((prev) => keepIfSame(prev, next)))
      .catch((e: Error) => setMessage({ type: 'error', text: e.message }))

  const loadFaculties = (id: number) =>
    api<Faculty[]>(`/api/universities/${id}/faculties`)
      .then((next) => {
        if (shownId.current !== id) return
        setLoaded((prev) =>
          prev?.universityId === id ? { universityId: id, faculties: keepIfSame(prev.faculties, next) }
            : { universityId: id, faculties: next })
      })
      .catch((e: Error) => {
        if (shownId.current !== id) return
        if (e instanceof ApiError && e.status === 404) {
          // Başka bir üye bu üniversiteyi silmiş.
          setSelectedId(null)
          setMessage({ type: 'error', text: 'Seçili üniversite listeden silinmiş.' })
        } else {
          setMessage({ type: 'error', text: e.message })
        }
      })

  useEffect(() => {
    void loadUniversities()
  }, [])

  useEffect(() => {
    shownId.current = selectedId
    if (selectedId !== null) void loadFaculties(selectedId)
  }, [selectedId])

  // 4.2: başka bir üyenin değişikliği sayfa yenilemeden gelir. Açık düzenleme kutusunda yazılanlara dokunulmaz.
  useAutoRefresh(() => {
    void loadUniversities()
    if (selectedId !== null) void loadFaculties(selectedId)
  })

  // Düzenleme kutusunda kaydedilmemiş bir şey varsa sayfadan çıkmadan ya da başka şeye geçmeden sorulur (A9).
  const dirty = editor !== null && JSON.stringify(form) !== JSON.stringify(initialForm(editor))
  useUnsavedChanges(dirty)

  const what = editor ? WHAT[editor.kind] : ''
  const errors = {
    name: editor ? nameError(form.name, what) : null,
    level: editor?.kind === 'department' && form.level === '' ? 'Lisans ya da ön lisans seçilmeli' : null,
  }
  const shown = summary.tried ? errors : { name: null, level: null }
  const problems: Problem[] = [
    ...(errors.name ? [{ field: NAME_FIELD, text: errors.name }] : []),
    ...(errors.level ? [{ field: LEVEL_FIELD, text: errors.level }] : []),
  ]

  const leaveEditor = () => !dirty || window.confirm(UNSAVED_WARNING)

  function open(next: Editor | null) {
    if (!leaveEditor()) return
    setEditor(next)
    setForm(initialForm(next))
    setFormError(null)
    summary.reset()
    setMessage(null)
  }

  // Vazgeç: yazılanlar bilerek bırakılır, sorulmaz.
  function close() {
    setEditor(null)
    setForm(EMPTY_FORM)
    setFormError(null)
    summary.reset()
  }

  function pick(u: University | null) {
    if (!leaveEditor()) return
    setEditor(null)
    setForm(EMPTY_FORM)
    summary.reset()
    setMessage(null)
    setSelectedId(u?.id ?? null)
  }

  async function reload() {
    await loadUniversities()
    if (shownId.current !== null) await loadFaculties(shownId.current)
  }

  async function save() {
    if (!editor) return
    setFormError(null)
    if (!summary.check(problems)) return
    const name = cleanName(form.name)
    const target = editor.target
    try {
      let savedName: string
      if (editor.kind === 'university') {
        const saved = target
          ? await api<University>(`/api/universities/${target.id}`, { method: 'PUT', body: { name } })
          : await api<University>('/api/universities', { method: 'POST', body: { name } })
        savedName = saved.name
        if (!target) {
          shownId.current = saved.id
          setSelectedId(saved.id)
        }
      } else if (editor.kind === 'faculty') {
        const saved = target
          ? await api<Faculty>(`/api/faculties/${target.id}`, { method: 'PUT', body: { name } })
          : await api<Faculty>(`/api/universities/${selectedId}/faculties`, { method: 'POST', body: { name } })
        savedName = saved.name
      } else {
        const body = { name, level: form.level }
        const saved = target
          ? await api<Department>(`/api/departments/${target.id}`, { method: 'PUT', body })
          : await api<Department>(`/api/faculties/${editor.faculty.id}/departments`, { method: 'POST', body })
        savedName = saved.name
      }
      setMessage({ type: 'success', text: `"${savedName}" ${target ? 'güncellendi' : 'eklendi'}.` })
      setEditor(null)
      setForm(EMPTY_FORM)
      summary.reset()
      await reload()
    } catch (e) {
      // Hata kutunun içinde kalır; yazılan silinmez (ör. "zaten var" deyince ad düzeltilip yeniden denenir).
      setFormError((e as Error).message)
    }
  }

  async function remove(question: string, path: string, name: string, after?: () => void) {
    if (!leaveEditor() || !window.confirm(question)) return
    setMessage(null)
    try {
      await api(path, { method: 'DELETE' })
      setEditor(null)
      setForm(EMPTY_FORM)
      after?.()
      setMessage({ type: 'success', text: `"${name}" silindi.` })
      await reload()
    } catch (e) {
      setMessage({ type: 'error', text: (e as Error).message })
    }
  }

  // Düzenleme kutusu, değiştirilen şeyin hemen altında açılır.
  function editorBox() {
    if (!editor) return null
    const target = editor.target
    const title =
      editor.kind === 'university'
        ? target ? `Üniversitenin adını değiştir: ${target.name}` : 'Yeni üniversite ekle'
        : editor.kind === 'faculty'
          ? target ? `Fakültenin adını değiştir: ${target.name}` : `${selected?.name ?? ''} için yeni fakülte`
          : target ? `Bölümü düzenle: ${target.name}` : `${editor.faculty.name} için yeni bölüm`
    return (
      <Paper
        component="form"
        noValidate
        variant="outlined"
        onSubmit={(e) => {
          e.preventDefault()
          void run(save)
        }}
        sx={{ p: 2, my: 1.5, borderColor: 'primary.main' }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
          {title}
        </Typography>
        <ErrorSummary problems={summary.tried ? problems : []} attempt={summary.attempt} />
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <TextField id={NAME_FIELD} label={`${what} adı`} value={form.name} autoFocus
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} sx={{ flex: '1 1 320px' }}
            error={shown.name !== null} helperText={shown.name ?? ' '}
            slotProps={{ htmlInput: { maxLength: MAX_INSTITUTION_NAME + 1 } }} />
          {editor.kind === 'department' && (
            <TextField select id={LEVEL_FIELD} label="Düzey" value={form.level} sx={{ width: 160 }}
              onChange={(e) => setForm((f) => ({ ...f, level: e.target.value as DepartmentLevel }))}
              error={shown.level !== null} helperText={shown.level ?? ' '}>
              {(Object.keys(LEVEL_LABELS) as DepartmentLevel[]).map((l) => (
                <MenuItem key={l} value={l}>
                  {LEVEL_LABELS[l]}
                </MenuItem>
              ))}
            </TextField>
          )}
        </Box>
        {formError && (
          <Alert severity="error" sx={{ mb: 1 }}>
            {formError}
          </Alert>
        )}
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button type="submit" variant="contained" disabled={busy}>
            {target ? 'Güncelle' : 'Ekle'}
          </Button>
          <Button onClick={close}>Vazgeç</Button>
        </Box>
      </Paper>
    )
  }

  const isEditing = (kind: Editor['kind'], id: number | null) =>
    editor?.kind === kind && (editor.target?.id ?? null) === id

  return (
    <Box sx={{ maxWidth: 900 }}>
      <Typography variant="h5">AYARLAR · Üniversiteler</Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Üniversite, fakülte ve bölüm listesi YÖK Atlas'tan (2026 YKS kılavuzu, lisans ve ön lisans) alındı. Listede
        olmayan bir üniversite (ör. YÖS ile gelinen yabancı üniversite) ya da kapanmış bir bölüm buradan eklenir.
        Kayıtlar bu listeye bağlı değildir: buradan silmek ya da ad değiştirmek kayıtları değiştirmez.
      </Typography>

      <Paper sx={{ p: 2, mb: 2 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <Autocomplete<University, false, false, false>
            id={PICK_FIELD}
            options={universities}
            value={selected}
            onChange={(_, u) => pick(u)}
            filterOptions={(options, state) => searchUniversities(options, state.inputValue)}
            getOptionLabel={(u) => u.name}
            isOptionEqualToValue={(a, b) => a.id === b.id}
            noOptionsText="Uyan üniversite yok"
            renderOption={(props, u) => {
              const { key, ...optionProps } = props
              return (
                <Box component="li" key={key} {...optionProps} sx={{ display: 'block !important' }}>
                  <Typography variant="body2">{u.name}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {u.facultyCount} fakülte · {u.departmentCount} bölüm
                  </Typography>
                </Box>
              )
            }}
            renderInput={(params) => (
              <TextField {...params} label="Üniversite" placeholder="Adından bir parça yazın (ör. yalova)" />
            )}
            sx={{ flex: '1 1 420px' }}
          />
          <Button variant="outlined" onClick={() => open({ kind: 'university', target: null })}>
            Yeni üniversite ekle
          </Button>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Listede {universities.length} üniversite var.
        </Typography>
        {isEditing('university', null) && editorBox()}
      </Paper>

      {message && (
        <Alert severity={message.type} sx={{ mb: 2 }} onClose={() => setMessage(null)}>
          {message.text}
        </Alert>
      )}

      {selected && (
        <Paper sx={{ p: 2 }}>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            <Box sx={{ flex: '1 1 300px' }}>
              <Typography variant="h6">{selected.name}</Typography>
              <Typography variant="body2" color="text.secondary">
                {selected.facultyCount} fakülte · {selected.departmentCount} bölüm
              </Typography>
            </Box>
            <Button size="small" variant="outlined" onClick={() => open({ kind: 'faculty', target: null })}>
              Fakülte ekle
            </Button>
            <Button size="small" onClick={() => open({ kind: 'university', target: selected })}>
              Adını değiştir
            </Button>
            <Button size="small" color="error" disabled={busy}
              onClick={() => void run(() => remove(deleteUniversityQuestion(selected),
                `/api/universities/${selected.id}`, selected.name, () => {
                  shownId.current = null
                  setSelectedId(null)
                }))}>
              Sil
            </Button>
          </Box>
          {(isEditing('university', selected.id) || isEditing('faculty', null)) && editorBox()}

          {loaded?.universityId === selectedId && faculties.length === 0 && (
            <Typography color="text.secondary" sx={{ mt: 2 }}>
              Bu üniversitede fakülte yok.
            </Typography>
          )}
          {faculties.map((f) => (
            <Box key={f.id} component="section" aria-label={f.name}
              sx={{ mt: 2, border: 1, borderColor: 'divider', borderRadius: 1 }}>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center', px: 1.5, py: 1,
                bgcolor: 'action.hover' }}>
                <Typography sx={{ fontWeight: 600, flex: '1 1 260px' }}>
                  {f.name}{' '}
                  <Typography component="span" variant="body2" color="text.secondary">
                    · {f.departments.length} bölüm
                  </Typography>
                </Typography>
                <Button size="small" onClick={() => open({ kind: 'department', faculty: f, target: null })}>
                  Bölüm ekle
                </Button>
                <Button size="small" onClick={() => open({ kind: 'faculty', target: f })}>
                  Adını değiştir
                </Button>
                <Button size="small" color="error" disabled={busy}
                  onClick={() => void run(() => remove(deleteFacultyQuestion(f), `/api/faculties/${f.id}`, f.name))}>
                  Sil
                </Button>
              </Box>
              {(isEditing('faculty', f.id) || (editor?.kind === 'department' && editor.faculty.id === f.id
                && editor.target === null)) && <Box sx={{ px: 1.5 }}>{editorBox()}</Box>}
              {f.departments.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ px: 1.5, py: 1 }}>
                  Bu fakültede bölüm yok.
                </Typography>
              ) : (
                <Table size="small">
                  <TableBody>
                    {f.departments.map((d) => (
                      <TableRow key={d.id} selected={isEditing('department', d.id)}>
                        <TableCell sx={{ width: '100%' }}>
                          {d.name}
                          {isEditing('department', d.id) && editorBox()}
                        </TableCell>
                        <TableCell>
                          <Chip size="small" variant="outlined" label={LEVEL_LABELS[d.level]}
                            color={d.level === 'LISANS' ? 'primary' : 'default'} />
                        </TableCell>
                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                          <Button size="small" onClick={() => open({ kind: 'department', faculty: f, target: d })}>
                            Düzenle
                          </Button>
                          <Button size="small" color="error" disabled={busy}
                            onClick={() => void run(() => remove(deleteDepartmentQuestion(d),
                              `/api/departments/${d.id}`, d.name))}>
                            Sil
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Box>
          ))}
        </Paper>
      )}
    </Box>
  )
}
