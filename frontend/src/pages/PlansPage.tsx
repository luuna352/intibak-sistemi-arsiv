import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Tab from '@mui/material/Tab'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableFooter from '@mui/material/TableFooter'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Tabs from '@mui/material/Tabs'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { keepIfSame, useAutoRefresh } from '../api/autoRefresh'
import { useBusy } from '../api/busy'
import { api, ApiError } from '../api/client'
import ContentImportDialog, { type ContentProposal } from '../curriculum/ContentImportDialog'
import PlanCourseRow from '../curriculum/PlanCourseRow'
import { duplicateCodes, languageMismatches, NUMBER_FIELDS, NUMBER_NAMES, numberFieldId, type EditRow, type ElectiveType } from '../curriculum/planRow'
import ErrorSummary from '../components/ErrorSummary'
import { useErrorSummary, type Problem } from '../components/problems'
import { UNSAVED_WARNING, useUnsavedChanges } from '../components/unsaved'
import { courseNumberError } from '../records/courseNumber'
import { useActiveYear } from '../settings/activeYear'

// Backend'deki CurriculumService kayıtlarıyla aynı alanlar.
type Summary = { id: number; startYear: number; label: string; sourceFileName: string | null; courseCount: number; version: number }
type Course = {
  semester: number | null
  groupName: string | null
  code: string | null
  name: string
  compulsory: boolean
  language: 'TR' | 'EN'
  theoryHours: number | null
  practiceHours: number | null
  credit: number
  ects: number
  // Dersin içeriği, her satır bir konu (boşsa girilmemiş).
  content: string | null
  // Seçmeli havuzu dersinin türü; yarıyıl dersinde null.
  electiveType: ElectiveType | null
}
type Detail = {
  id: number
  startYear: number
  label: string
  sourceFileName: string | null
  createdByName: string
  createdAt: string
  updatedByName: string | null
  updatedAt: string | null
  version: number
  courses: Course[]
}
type Resolution = { requestedYear: number; requestedLabel: string; planId: number | null; planLabel: string | null; exact: boolean }

// Ekranda düzenlenen ders satırı (EditRow) ve konu sayma curriculum/planRow.ts'te.

// Sekmeler: 1-4. sınıf (her sınıf 2 yarıyıl) ve yarıyılı olmayan seçmeli havuzları, türüne göre iki sekme: teknik
// seçmeliler (T) ve sosyal seçmeliler (S; 2025-2026 planında adı "üniversite seçmeli").
type TabKey = '1' | '2' | '3' | '4' | 'T' | 'S'
const TABS: { key: TabKey; label: string }[] = [
  { key: '1', label: '1. Sınıf' },
  { key: '2', label: '2. Sınıf' },
  { key: '3', label: '3. Sınıf' },
  { key: '4', label: '4. Sınıf' },
  { key: 'T', label: 'Teknik seçmeliler' },
  { key: 'S', label: 'Sosyal seçmeliler' },
]
const isPoolTab = (tab: TabKey) => tab === 'T' || tab === 'S'
const POOL_TYPE: Record<'T' | 'S', ElectiveType> = { T: 'TEKNIK', S: 'SOSYAL' }

// Her sekmede seçilebilecek yarıyıllar: sınıf sekmesinde sadece o sınıfın iki yarıyılı, havuz sekmesinde "Havuz".
// Ders başka sınıfa taşınacaksa o sınıfın sekmesinde yeniden eklenir.
const SEMESTERS: Record<TabKey, string[]> = {
  '1': ['1', '2'], '2': ['3', '4'], '3': ['5', '6'], '4': ['7', '8'], T: [''], S: [''],
}

let nextKey = 1
const str = (n: number | null) => (n === null ? '' : String(n))

const toEdit = (c: Course): EditRow => ({
  key: nextKey++,
  semester: str(c.semester),
  groupName: c.groupName ?? '',
  code: c.code ?? '',
  name: c.name,
  zs: c.compulsory ? 'Z' : 'S',
  language: c.language,
  theory: str(c.theoryHours),
  practice: str(c.practiceHours),
  credit: str(c.credit),
  ects: str(c.ects),
  content: c.content ?? '',
  electiveType: c.electiveType ?? '',
})

// Ekrandaki satırlar kayıtlı planla aynı değilse (satır anahtarları hariç) kaydedilmemiş değişiklik vardır.
function planEdited(rows: EditRow[], d: Detail): boolean {
  const plain = (list: EditRow[]) => JSON.stringify(list.map((r) => ({ ...r, key: 0 })))
  return plain(rows) !== plain(d.courses.map(toEdit))
}

// "3,5" gibi Türkçe virgüllü yazımı da kabul eder; boş kutu = değer yok (null).
const toNumber = (s: string): number | null => (s.trim() === '' ? null : Number(s.replace(',', '.')))

// Bir satırın hangi sekmede görüneceği: 1-2. yarıyıl -> 1. sınıf ...; yarıyıl boşsa türüne göre seçmeli sekmesi.
function tabOf(row: EditRow): TabKey {
  if (row.semester === '') return row.electiveType === 'TEKNIK' ? 'T' : 'S'
  return String(Math.ceil(Number(row.semester) / 2)) as TabKey
}

type Total = { title: string; t: number; u: number; credit: number; ects: number }

// Sınıf sekmesinin yarıyıl toplamları. Toplam dosyadan okunmaz, ekrandaki derslerden hesaplanır.
// Yarıyılda grup (örn. "İME'ye gidenler / gitmeyenler") varsa her grup için ayrı toplam: grupsuz ortak dersler
// + o grubun dersleri.
// En sonda sınıfın (yılın) toplamı: iki yarıyılın toplamı. Bir yarıyılda birden çok grup varsa her bileşim için
// ayrı yıl toplamı çıkar (örn. 7. yarıyıl + 8. yarıyıl İME'ye gidenler).
// Plan tablosunun görünümü: sağa kaydırmadan sığsın diye hücre boşlukları dar; üstte sabit kalan başlıklar büyük,
// kalın ve renkli zeminli (aşağı kaydırınca satırlarla karışmasın; zemin opak olmalı, altından satır görünmesin).
// Sütunlar kutuları kadar dar kalır (width 1%), artan genişliğin hepsini Ders adı sütunu alır (plan-name).
// İlk ve son sütunda kenardan biraz fazla boşluk var (silme düğmesi kaydırma çubuğuna yapışmasın). Toplam satırları
// derslerden kalın bir çizgiyle ayrılır; yıl toplamı başlıktaki renkle vurgulanır. Toplam rakamları üstteki kutulardaki
// rakamlarla aynı hizada: hücre boşluğu + kutunun iç boşluğu.
const CELL_PX = 6
const INPUT_PX = 8
const PLAN_TABLE_SX = {
  '& .MuiTableCell-root': { px: `${CELL_PX}px`, width: '1%' },
  '& .MuiTableCell-root:first-of-type': { pl: 1 },
  '& .MuiTableCell-root:last-of-type': { pr: 1.5 },
  '& .MuiTableCell-root.plan-name': { width: 'auto' },
  '& .MuiTableBody-root .MuiTableCell-root': { py: 0.5 },
  '& .MuiTableBody-root .MuiTableRow-root:hover': { bgcolor: 'action.hover' },
  '& .MuiTableFooter-root .MuiTableCell-root': {
    fontWeight: 700,
    fontSize: '0.875rem',
    color: 'text.primary',
    bgcolor: '#f4f7fa',
    py: 1,
  },
  '& .MuiTableFooter-root .MuiTableCell-root.plan-total': { fontSize: '1rem', pl: `${CELL_PX + INPUT_PX}px` },
  '& .MuiTableFooter-root .MuiTableRow-root:first-of-type .MuiTableCell-root': {
    borderTop: 2,
    borderTopColor: 'primary.main',
  },
  '& .MuiTableFooter-root .MuiTableRow-root:last-of-type .MuiTableCell-root': { bgcolor: '#dce7f1' },
  '& .MuiOutlinedInput-input:not(.MuiSelect-select)': { px: 1 },
  '& .MuiSelect-select': { pl: 1 },
  '& .MuiTableHead-root .MuiTableCell-root': {
    fontWeight: 700,
    fontSize: '0.95rem',
    color: 'text.primary',
    bgcolor: '#dce7f1',
    borderBottom: 2,
    borderBottomColor: 'primary.main',
    whiteSpace: 'nowrap',
    py: 1.25,
  },
} as const

function semesterTotals(rows: EditRow[], tab: TabKey): Total[] {
  if (isPoolTab(tab)) return []
  const totals: Total[] = []
  const first = Number(tab) * 2 - 1
  const perSemester: Total[][] = []
  for (const semester of [first, first + 1]) {
    const semesterTotalsList: Total[] = []
    perSemester.push(semesterTotalsList)
    const inSemester = rows.filter((r) => r.semester === String(semester))
    const common = inSemester.filter((r) => r.groupName.trim() === '')
    const groups = [...new Set(inSemester.map((r) => r.groupName.trim()).filter((g) => g !== ''))]
    const variants = groups.length === 0 ? [{ title: '', rows: common }] : groups.map((g) => ({
      title: ` (${g})`,
      rows: [...common, ...inSemester.filter((r) => r.groupName.trim() === g)],
    }))
    for (const v of variants) {
      const sum = (pick: (r: EditRow) => string) => v.rows.reduce((acc, r) => acc + (toNumber(pick(r)) ?? 0), 0)
      const total = {
        title: `${semester}. yarıyıl${v.title} toplamı`,
        t: sum((r) => r.theory),
        u: sum((r) => r.practice),
        credit: sum((r) => r.credit),
        ects: sum((r) => r.ects),
      }
      totals.push(total)
      semesterTotalsList.push(total)
    }
  }
  // Yıl toplamı = 1. yarıyılın her grubu + 2. yarıyılın her grubu.
  for (const a of perSemester[0]) {
    for (const b of perSemester[1]) {
      const groupsTitle = [a.title, b.title].map((t) => t.match(/\((.*)\)/)?.[1]).filter(Boolean).join(', ')
      totals.push({
        title: `${tab}. sınıf (yıl) toplamı${groupsTitle ? ` (${groupsTitle})` : ''}`,
        t: a.t + b.t,
        u: a.u + b.u,
        credit: a.credit + b.credit,
        ects: a.ects + b.ects,
      })
    }
  }
  return totals
}

// Ondalık toplamlarda kayan nokta artığı görünmesin (16.499999 yerine 16.5).
const fmt = (n: number) => String(Math.round(n * 10) / 10)

// Ayarlar > Ders Plan ve İçerikleri (mockup: ekran 5).
export default function PlansPage() {
  const { activeYear } = useActiveYear()
  const [plans, setPlans] = useState<Summary[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [detail, setDetail] = useState<Detail | null>(null)
  const [rows, setRows] = useState<EditRow[]>([])
  const [deletedRows, setDeletedRows] = useState<{ row: EditRow; index: number }[]>([])
  const requestEpoch = useRef(0)
  const currentSelection = useRef<number | null>(null)
  // Excel'den yeni plan yüklendikten hemen sonra setSelectedId'nin gereksiz GET ile ekranı sıfırlamasını önler.
  const skipFetchForId = useRef<number | null>(null)
  const [tab, setTab] = useState<TabKey>('1')
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [resolutions, setResolutions] = useState<{ classLevel: number; r: Resolution }[]>([])
  const [uploadOpen, setUploadOpen] = useState(false)
  const [uploadYear, setUploadYear] = useState('')
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const [importOpen, setImportOpen] = useState(false)
  // Plan yükleme: çift tıklama dosyayı iki kez göndermesin.
  const { busy, run } = useBusy()
  // Konuları açık olan satırlar (key). Soldaki oka basınca satır eklenir/çıkar; sadece görünüm, kayda girmez.
  const [openKeys, setOpenKeys] = useState<Set<number>>(new Set())

  // Fonksiyonlu güncelleme: art arda hızlı tıklamalarda hep en güncel küme kullanılır; useCallback: satırlara
  // her çizimde aynı fonksiyon gitsin (memo).
  const toggleOpen = useCallback((key: number) => {
    setOpenKeys((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }, [])

  function show(d: Detail) {
    setDetail(d)
    setRows(d.courses.map(toEdit))
  }

  // Açılışta plan listesi; en yeni plan seçilir.
  useEffect(() => {
    api<Summary[]>('/api/plans')
      .then((list) => {
        setPlans(list)
        if (list.length > 0) setSelectedId(list[list.length - 1].id)
      })
      .catch((e: Error) => setMessage({ type: 'error', text: e.message }))
  }, [])

  // Seçim değişince o planın dersleri yüklenir.
  useEffect(() => {
    currentSelection.current = selectedId
    requestEpoch.current += 1
    let cancelled = false
    if (selectedId === null) return
    if (skipFetchForId.current === selectedId) {
      skipFetchForId.current = null
      return
    }
    api<Detail>(`/api/plans/${selectedId}`)
      .then((d) => { if (!cancelled && currentSelection.current === d.id) show(d) })
      .catch((e: Error) => setMessage({ type: 'error', text: e.message }))
    return () => { cancelled = true }
  }, [selectedId])

  // Aktif yıla göre 1-4. sınıfın kullanacağı plan; plan listesi değişince (yükleme sonrası) yeniden sorulur.
  useEffect(() => {
    if (!activeYear) return
    Promise.all(
      activeYear.classPlans.map((cp) =>
        api<Resolution>(`/api/plans/resolve?startYear=${parseInt(cp.planYear, 10)}`).then((r) => ({
          classLevel: cp.classLevel,
          r,
        })),
      ),
    )
      .then(setResolutions)
      .catch((e: Error) => setMessage({ type: 'error', text: e.message }))
  }, [activeYear, plans])

  // 4.2: başka bir üyenin değişikliği sayfa yenilemeden gelir. Plan listesi her zaman yenilenir; açık plan sadece
  // ekrandaki tablo kayıtlı planla aynıyken (yazılanlar silinmesin). Cevap gelince de bakılır: bu arada bir hücre
  // değiştiyse ya da başka plana geçildiyse gelen veri ekrana konmaz.
  const now = useRef({ rows, detail, selectedId })
  useEffect(() => {
    now.current = { rows, detail, selectedId }
  })
  useAutoRefresh(() => {
    api<Summary[]>('/api/plans')
      .then((list) => setPlans((prev) => keepIfSame(prev, list)))
      .catch(() => {})
    const shown = now.current.detail
    if (!shown || planEdited(now.current.rows, shown)) return
    const epoch = requestEpoch.current
    api<Detail>(`/api/plans/${shown.id}`)
      .then((d) => {
        const cur = now.current
        if (epoch !== requestEpoch.current || cur.selectedId !== d.id || !cur.detail || cur.detail.id !== d.id || planEdited(cur.rows, cur.detail)) return
        if (JSON.stringify(cur.detail) !== JSON.stringify(d)) show(d)
      })
      .catch(() => {})
  })

  // Satır fonksiyonları useCallback ile sabit tutulur ve setRows'a fonksiyon verilir (güncel listeyi o anda alır).
  // Böylece her çizimde aynı fonksiyon gider, memo'lu satırlar (PlanCourseRow) boşuna yeniden çizilmez.
  const updateRow = useCallback((key: number, field: keyof EditRow, value: string) => {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, [field]: value } : r)))
  }, [])

  const deleteRow = useCallback((key: number) => {
    const rows = now.current.rows
    const index = rows.findIndex((r) => r.key === key)
    if (index < 0) return
    setDeletedRows((deleted) => [...deleted, { row: rows[index], index }])
    setRows((prev) => prev.filter((r) => r.key !== key))
  }, [])

  function undoDelete() {
    const last = deletedRows[deletedRows.length - 1]
    if (!last) return
    setRows((prev) => {
      const next = [...prev]
      next.splice(last.index, 0, last.row)
      return next
    })
    setDeletedRows(deletedRows.slice(0, -1))
  }

  function addRow() {
    // Sınıf sekmesinde o sınıfın ilk yarıyılına, seçmeli sekmesinde o sekmenin türüyle ve son havuzunun adıyla
    // eklenir.
    const pool = isPoolTab(tab)
    const lastGroup = [...rows].reverse().find((r) => tabOf(r) === tab)?.groupName
      ?? (tab === 'T' ? 'Teknik seçmeli' : 'Sosyal seçmeli')
    setRows([
      ...rows,
      {
        key: nextKey++,
        semester: pool ? '' : String(Number(tab) * 2 - 1),
        groupName: pool ? lastGroup : '',
        code: '',
        name: '',
        zs: pool ? 'S' : 'Z',
        language: 'TR',
        theory: '',
        practice: '',
        credit: '',
        ects: '',
        content: '',
        electiveType: pool ? POOL_TYPE[tab as 'T' | 'S'] : '',
      },
    ])
  }

  // Belgeden seçilen içerikler: aynı koddaki bütün satırlara yazılır (kod sadeleştirilerek: "BSM 201" = "BSM201").
  function applyContents(proposals: ContentProposal[]) {
    const plain = (code: string) => code.replace(/[\s-]/g, '').toUpperCase()
    const byCode = new Map(proposals.map((p) => [plain(p.code), p.content]))
    setRows(rows.map((r) => (byCode.has(plain(r.code)) ? { ...r, content: byCode.get(plain(r.code)) ?? '' } : r)))
    setMessage({
      type: 'success',
      text: `${proposals.length} dersin içeriği tabloya alındı. Kalıcı olması için "Güncelle" düğmesine basın.`,
    })
  }

  async function reloadList() {
    setPlans(await api<Summary[]>('/api/plans'))
  }

  async function save() {
    if (!detail) return
    setMessage(null)
    if (!summary.check(problems)) return
    summary.reset()
    try {
      const saved = await api<Detail>(`/api/plans/${detail.id}`, {
        method: 'PUT',
        body: {
          version: detail.version,
          courses: rows.map((r) => ({
            semester: r.semester === '' ? null : Number(r.semester),
            groupName: r.groupName,
            code: r.code,
            name: r.name,
            compulsory: r.zs === 'Z',
            language: r.language,
            theoryHours: toNumber(r.theory),
            practiceHours: toNumber(r.practice),
            credit: toNumber(r.credit),
            ects: toNumber(r.ects),
            content: r.content,
            electiveType: r.semester === '' && r.electiveType !== '' ? r.electiveType : null,
          })),
        },
      })
      requestEpoch.current += 1
      if (currentSelection.current === saved.id) {
        show(saved)
        setDeletedRows([])
      }
      await reloadList()
      setMessage({ type: 'success', text: `${saved.label} planı kaydedildi.` })
    } catch (e) {
      setMessage({ type: 'error', text: (e as ApiError).status === 409
        ? 'Plan başka biri tarafından değiştirildi. Yazdıklarınız korundu; güncel planı kontrol edip yeniden deneyin.'
        : (e as Error).message })
    }
  }

  function openUpload() {
    if (!canLeave()) return
    setUploadYear(String(activeYear?.startYear ?? ''))
    setUploadFile(null)
    setUploadOpen(true)
  }

  async function upload() {
    if (!uploadFile) return
    setMessage(null)
    // Dosya JSON ile gönderilemez; form-data ile yıl ve dosya birlikte gider.
    const form = new FormData()
    form.append('startYear', uploadYear)
    form.append('file', uploadFile)
    const replacingPlan = plans.find((p) => p.startYear === parseInt(uploadYear, 10))
    if (replacingPlan) form.append('version', String(replacingPlan.version))
    try {
      const saved = await api<Detail>('/api/plans/import', { method: 'POST', body: form })
      const prevSelectedId = currentSelection.current
      requestEpoch.current += 1
      currentSelection.current = saved.id
      setDetail(null)
      setRows([])
      setDeletedRows([])
      setUploadOpen(false)
      await reloadList()
      if (prevSelectedId !== saved.id) {
        skipFetchForId.current = saved.id
      }
      setSelectedId(saved.id)
      show(saved)
      setTab('1')
      setMessage({
        type: 'success',
        text: `${saved.label} planı yüklendi (${saved.courses.length} ders). Yarıyıl toplamlarını orijinal planla karşılaştırın.`,
      })
    } catch (e) {
      // Hata (örn. "Excel 12. satır: ...") pencerenin içinde gösterilir; kullanıcı dosyayı düzeltip tekrar seçer.
      setMessage({ type: 'error', text: (e as Error).message })
      setUploadOpen(false)
    }
  }

  const uploadYearNumber = parseInt(uploadYear, 10)
  const replacing = plans.find((p) => p.startYear === uploadYearNumber)
  const visible = rows.filter((r) => tabOf(r) === tab)

  // 0.5: sayı kutularındaki hatalar. Güncelle'ye basılınca hata varsa gönderilmez, üstte özet çıkar. Ders başka
  // sekmedeyse özetteki maddeye tıklanınca önce o sekmeye geçilir.
  const summary = useErrorSummary()

  // A9: kaydedilmemiş değişiklik varken başka plana geçmeden, yeni plan yüklemeden ya da sayfadan çıkmadan sorulur.
  const dirty = useMemo(() => detail !== null && planEdited(rows, detail), [rows, detail])
  useUnsavedChanges(dirty)
  const canLeave = () => !dirty || window.confirm(UNSAVED_WARNING)
  const problems: Problem[] = rows.flatMap((r) => {
    const where = TABS.find((t) => t.key === tabOf(r))?.label ?? ''
    const course = [r.code, r.name].filter((x) => x.trim() !== '').join(' ') || 'adsız ders'
    const rowProblems: Problem[] = []
    for (const f of NUMBER_FIELDS) {
      const error = courseNumberError(r[f])
      if (!error) continue
      rowProblems.push({
        field: numberFieldId(r.key, f),
        text: `${where}, ${course}: ${NUMBER_NAMES[f]}: ${error}`,
        reveal: () => setTab(tabOf(r)),
      })
    }
    return rowProblems
  })
  // Grup sütunu sadece bu sekmede grubu yazılı bir ders varsa görünür (örn. 8. yarıyıl İME grupları, seçmeli havuzları).
  // Sadece ekranda gizlenir; grup verisi olduğu gibi kalır ve kaydedilir.
  const showGroup = visible.some((r) => r.groupName.trim() !== '')
  const totals = semesterTotals(rows, tab)
  const mismatches = useMemo(() => languageMismatches(rows), [rows])
  const duplicates = useMemo(() => duplicateCodes(rows), [rows])

  return (
    <>
      <Typography variant="h5">AYARLAR · Ders Plan ve İçerikleri</Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Her akademik yılın planı şablona uygun Excel ile yüklenir ve burada düzenlenir. Toplamlar dosyadan okunmaz,
        sistem derslerden hesaplar; orijinal planla karşılaştırarak aktarımın doğru olduğunu kontrol edin.
      </Typography>

      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center', mb: 2 }}>
        <TextField
          select
          size="small"
          label="Plan"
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
            setRows([])
            setSelectedId(nextId)
          }}
          sx={{ minWidth: 240 }}
        >
          {plans.map((p) => (
            <MenuItem key={p.id} value={p.id}>
              {p.label} ({p.courseCount} ders)
            </MenuItem>
          ))}
        </TextField>
        <Button variant="contained" onClick={openUpload}>
          Excel'den İçeri Aktar
        </Button>
        {/* İndirme bağlantısı: tarayıcı session cookie'sini kendisi gönderir, dosya indirilir. Planı Excel'e
            dışarı aktarma ekrandan kaldırıldı; plan buradan düzenlenir. */}
        <Button href="/api/plans/template">Boş şablonu indir</Button>
        {detail && <Button onClick={() => setImportOpen(true)}>İçerik belgesi yükle</Button>}
      </Box>

      {resolutions.length > 0 && activeYear && (
        <Paper variant="outlined" sx={{ p: 1.5, mb: 2 }}>
          <Typography variant="subtitle2">Aktif yıl {activeYear.label} için kullanılacak planlar</Typography>
          {resolutions.map(({ classLevel, r }) => (
            <Typography key={classLevel} variant="body2" color={r.exact ? 'text.primary' : 'warning.main'}>
              {classLevel}. sınıf → {r.requestedLabel}:{' '}
              {r.exact
                ? 'plan yüklü.'
                : r.planLabel
                  ? `bu yılın planı yok, en yakın eski plan (${r.planLabel}) kullanılır.`
                  : 'bu yıl ve öncesine ait plan yok.'}
            </Typography>
          ))}
        </Paper>
      )}

      {message && (
        <Alert severity={message.type} sx={{ mb: 2 }} onClose={() => setMessage(null)}>
          {message.text}
        </Alert>
      )}
      {deletedRows.length > 0 && (
        <Alert severity="info" sx={{ mb: 2 }} action={<Button color="inherit" size="small" onClick={undoDelete}>Geri al</Button>}>
          Silinen ders kaydedilmedi.
        </Alert>
      )}
      <ErrorSummary problems={summary.tried ? problems : []} attempt={summary.attempt} />

      {plans.length === 0 && !message && <Alert severity="info">Henüz plan yok. "Excel'den İçeri Aktar" ile ilk planı ekleyin.</Alert>}

      {detail && (
        // Form: bir kutuda Enter'a basınca plan kaydedilir (Güncelle ile aynı).
        <Box
          component="form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void run(save)
          }}
        >
          {/* Adı ile dili uyuşmayan dersler: yükleme ve kayıt engellenmez, yalnızca kontrol edilmesi istenir. */}
          {mismatches.length > 0 && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Adı ile Dil sütunu uyuşmayan görünen dersler var. Dil yanlışsa eşleştirmede Türkçe derse yanlış "sayılmaz"
              uyarısı çıkar (kural 1); doğruysa dokunmayın.
              <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                {mismatches.map(({ row, looksLike }) => (
                  <li key={row.key}>
                    {[row.code, row.name].filter(Boolean).join(' ')}: adı {looksLike === 'EN' ? 'İngilizce' : 'Türkçe'}{' '}
                    görünüyor, dili {row.language}.
                  </li>
                ))}
              </Box>
            </Alert>
          )}
          {/* S9: aynı yarıyıl ve grupta tekrar eden ders kodu. Yükleme ve kayıt engellenmez, yalnızca kontrol istenir. */}
          {duplicates.length > 0 && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Aynı yarıyılda ve aynı grupta birden fazla kez yazılmış ders kodları var. Yanlış yazıldıysa düzeltin;
              planda gerçekten böyleyse dokunmayın.
              <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                {duplicates.map((d) => (
                  <li key={d.rows[0].key}>
                    {d.code}: {d.semester ? `${d.semester}. yarıyıl` : 'seçmeli havuzu'}
                    {d.groupName ? ` (${d.groupName})` : ''}, {d.rows.length} ders ({d.rows.map((r) => r.name || 'adsız').join(', ')}).
                  </li>
                ))}
              </Box>
            </Alert>
          )}
          {/* Sekmeler solda, Güncelle aynı satırın sağ ucunda (tablonun hemen üstünde). */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
            <Tabs value={tab} onChange={(_, v: TabKey) => setTab(v)} variant="scrollable" sx={{ flex: 1, minWidth: 0 }}>
              {TABS.map((t) => (
                <Tab key={t.key} value={t.key} label={t.label} />
              ))}
            </Tabs>
            <Button type="submit" variant="contained" disabled={busy} sx={{ flexShrink: 0 }}>
              Güncelle
            </Button>
          </Box>

          {/* Tek kaydırma çubuğu: sayfanın kendisi kayar, tablonun ayrı kaydırma kutusu yok (iki çubuk yan yana
              durmasın). Uzun listede aşağı kaydırınca sütun başlıkları (Kod, Ders adı, Kredi, AKTS ...) ekranın en
              üstünde sabit kalır. Kutu kırpmaz (overflow görünür); kırpsaydı başlık sayfaya değil kutuya yapışırdı. */}
          <Paper sx={{ mb: 2 }}>
            <Table size="small" stickyHeader sx={PLAN_TABLE_SX}>
              <TableHead>
                <TableRow>
                  <TableCell padding="checkbox" />
                  <TableCell>{isPoolTab(tab) ? 'Tür' : 'Yarıyıl'}</TableCell>
                  {showGroup && <TableCell>Grup</TableCell>}
                  <TableCell>Kod</TableCell>
                  <TableCell className="plan-name">Ders adı</TableCell>
                  <TableCell>Z/S</TableCell>
                  <TableCell>Dil</TableCell>
                  <TableCell>
                    <Tooltip title="Teorik saat">
                      <span>T</span>
                    </Tooltip>
                  </TableCell>
                  <TableCell>
                    <Tooltip title="Uygulama saati">
                      <span>U</span>
                    </Tooltip>
                  </TableCell>
                  <TableCell>Kredi</TableCell>
                  <TableCell>AKTS</TableCell>
                  <TableCell />
                </TableRow>
              </TableHead>
              <TableBody>
                {visible.map((r) => (
                  <PlanCourseRow key={r.key} row={r} semesters={SEMESTERS[tab]} showGroup={showGroup}
                    open={openKeys.has(r.key)} onChange={updateRow} onToggle={toggleOpen} onDelete={deleteRow} />
                ))}
              </TableBody>
              {totals.length > 0 && (
                <TableFooter>
                  {totals.map((t) => (
                    <TableRow key={t.title}>
                      <TableCell colSpan={showGroup ? 7 : 6}>{t.title}</TableCell>
                      {[t.t, t.u, t.credit, t.ects].map((n, i) => (
                        <TableCell key={i} className="plan-total">
                          {fmt(n)}
                        </TableCell>
                      ))}
                      <TableCell />
                    </TableRow>
                  ))}
                </TableFooter>
              )}
            </Table>
          </Paper>

          <Box sx={{ display: 'flex', gap: 2, mb: 1 }}>
            <Button variant="outlined" onClick={addRow}>
              + Ders ekle
            </Button>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {detail.sourceFileName && `Yüklenen dosya: ${detail.sourceFileName} · `}
            Oluşturan: {detail.createdByName}
            {detail.updatedByName &&
              detail.updatedAt &&
              ` · Son değiştiren: ${detail.updatedByName} · ${new Date(detail.updatedAt).toLocaleString('tr-TR')}`}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Seçmeli yer tutucuları (örn. "BSM4XX Teknik Seçmeli Ders 4") yarıyıl dersi olarak girilir, çünkü o yarıyılın
            toplamına dahildir. Seçmeli havuzu dersleri "Teknik seçmeliler" ya da "Sosyal seçmeliler" sekmesinde grup adıyla
            eklenir; toplamlara katılmaz. Dersin türü "Tür" kutusundan değiştirilince ders öbür sekmeye geçer.
          </Typography>
        </Box>
      )}

      {detail && (
        <ContentImportDialog planId={detail.id} open={importOpen} onClose={() => setImportOpen(false)}
          onApply={applyContents} />
      )}

      <Dialog open={uploadOpen} onClose={() => setUploadOpen(false)}>
        <DialogTitle>Excel'den içeri aktar</DialogTitle>
        <DialogContent>
          <TextField
            label="Planın ilk yılı (örn. 2025 → 2025-2026)"
            value={uploadYear}
            onChange={(e) => setUploadYear(e.target.value)}
            fullWidth
            sx={{ mt: 1, mb: 2 }}
          />
          {replacing && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              {replacing.label} planı zaten var. Yüklenen dosya mevcut {replacing.courseCount} dersin yerine geçer.
            </Alert>
          )}
          {/* Gerçek dosya kutusu gizli; görünür düğme ona tıklar. Sadece .xlsx seçilebilir. */}
          <input
            ref={fileInput}
            type="file"
            accept=".xlsx"
            hidden
            onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
          />
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            <Button variant="outlined" onClick={() => fileInput.current?.click()}>
              Dosya seç
            </Button>
            <Typography variant="body2">{uploadFile ? uploadFile.name : 'Dosya seçilmedi'}</Typography>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            Dosya "Boş şablonu indir" ile alınan şablonla aynı sütunlarda olmalı (Yarıyıl, Grup, Kod, Ders adı, Z/S,
            Dil, T, U, Kredi, AKTS).
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUploadOpen(false)}>Vazgeç</Button>
          <Button variant="contained" onClick={() => run(upload)}
            disabled={busy || !uploadFile || Number.isNaN(uploadYearNumber)}>
            Yükle
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
