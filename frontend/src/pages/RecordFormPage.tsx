import { startTransition, useCallback, useEffect, useMemo, useRef, useState, type SetStateAction } from 'react'
import { useNavigate, useParams } from 'react-router'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Chip from '@mui/material/Chip'
import FormControlLabel from '@mui/material/FormControlLabel'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { keepIfSame, useAutoRefresh } from '../api/autoRefresh'
import { useBusy } from '../api/busy'
import { api, downloadPost } from '../api/client'
import type { GradeRow } from '../grades/gradeTable'
import GradeScaleTable from '../records/GradeScaleTable'
import GradeTablePreview from '../records/GradeTablePreview'
import { hasScaleInput, scaleProblems, scaleToSend, toEditScale, yalovaScaleRows, type EditScale, type ScaleView } from '../records/gradeScale'
import MatchBoard from '../records/MatchBoard'
import { resultsByKey } from '../records/matchRows'
import PlacementPanel from '../records/PlacementPanel'
import RecordDocuments from '../records/RecordDocuments'
import RecordExports from '../records/RecordExports'
import SameStudentRecords from '../records/SameStudentRecords'
import { EMPTY_PENDING, uploadPending, type PendingDocuments } from '../records/documents'
import {
  applySuggestions,
  statusColor,
  toEditMatch,
  toMatchInput,
  type CourseView,
  type DocumentSection,
  type EditMatch,
  type Evaluation,
  type RecordDetail,
} from '../records/records'
import { selectableTypes, type TransferType } from '../settings/transferTypes'
import { FIRST_CLASS, choicesWith, classWarning, defaultChoice, parseChoice, planStartYear } from '../records/placement'
import {
  sendPlan,
  sourceProblems,
  toEditSource,
  toSourceInput,
  type EditSource,
  type PlanCourse,
  type SourceCourseView,
} from '../records/sourceCourses'
import {
  MAX_FACULTY_DEPARTMENT,
  MAX_UNIVERSITY,
  MIN_REGISTRATION_DATE,
  fullNameError,
  registrationDateError,
  requiredTextError,
  tcError,
  todayInTurkey,
} from '../records/studentInfo'
import { useActiveYear } from '../settings/activeYear'
import {
  departmentAfter,
  departmentOptions,
  findUniversity,
  suggestDepartments,
  suggestUniversities,
  type Faculty,
  type University,
} from '../settings/institutions'
import SuggestField from '../records/SuggestField'
import ErrorSummary from '../components/ErrorSummary'
import { useErrorSummary, type Problem } from '../components/problems'
import { useUnsavedChanges } from '../components/unsaved'

type GradeTableSummary = { id: number; code: string; name: string }
type PlanSummary = { id: number; startYear: number; label: string }
type PlanDetail = { id: number; label: string; courses: PlanCourse[] }
type Resolution = { requestedLabel: string; planId: number | null; planLabel: string | null }
// Kayıt detayı: öğrenci bilgileri + PT, plan ve eşleştirmenin hesaplanmış hali.
type Detail = RecordDetail & {
  gradeTableId: number | null
  planId: number | null
  evaluation: Evaluation
  // Komisyonun sınıf/dönem kararı; ikisi de null ise sistemin önerisi geçerli.
  placementClassLevel: number | null
  placementSemester: number | null
  // Öğrencinin transkriptindeki bütün dersler (V14).
  sourceCourses: SourceCourseView[]
  // Kaydın eğitim-öğretim yılı (V15): 2026 = "2026-2027"; aktif yıl sonradan değişse de kayıt kendi yılında kalır.
  academicStartYear: number
  academicYearLabel: string
  // Öğrencinin üniversitesinin not tablosu (V16).
  gradeScale: ScaleView[]
  // V17: evaluation kaydetme anında saklanan sonuçtur; şu anki tablo/kurallarla hesap ondan farklıysa true.
  resultOutdated: boolean
  // Word çıktısı alınmış kayıt kilitli; "Düzenlemeyi Aç" ile açılır. unlocks: kimin ne zaman açtığı (en yenisi üstte).
  locked: boolean
  unlocks: { unlockedByName: string; unlockedAt: string }[]
  // Değişiklik sayacı (V23): kaydederken geri gönderilir. Bu arada başka biri kaydetmişse sunucu reddeder (409) ve
  // ekrandaki değişiklikler silinmeden uyarı çıkar (CC-01).
  version: number
}

const UNLOCK_WARNING =
  'Bu kaydın Word çıktısı alınmıştır. Değişiklik yaparsanız yeni Word belgesi üretilmesi gerekecektir.'

// Formdaki kutular: hepsi metin; boş kutu backend'e boş metin gider, backend null yapar.
type Form = {
  tcNo: string
  fullName: string
  transferType: string
  university: string
  facultyDepartment: string
  registrationDate: string
  prepStatus: string
  departmentLanguage: string
}
// Önizleme sonucu henüz yokken eşleştirme tablosuna giden boş liste. Sabit tutulur: her çizimde yeni [] verilirse
// memo'lu tablo boşuna yeniden çizilir.
const NO_RESULTS: Evaluation['matches'] = []
const NO_COURSES: PlanCourse[] = []
const EMPTY: Form = {
  tcNo: '',
  fullName: '',
  transferType: '',
  university: '',
  facultyDepartment: '',
  registrationDate: '',
  prepStatus: 'UNKNOWN',
  departmentLanguage: 'UNKNOWN',
}

// Formdaki seçim metni ("3") -> backend'e giden tür kimliği; seçilmemişse boş.
const typeIdOf = (value: string) => (value === '' ? null : Number(value))

const toForm = (d: Detail): Form => ({
  tcNo: d.tcNo,
  fullName: d.fullName,
  transferType: String(d.transferTypeId),
  university: d.university ?? '',
  facultyDepartment: d.facultyDepartment ?? '',
  registrationDate: d.registrationDate ?? '',
  prepStatus: d.prepStatus,
  departmentLanguage: d.departmentLanguage,
})

// Anında uyarısı olan öğrenci bilgisi alanları ve hata özetinde yazılan adları.
// Formdaki bütün alanlar zorunlu.
type InfoField = 'tcNo' | 'fullName' | 'university' | 'facultyDepartment' | 'registrationDate' | 'transferType'
const INFO_LABELS: Record<InfoField, string> = {
  tcNo: 'TC Kimlik No',
  fullName: 'Ad-Soyad',
  university: 'Geldiği üniversite',
  facultyDepartment: 'Fakülte / Bölüm',
  registrationDate: 'Kayıt tarihi',
  transferType: 'Geçiş türü',
}
const infoFieldId = (field: InfoField) => `ogrenci-${field}`

// Yeni intibak formu (/yeni-form) ve var olan kaydın formu (/kayitlar/:id): öğrenci bilgileri, ders eşleştirme,
// otomatik sınıf/dönem, "Kontrol ettim / Onaylıyorum" kutusu ve Word çıktısı.
export default function RecordFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { activeYear } = useActiveYear()
  const [types, setTypes] = useState<TransferType[]>([])
  // 2.4: YÖK Atlas listesi (1.6). Fakülteler, kutuya yazılan üniversite listede varsa onunkilerdir.
  const [universities, setUniversities] = useState<University[]>([])
  const [universitiesError, setUniversitiesError] = useState(false)
  const [universitiesRetry, setUniversitiesRetry] = useState(0)
  const [faculties, setFaculties] = useState<{ universityId: number; list: Faculty[] } | null>(null)
  const [facultiesError, setFacultiesError] = useState<number | null>(null)
  const [facultiesRetry, setFacultiesRetry] = useState(0)
  const [gradeTables, setGradeTables] = useState<GradeTableSummary[]>([])
  const [plans, setPlans] = useState<PlanSummary[]>([])
  const [record, setRecord] = useState<Detail | null>(null)
  const [form, setForm] = useState<Form>(EMPTY)
  const [gradeTableId, setGradeTableId] = useState('')
  const [planId, setPlanId] = useState('')
  // Okunan planın dersleri; ekrandaki plan değişince (ya da sınıfın planı yoksa) eski plan dersleri gösterilmez.
  const [loadedPlan, setLoadedPlan] = useState<{ id: string; courses: PlanCourse[] }>({ id: '', courses: [] })
  const planCourses = loadedPlan.id === planId ? loadedPlan.courses : NO_COURSES
  // Öğrencinin ders listesi (sol sütun) ve eşleştirme satırları; satırlardaki karşı dersler listeye key ile bağlı.
  const [sources, setSources] = useState<EditSource[]>([])
  // Öğrencinin üniversitesinin not tablosu (harf -> puan aralığı); hesapta üst puan kullanılır.
  const [scale, setScale] = useState<EditScale[]>([])
  const [matches, setMatches] = useState<EditMatch[]>([])
  // Öğrencinin ders içeriklerinin bölümleri ("Belgede bul" için): kayıtlı içerik belgesinden ya da içerikler
  // transkriptteyse transkriptten okunur (RecordDocuments).
  const [sections, setSections] = useState<DocumentSection[]>([])
  // Yeni kayıtta seçilen transkript/içerik dosyaları: "Kaydet" ile kayıt oluşunca yüklenir.
  const [pendingDocs, setPendingDocs] = useState<PendingDocuments>(EMPTY_PENDING)
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null)
  // Hesabın hangi satırlar için yapıldığı (satır anahtarları, sonuçlarla aynı sırada).
  const [evaluatedKeys, setEvaluatedKeys] = useState<number[]>([])
  // Seçilen sınıfın ders planı (aktif yıl kuralı + en yakın eski plan).
  const [resolution, setResolution] = useState<Resolution | null>(null)
  // Plan sorgusu başarısız olduysa "plan yok" değil "alınamadı" yazılır; "Tekrar dene" sayacı artırır.
  const [resolutionFailed, setResolutionFailed] = useState(false)
  const [resolutionRetry, setResolutionRetry] = useState(0)
  // Yerleşeceği sınıf/dönem: kullanıcı seçer ("2-3" = 2. sınıf 3. dönem). Yeni kayıt 1. sınıfla başlar; DGS gibi
  // sabit sınıflı tür seçilince türün sınıfı gelir.
  const [placementChoice, setPlacementChoice] = useState(FIRST_CLASS)
  // Plan sınıfa uysun mu: yeni kayıtta ve sınıf değiştirilince evet; açılan kayıtta kayıttaki plan kalır.
  const planFollowsClass = useRef(true)
  const [confirmed, setConfirmed] = useState(false)
  // A9: kullanıcı formda bir şey değiştirdi ama kaydetmedi. Sadece kullanıcının yaptığı değişiklik sayılır; formun
  // kendiliğinden yaptığı ayarlar (varsayılan tablo, plan, sınıf) sayılmaz, yoksa boş form da uyarı verirdi.
  const [edited, setEdited] = useState(false)
  const { markSaved } = useUnsavedChanges(edited)
  // Alt bileşenlere verilenler: kimlikleri sabit kalsın (her tuşta bütün tablo yeniden çizilmesin).
  const editSources = useCallback((v: SetStateAction<EditSource[]>) => {
    setEdited(true)
    setSources(v)
  }, [])
  const editMatches = useCallback((v: SetStateAction<EditMatch[]>) => {
    setEdited(true)
    setMatches(v)
  }, [])
  const editScale = useCallback((v: SetStateAction<EditScale[]>) => {
    setEdited(true)
    setScale(v)
  }, [])
  const editPending = useCallback((v: PendingDocuments) => {
    setEdited(true)
    setPendingDocs(v)
  }, [])
  // at: 'actions' -> mesaj Kaydet düğmelerinin hemen altında çıkar (düğme sayfanın en altında; üstte çıksa görülmezdi).
  // Kaydet / Word / iptal / düzenlemeyi aç: biri sürerken ikincisi başlamaz (çift tıklama).
  const { busy, run } = useBusy()
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string; at?: 'actions' } | null>(null)
  const fillYalovaScale = useCallback(() => run(async () => {
    const pt1 = gradeTables.find((table) => table.code === 'PT1')
    if (!pt1) {
      setMessage({ type: 'error', text: 'PT1 not tablosu bulunamadı.' })
      return
    }

    setMessage(null)
    try {
      const { rows } = await api<{ rows: GradeRow[] }>(`/api/grade-tables/${pt1.id}`)
      const yalovaRows = yalovaScaleRows(rows)
      // İstek sırasında tabloya gelen değerleri koru.
      editScale((current) => current.some(hasScaleInput) ? current : yalovaRows)
    } catch {
      setMessage({ type: 'error', text: 'PT1 not tablosu yüklenemedi.' })
    }
  }), [editScale, gradeTables, run])
  // Kullanıcının bir kez girip çıktığı alanlar: boş alan, dokunulmadan kırmızı olmasın (yeni form temiz açılsın).
  const [touched, setTouched] = useState<Partial<Record<InfoField, boolean>>>({})
  // Kayıt açılınca ekranda kayıttaki (saklanan) sonuç durur; canlı hesap ancak komisyon bir şeyi değiştirince
  // çalışır. loaded: kaydın ekrana alındığı andaki değerler (canlı hesabı tetikleyen alanlar).
  const loaded = useRef<unknown[] | null>(null)
  const evaluationRequest = useRef(0)
  // Şu anki tablolarla hesap kayıttakinden farklı mı (backend söyler); canlı hesap başlayınca uyarı kalkar.
  const [outdated, setOutdated] = useState(false)
  // "Yeniden hesapla"ya basıldı: canlı hesap bir kez daha tetiklenir (sayaç artar) ve ekranda bilgi çıkar.
  const [recalcKey, setRecalcKey] = useState(0)
  const [recalculated, setRecalculated] = useState(false)
  // Word çıktıları listesini yeniden okutmak için sayaç (yeni çıktı alınınca artar).
  const [exportsKey, setExportsKey] = useState(0)
  // Not tablosunun "tabloda olmayan harf" uyarısı için öğrencinin notları. Ders listesi değişmedikçe aynı dizi kalır
  // (her çizimde yeni dizi verilirse memo'lu not tablosu boşuna yeniden çizilir).
  const grades = useMemo(() => sources.map((x) => x.grade), [sources])

  // Açılır listeler: geçiş türleri (Ayarlar > Kayıt Türleri), PT tabloları, ders planları (plan adı için). Yeni
  // kayıtta ilk PT önceden seçilir; plan seçilen sınıftan gelir.
  useEffect(() => {
    Promise.all([
      api<TransferType[]>('/api/transfer-types'),
      api<GradeTableSummary[]>('/api/grade-tables'),
      api<PlanSummary[]>('/api/plans'),
    ])
      .then(([t, g, p]) => {
        setTypes(t)
        setGradeTables(g)
        setPlans(p)
        if (!id && g.length > 0) setGradeTableId(String(g[0].id))
      })
      .catch((e: Error) => setMessage({ type: 'error', text: e.message }))
  }, [id])

  // 2.4: "Geldiği üniversite" önerileri (YÖK Atlas listesi, 1.6). Gelmezse kutu öneri göstermeden çalışır.
  useEffect(() => {
    let current = true
    api<University[]>('/api/universities')
      .then((list) => {
        if (!current) return
        setUniversities(list)
        setUniversitiesError(false)
      })
      .catch(() => {
        if (current) setUniversitiesError(true)
      })
    return () => { current = false }
  }, [universitiesRetry])

  const universityNames = useMemo(() => universities.map((u) => u.name), [universities])
  const knownUniversityId = findUniversity(universities, form.university)?.id ?? null
  useEffect(() => {
    if (knownUniversityId === null) return
    let current = true
    api<Faculty[]>(`/api/universities/${knownUniversityId}/faculties`)
      .then((list) => {
        if (current) setFaculties({ universityId: knownUniversityId, list })
      })
      .catch(() => {
        if (current) setFacultiesError(knownUniversityId)
      })
    return () => {
      current = false
    }
  }, [knownUniversityId, facultiesRetry])
  // Yazılan üniversite listede yoksa fakülte / bölüm önerisi yok.
  const departmentChoices = useMemo(
    () => (faculties !== null && faculties.universityId === knownUniversityId ? departmentOptions(faculties.list) : []),
    [faculties, knownUniversityId],
  )
  const departmentLabels = useMemo(() => departmentChoices.map((o) => o.label), [departmentChoices])
  const departmentLevels = useMemo(() => new Map(departmentChoices.map((o) => [o.label, o.levels])), [departmentChoices])

  // 4.2: başka bir üyenin eklediği geçiş türü, not tablosu ya da plan açık formun listelerine yenilemeden gelir.
  // Formda seçilmiş değerlere dokunulmaz.
  useAutoRefresh(() => {
    Promise.all([
      api<TransferType[]>('/api/transfer-types'),
      api<GradeTableSummary[]>('/api/grade-tables'),
      api<PlanSummary[]>('/api/plans'),
    ])
      .then(([t, g, p]) => {
        setTypes((prev) => keepIfSame(prev, t))
        setGradeTables((prev) => keepIfSame(prev, g))
        setPlans((prev) => keepIfSame(prev, p))
      })
      .catch(() => {})
  })

  // Adres /kayitlar/5 ise kayıt yüklenir; /yeni-form ise form boş kalır.
  useEffect(() => {
    if (!id) return
    let current = true
    api<Detail>(`/api/records/${id}`)
      .then((d) => { if (current) show(d) })
      .catch((e: Error) => { if (current) setMessage({ type: 'error', text: e.message }) })
    return () => { current = false }
  }, [id])

  // Seçilen planın dersleri sağ taraftaki açılır listeye gelir.
  useEffect(() => {
    if (planId === '') return
    let current = true
    api<PlanDetail>(`/api/plans/${planId}`)
      .then((p) => { if (current) setLoadedPlan({ id: planId, courses: p.courses }) })
      .catch((e: Error) => { if (current) setMessage({ type: 'error', text: e.message }) })
    return () => { current = false }
  }, [planId])

  // Canlı hesap: form değiştikçe (yarım saniye bekleyip) backend'e kaydetmeden hesaplatılır. Hesap kuralları tek
  // yerde (backend MatchCalculator) durur; ekran sadece sonucu gösterir.
  useEffect(() => {
    const request = ++evaluationRequest.current
    let current = true
    // Kayıt yeni açıldı ve hiçbir şey değişmedi: kayıttaki sonuç gösterilir, yeniden hesaplanmaz. Not tablosu
    // sonradan değişse bile komisyonun onayladığı notlar ve sınıf ekranda (ve Word'de) aynı kalır.
    const now = [form.transferType, gradeTableId, sources, matches, scale]
    if (loaded.current && now.every((v, i) => v === loaded.current?.[i])) return
    loaded.current = null
    const timer = setTimeout(() => {
      const keys = matches.map((m) => m.key)
      const { list, indexOf } = sendPlan(sources, matches)
      api<Evaluation>('/api/records/evaluate', {
        method: 'POST',
        body: {
          transferTypeId: typeIdOf(form.transferType),
          gradeTableId: gradeTableId === '' ? null : Number(gradeTableId),
          sourceCourses: list.map(toSourceInput),
          gradeScale: scaleToSend(scale),
          matches: matches.map((m) => toMatchInput(m, indexOf)),
        },
      })
        .then((e) => {
          if (!current || request !== evaluationRequest.current) return
          // startTransition: sonucun ekrana çizilmesi acil değil; kullanıcı o sırada yazıyorsa önce yazdığı harf
          // gösterilir, sonuç arkadan çizilir (sayfa takılmaz).
          startTransition(() => {
            setEvaluation(e)
            setEvaluatedKeys(keys)
            // Ekranda artık şu anki tablolarla hesap var; "kayıttaki sonuç farklı" uyarısı geçerli değil.
            setOutdated(false)
            // Sistem yalnızca dokunulmamış tiki kaldırabilir; komisyonun ve kaydın kararı korunur.
            setMatches((current) => applySuggestions(current, keys, e.matches))
          })
        })
        .catch(() => {
          // Önizleme hatası formu engellemez; kaydederken kurallar ayrıca kontrol edilir.
        })
    }, 500)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [form.transferType, gradeTableId, sources, matches, scale, recalcKey])

  // Seçilen sınıf/dönem. Ders planı bu sınıfa göre belirlenir.
  const chosen = parseChoice(placementChoice)
  const classLevel = chosen?.classLevel
  // Kaydın yılı: açılan kayıtta kendi yılı (aktif yıl sonradan değişse de), yeni kayıtta ayarlardaki aktif yıl.
  const recordYear = record?.academicStartYear ?? activeYear?.startYear
  // Sınıfın ders planı: kaydın yılında o sınıftakilerin başladığı yılın planı, yüklenmemişse en yakın eski plan.
  // Kayıt yüklenince de yeniden sorulur: planı olmayan kayıt açılırken planı boşaltır; cevap ondan önce geldiyse
  // plan boş kalıp yanlışlıkla "plan yok" yazıyordu.
  const recordId = record?.id
  useEffect(() => {
    if (classLevel === undefined || recordYear === undefined) return
    let current = true
    api<Resolution>(`/api/plans/resolve?startYear=${planStartYear(recordYear, classLevel)}`)
      .then((r) => {
        if (!current) return
        setResolution(r)
        setResolutionFailed(false)
        if (planFollowsClass.current) setPlanId(r.planId === null ? '' : String(r.planId))
      })
      .catch(() => {
        if (!current) return
        setResolution(null)
        setResolutionFailed(true)
      })
    return () => { current = false }
  }, [classLevel, recordYear, recordId, resolutionRetry])

  // Sınıf değiştirilince plan da yeni sınıfa göre gelir.
  function chooseClass(value: string) {
    if (value === placementChoice) return
    setEdited(true)
    planFollowsClass.current = true
    setPlacementChoice(value)
  }

  // Geçiş türü değişince sınıf türün varsayılanına döner (DGS: 3. sınıf 5. dönem, diğerleri 1. sınıf).
  function chooseType(value: string) {
    setEdited(true)
    setForm({ ...form, transferType: value })
    chooseClass(defaultChoice(types.find((t) => String(t.id) === value)))
  }

  function show(d: Detail) {
    // Saklanan kayıt sonucu yetkili olur; önceki canlı hesap cevapları bu state'i sonradan ezemez.
    evaluationRequest.current++
    setRecord(d)
    setEdited(false)
    setPlanId(d.planId === null ? '' : String(d.planId))
    // Kayıttaki plan kalır; planı olmayan eski kayıtta plan sınıftan bulunur.
    planFollowsClass.current = d.planId === null
    // Kayıttaki ders listesi ekrana alınır; karşı dersler listedeki sırasıyla (source) bağlanır. V14'ten önce
    // açılmış kayıtlarda karşı dersin listede yeri yoktur (source boş): o ders listenin sonuna eklenir.
    const list = d.sourceCourses.map(toEditSource)
    const extra: EditSource[] = []
    const keyOf = (c: CourseView) => {
      if (c.source !== null && list[c.source]) return list[c.source].key
      const s = toEditSource({ code: c.code, name: c.name, semester: c.semester, credit: c.credit, ects: c.ects,
        language: c.language, grade: c.grade, id: null })
      extra.push(s)
      return s.key
    }
    const editMatches = d.evaluation.matches.map((m) => toEditMatch(m, keyOf))
    const editSources = [...list, ...extra]
    const editScale = d.gradeScale.map(toEditScale)
    const editForm = toForm(d)
    const editTable = d.gradeTableId === null ? '' : String(d.gradeTableId)
    setForm(editForm)
    setGradeTableId(editTable)
    setScale(editScale)
    setMatches(editMatches)
    setSources(editSources)
    setEvaluation(d.evaluation)
    setEvaluatedKeys(editMatches.map((m) => m.key))
    setOutdated(d.resultOutdated)
    setRecalculated(false)
    // Canlı hesap bu değerlerle tetiklenmesin (yukarıdaki useEffect aynı sırayla karşılaştırır).
    loaded.current = [editForm.transferType, editTable, editSources, editMatches, editScale]
    // Kayıttaki sınıf seçimi; seçim saklanmamış eski kayıtta o zamanki öneri.
    setPlacementChoice(
      d.placementClassLevel !== null && d.placementSemester !== null
        ? `${d.placementClassLevel}-${d.placementSemester}`
        : `${d.evaluation.placement.classLevel}-${d.evaluation.placement.semester}`,
    )
  }

  const set = (field: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setEdited(true)
    setForm({ ...form, [field]: e.target.value })
  }

  // Öğrenci bilgilerinin anında uyarıları (TC algoritması, ad, kayıt tarihi). Sunucu aynı kuralları yine kontrol eder.
  const today = todayInTurkey()
  const infoErrors: Record<InfoField, string | null> = {
    tcNo: tcError(form.tcNo),
    fullName: fullNameError(form.fullName),
    university: requiredTextError(form.university, 'Geldiği üniversite', MAX_UNIVERSITY),
    facultyDepartment: requiredTextError(form.facultyDepartment, 'Fakülte / Bölüm', MAX_FACULTY_DEPARTMENT),
    registrationDate: registrationDateError(form.registrationDate, today),
    transferType: form.transferType === '' ? 'Geçiş türü seçilmeli' : null,
  }
  // Alan doluysa ya da kullanıcı bir kez girip çıktıysa uyarı görünür.
  const shownError = (field: InfoField) => (touched[field] || form[field] !== '' ? infoErrors[field] : null)
  const touch = (field: InfoField) => () => setTouched((t) => ({ ...t, [field]: true }))

  // 0.5: Kaydet'e basılınca hata varsa hiçbir şey gönderilmez; alanlar kırmızı olur, üstte özet çıkar. Özette
  // öğrenci bilgileri ve öğrencinin ders listesindeki kredi / AKTS hataları var; maddeye tıklanınca o kutuya gidilir.
  const summary = useErrorSummary()
  const problems: Problem[] = [
    ...(Object.keys(INFO_LABELS) as InfoField[])
      .filter((f) => infoErrors[f])
      .map((f) => ({ field: infoFieldId(f), text: `${INFO_LABELS[f]}: ${infoErrors[f]}` })),
    ...scaleProblems(scale),
    ...sourceProblems(sources),
  ]

  // thenWord: kaydettikten sonra Word'e de aktarılır ("Kaydet ve Word'e aktar"). Word her zaman kaydedilmiş halden
  // üretildiği için önce kaydedilir; böylece ekranda görülen ile Word'deki aynı olur.
  async function save(thenWord = false) {
    setMessage(null)
    if (!summary.check(problems)) {
      setTouched(Object.fromEntries(Object.keys(INFO_LABELS).map((f) => [f, true])))
      return
    }
    const { list, indexOf } = sendPlan(sources, matches)
    const { transferType, ...rest } = form
    const body = {
      ...rest,
      transferTypeId: typeIdOf(transferType),
      // <input type="date"> "2026-09-15" verir; boşsa tarih yok.
      registrationDate: form.registrationDate || null,
      gradeTableId: gradeTableId === '' ? null : Number(gradeTableId),
      planId: planId === '' ? null : Number(planId),
      sourceCourses: list.map(toSourceInput),
      gradeScale: scaleToSend(scale),
      matches: matches.map((m) => toMatchInput(m, indexOf)),
      placementClassLevel: chosen?.classLevel ?? null,
      placementSemester: chosen?.semester ?? null,
      // Yıl gönderilmez: yeni kayıt aktif yılın olur, açılan kayıt kendi yılında kalır.
      confirmed,
      // Ekranda şu anki tablolarla canlı hesap varsa (bir şey değişti ya da "Yeniden hesapla"ya basıldı) o sonuç
      // saklanır. Yoksa (ör. sadece ad düzeltildi) kayıttaki notlar ve sınıf olduğu gibi kalır.
      recalculate: loaded.current === null,
      version: record ? record.version : null,
    }
    try {
      const saved = record
        ? await api<Detail>(`/api/records/${record.id}`, { method: 'PUT', body })
        : await api<Detail>('/api/records', { method: 'POST', body })
      // Yeni kayıtta bekleyen belgeler, kayıt numarası alınınca yüklenir. Yüklenemezse kayıt yine açılmış olur;
      // dosya Belgeler bölümünden tekrar yüklenir.
      const uploadError = record ? null : await uploadPending(saved.id, pendingDocs)
      if (!record) setPendingDocs(EMPTY_PENDING)
      summary.reset()
      // Kaydedildi: hemen aşağıdaki yeni kayıt adresine geçiş "değişiklikler kaybolacak" diye sorulmasın.
      markSaved()
      show(saved)
      // Word'e aktarma ayrıca denenir: aktarılamazsa kayıt yine kaydedilmiş olur, mesaj bunu söyler.
      let wordError: string | null = null
      if (thenWord) {
        try {
          await downloadPost(`/api/records/${saved.id}/word`, "intibak.docx")
          // Durum "Word'e aktarıldı" oldu: kayıt yeniden okunur (üstteki durum ve "son değiştiren" güncellensin).
          setRecord(await api<Detail>(`/api/records/${saved.id}`))
          setExportsKey((k) => k + 1)
        } catch (e) {
          wordError = (e as Error).message
        }
      }
      // Her kayıt yeniden onay ister: sonraki değişiklikte kutu tekrar işaretlenmeli.
      setConfirmed(false)
      if (uploadError) setMessage({ type: "error", text: `Kayıt kaydedildi ama belge yüklenemedi: ${uploadError}`, at: "actions" })
      else if (wordError) setMessage({ type: "error", text: `Kayıt kaydedildi ama Word'e aktarılamadı: ${wordError}`, at: "actions" })
      else setMessage({ type: "success", text: thenWord ? "Kayıt kaydedildi ve Word'e aktarıldı." : "Kayıt kaydedildi.", at: "actions" })
      // Yeni kayıt açıldıysa adres kaydın adresine çevrilir (yenilenince aynı kayıt açılsın).
      if (!record) navigate(`/kayitlar/${saved.id}`, { replace: true })
    } catch (e) {
      setMessage({ type: 'error', text: (e as Error).message, at: 'actions' })
    }
  }

  async function changeStatus(action: 'cancel' | 'restore') {
    if (!record) return
    setMessage(null)
    try {
      setRecord(await api<Detail>(`/api/records/${record.id}/${action}`, { method: 'POST' }))
      setMessage({ type: 'success', text: action === 'cancel' ? 'Kayıt iptal edildi.' : 'İptal geri alındı.', at: 'actions' })
    } catch (e) {
      setMessage({ type: 'error', text: (e as Error).message, at: 'actions' })
    }
  }

  // "Düzenlemeyi Aç": uyarı onaylanınca kilit açılır; sunucu kimin ne zaman açtığını kaydeder.
  async function unlock() {
    if (!record) return
    if (!window.confirm(UNLOCK_WARNING)) return
    setMessage(null)
    try {
      setRecord(await api<Detail>(`/api/records/${record.id}/unlock`, { method: 'POST' }))
      setMessage({ type: 'success', text: 'Düzenleme açıldı. Değişiklikten sonra yeni Word çıktısı alınmalı.' })
    } catch (e) {
      setMessage({ type: 'error', text: (e as Error).message })
    }
  }

  const cancelled = record?.status === 'IPTAL'
  const locked = record?.locked ?? false
  // İptal edilmiş ya da Word kilidindeki kayıtta alanlar değiştirilemez.
  const readOnly = cancelled || locked
  const placement = evaluation?.placement
  // Sonuçlar satıra anahtarıyla bağlanır (B-02): hesap gelene kadar eski sonuç başka satırda görünmez.
  const results = useMemo(
    () => (evaluation ? resultsByKey(matches, evaluatedKeys, evaluation.matches) as Evaluation['matches'] : NO_RESULTS),
    [evaluation, evaluatedKeys, matches],
  )
  // S3: seçilen sınıf öneriden farklıysa kırmızı uyarı (kayıt engellenmez, karar komisyonun).
  const classWarningText = classWarning(chosen, placement)
  const suggestedChoice = placement ? `${placement.classLevel}-${placement.semester}` : null
  const selectedPlan = plans.find((p) => String(p.id) === planId)

  return (
    <>
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap', mb: 2 }}>
        <Typography variant="h5">{record ? 'İNTİBAK FORMU' : 'YENİ İNTİBAK FORMU'}</Typography>
        {record && <Chip label={record.statusLabel} color={statusColor[record.status]} />}
        <Box sx={{ flex: 1 }} />
        <Button onClick={() => navigate('/kayitlar')}>← Listeye dön</Button>
      </Box>

      {/* 3.4: solda sayılan kredi ve sınıf önerisi (değerler sunucudan gelir), sağda ayrı kutuda onay ve kayıt. */}
      <PlacementPanel placement={placement} chosen={chosen} warning={classWarningText} disabled={readOnly}
        onChooseSuggested={() => suggestedChoice && chooseClass(suggestedChoice)}
        actions={
          <>
            <FormControlLabel sx={{ mr: 0, alignItems: 'flex-start', mb: 1.5 }}
              control={<Checkbox checked={confirmed} disabled={readOnly} sx={{ pt: 0.25 }}
                onChange={(e) => setConfirmed(e.target.checked)} />}
              label={
                <Typography variant="body2" sx={{ pt: 0.5 }}>
                  Kontrol ettim / Onaylıyorum (notlar ve dersler doğru aktarıldı)
                </Typography>
              }
            />
            <Box sx={{ display: 'grid', gap: 1, '& .MuiButton-root': { textTransform: 'none', fontWeight: 600 } }}>
              {/* Onay kutusu işaretlenmeden kaydedilemez (backend de ayrıca kontrol eder). */}
              <Button variant="contained" disableElevation onClick={() => run(() => save())}
                disabled={readOnly || !confirmed || busy}>
                Kaydet
              </Button>
              {/* Word çıktısı da onay ister: önce kaydedilir, sonra resmi form (.docx) indirilir. */}
              <Button variant="outlined" onClick={() => run(() => save(true))}
                disabled={readOnly || !confirmed || busy}>
                Kaydet ve Word'e aktar
              </Button>
            </Box>
            {record && !cancelled && (
              <Button size="small" color="error" sx={{ mt: 1, textTransform: 'none' }}
                onClick={() => run(() => changeStatus('cancel'))} disabled={busy}>
                İptal et
              </Button>
            )}
            {cancelled && (
              <Button size="small" sx={{ mt: 1, textTransform: 'none' }} onClick={() => run(() => changeStatus('restore'))}
                disabled={busy}>
                İptali geri al
              </Button>
            )}
            {message && message.at === 'actions' && (
              <Alert severity={message.type} sx={{ mt: 1.5 }} onClose={() => setMessage(null)}>
                {message.text}
              </Alert>
            )}
          </>
        } />

      {message && message.at !== 'actions' && (
        <Alert severity={message.type} sx={{ mb: 2 }} onClose={() => setMessage(null)}>
          {message.text}
        </Alert>
      )}
      <ErrorSummary problems={summary.tried ? problems : []} attempt={summary.attempt} />
      {cancelled && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Bu kayıt iptal edilmiş. Değiştirmek için önce iptali geri alın.
        </Alert>
      )}
      {locked && (
        <Alert severity="warning" sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={() => run(unlock)} disabled={busy}>
              Düzenlemeyi Aç
            </Button>
          }>
          Bu kaydın Word çıktısı alınmış; kayıt kilitli. Değiştirmek için "Düzenlemeyi Aç"a basın.
        </Alert>
      )}
      {outdated && (
        <Alert severity="info" sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" disabled={readOnly}
              onClick={() => {
                loaded.current = null
                setRecalculated(true)
                setRecalcKey((k) => k + 1)
              }}>
              Yeniden hesapla
            </Button>
          }>
          Ekrandaki notlar ve sınıf, kaydın kaydedildiği andaki hesaptır. Not tablosu ya da kurallar o zamandan beri
          değiştiği için şu anki hesap farklı çıkıyor. Kayıt böyle kalır; ad gibi bilgileri düzeltip kaydetmek notları
          değiştirmez. Şu anki tablolarla hesap için "Yeniden hesapla"ya basın.
        </Alert>
      )}
      {recalculated && !outdated && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Ekrandaki notlar ve sınıf şu anki tablolarla yeniden hesaplandı. "Kaydet"e basarsanız bu sonuç saklanır;
          basmazsanız kayıt değişmez.
        </Alert>
      )}

      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="h6" sx={{ mb: 1.5 }}>
          Öğrenci bilgileri
        </Typography>
        {/* İki sütunlu düzen; dar ekranda tek sütun. */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
          {/* Boşluklar silinir (yapıştırılan "100 000 001 46" da olur); 11 haneden fazlası kutuya girmez (8 Aralık kararı). */}
          <TextField id={infoFieldId('tcNo')} label="TC Kimlik No" value={form.tcNo} disabled={readOnly}
            onChange={(e) => {
              setEdited(true)
              setForm({ ...form, tcNo: e.target.value.replace(/\s/g, '').slice(0, 11) })
            }} onBlur={touch('tcNo')}
            error={!!shownError('tcNo')} helperText={shownError('tcNo')}
            slotProps={{ htmlInput: { inputMode: 'numeric' } }} />
          <TextField id={infoFieldId('fullName')} label="Ad-Soyad" value={form.fullName} onChange={set('fullName')} onBlur={touch('fullName')}
            error={!!shownError('fullName')} helperText={shownError('fullName')} disabled={readOnly} />
          {/* 2.4: yazılan harflerle başlayan üniversiteler önerilir; listede olmayan ad da yazılabilir. */}
          <SuggestField id={infoFieldId('university')} label="Geldiği üniversite" value={form.university}
            options={universityNames} suggest={suggestUniversities}
            onChange={(text) => {
              setEdited(true)
              // Üniversite değişince eski üniversitenin bölümü kutuda kalmaz.
              setForm((f) => ({ ...f, university: text, facultyDepartment: departmentAfter(f.university, text,
                f.facultyDepartment) }))
            }}
            onBlur={touch('university')} error={!!shownError('university')} helperText={shownError('university')}
            disabled={readOnly} />
          {/* 2.4: üniversite listedeyse onun fakülte / bölümleri önerilir; listede olmayan da yazılabilir. */}
          <SuggestField id={infoFieldId('facultyDepartment')} label="Fakülte / Bölüm" value={form.facultyDepartment}
            options={departmentLabels} suggest={suggestDepartments} hint={(o) => departmentLevels.get(o) ?? null}
            onChange={(text) => {
              setEdited(true)
              setForm((f) => ({ ...f, facultyDepartment: text }))
            }}
            onBlur={touch('facultyDepartment')} error={!!shownError('facultyDepartment')}
            helperText={shownError('facultyDepartment')} disabled={readOnly} />
          {/* Takvimde 2010'dan öncesi ve bugünden sonrası seçilemez; elle yazılırsa kırmızı olur. */}
          <TextField id={infoFieldId('registrationDate')} label="Kayıt tarihi" type="date" value={form.registrationDate} onChange={set('registrationDate')}
            onBlur={touch('registrationDate')} error={!!shownError('registrationDate')}
            helperText={shownError('registrationDate')} disabled={readOnly}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: MIN_REGISTRATION_DATE, max: today } }} />
          <TextField select id={infoFieldId('transferType')} label="Geçiş türü" value={form.transferType} onChange={(e) => chooseType(e.target.value)}
            // Seçim kutusunda menü açılınca odak kaybolur; boş uyarısı sadece Kaydet'e basınca çıkar.
            error={!!shownError('transferType')} helperText={shownError('transferType')}
            disabled={readOnly}>
            {/* Pasif türler yeni kayıtta çıkmaz; açık kaydın kendi türü pasifse o da listede kalır. */}
            {selectableTypes(types, record?.transferTypeId ?? null).map((t) => (
              <MenuItem key={t.id} value={String(t.id)}>
                {t.active ? t.name : `${t.name} (pasif)`}
              </MenuItem>
            ))}
          </TextField>
          <TextField select label="Yerleşeceği sınıf / dönem" value={placementChoice} disabled={readOnly}
            onChange={(e) => chooseClass(e.target.value)} error={classWarningText !== null}
            helperText={classWarningText && suggestedChoice && (
              <>
                {classWarningText}
                <Button size="small" color="error" sx={{ ml: 1, py: 0 }} disabled={readOnly}
                  onClick={() => chooseClass(suggestedChoice)}>
                  Önerilen sınıfı seç
                </Button>
              </>
            )}>
            {choicesWith(placementChoice).map((c) => (
              <MenuItem key={c.value} value={c.value}>
                {c.classLevel}. Sınıf / {c.semester}. Dönem
              </MenuItem>
            ))}
          </TextField>
        </Box>
        {universitiesError && (
          <Alert severity="warning" sx={{ mt: 1 }} action={
            <Button color="inherit" size="small" onClick={() => setUniversitiesRetry((n) => n + 1)}>
              Tekrar dene
            </Button>
          }>
            Üniversite önerileri yüklenemedi. Üniversite adını yazmaya devam edebilirsiniz.
          </Alert>
        )}
        {knownUniversityId !== null && facultiesError === knownUniversityId && (
          <Alert severity="warning" sx={{ mt: 1 }} action={
            <Button color="inherit" size="small" onClick={() => {
              setFacultiesError(null)
              setFacultiesRetry((n) => n + 1)
            }}>
              Tekrar dene
            </Button>
          }>
            Bu üniversitenin fakülte ve bölüm önerileri yüklenemedi. Alanı serbestçe doldurabilirsiniz.
          </Alert>
        )}
        {/* Plan seçilmez: seçilen sınıftan gelir (salt okunur). */}
        {resolutionFailed && (
          <Alert severity="warning" sx={{ mt: 2 }} action={
            <Button color="inherit" size="small" onClick={() => setResolutionRetry((n) => n + 1)}>
              Tekrar dene
            </Button>
          }>
            Ders planı alınamadı (sunucuya ulaşılamadı). Tekrar deneyin ya da sayfayı yenileyin.
          </Alert>
        )}
        {resolution && (
          <Typography variant="body2" sx={{ mt: 2 }} color={planId === '' ? 'error.main' : 'text.primary'}>
            {planId === '' ? (
              <>
                {resolution.requestedLabel} ve öncesine ait ders planı yok. Ayarlar &gt; Ders Plan ve İçerikleri'nden yükleyin.
              </>
            ) : (
              <>
                Öğrenci <b>{selectedPlan?.label ?? resolution.planLabel}</b> ders planına tabi olacaktır
                {String(resolution.planId) === planId && resolution.planLabel !== resolution.requestedLabel
                  ? ` (${resolution.requestedLabel} planı yüklenmemiş, en yakın eski plan)`
                  : ''}
                .
              </>
            )}
            {resolution.planId !== null && String(resolution.planId) !== planId && planId !== '' && (
              <Button size="small" sx={{ ml: 1 }} disabled={readOnly}
                onClick={() => {
                  setEdited(true)
                  setPlanId(String(resolution.planId))
                }}>
                Güncel planı kullan ({resolution.planLabel})
              </Button>
            )}
          </Typography>
        )}
        {/* Aynı TC'li başka kayıt varsa (öğrenci birden çok yatay geçiş yaptıysa) burada listelenir. */}
        <SameStudentRecords tcNo={form.tcNo} excludeId={record?.id ?? null} />
      </Paper>

      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="h6" sx={{ mb: 1.5 }}>
          Belgeler
        </Typography>
        <RecordDocuments recordId={record?.id ?? null} pending={pendingDocs} onPendingChange={editPending}
          onSections={setSections} disabled={readOnly} />
      </Paper>

      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="h6" sx={{ mb: 1.5 }}>
          Ders eşleştirme
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2 }}>
          <TextField select size="small" label="Not dönüşüm tablosu" value={gradeTableId} disabled={readOnly}
            onChange={(e) => {
              setEdited(true)
              setGradeTableId(e.target.value)
            }} sx={{ minWidth: 260 }}>
            {gradeTables.map((g) => (
              <MenuItem key={g.id} value={String(g.id)}>
                {g.code} · {g.name}
              </MenuItem>
            ))}
          </TextField>
        </Box>
        {/* Öğrencinin not tablosu ile seçilen PT tablosu yan yana: kontrol için başka sayfaya gitmeye gerek kalmasın. */}
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-start', mb: 2 }}>
          <Box sx={{ flex: '1 1 420px', minWidth: 0 }}>
            <GradeScaleTable rows={scale} onChange={editScale} onFillYalova={fillYalovaScale}
              grades={grades} disabled={readOnly || busy} />
          </Box>
          <Box sx={{ flex: '1 1 420px', minWidth: 0 }}>
            <GradeTablePreview gradeTableId={gradeTableId} />
          </Box>
        </Box>
        {plans.length === 0 && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            Henüz ders planı yüklenmemiş. Ayarlar &gt; Ders Plan ve İçerikleri'nden yükleyin.
          </Alert>
        )}
        {/* Word formu düzeninde: solda öğrencinin dersi, karşısında Yalova dersi (3.1). */}
        <MatchBoard sources={sources} onSourcesChange={editSources} matches={matches} onMatchesChange={editMatches}
          onSuggest={setMatches} results={results} planCourses={planCourses} sections={sections}
          disabled={readOnly} suggestionsEnabled={record?.status !== 'WORDE_AKTARILDI' && (record?.unlocks.length ?? 0) === 0}
          countedCredit={placement?.countedCredit ?? null} />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Notlar seçilen PT tablosuyla Yalova notuna çevrilir (öğrencinin not tablosu girildiyse önce harfin üst puanı
          alınır). Puan iki aralığın arasında kalırsa ya da birleştirilen
          derslerin ortalaması iki harf arasında kalırsa öğrenci lehine üstteki not verilir. İngilizce Yalova dersi
          Türkçe dersle ve FD/FF/DZ notuyla sistem "sayılmaz" önerir; komisyon yine de sayabilir.
          Adı aynı dersler ve Türk Dili / Atatürk İlkeleri kendiliğinden dolar; diğer derslerde isme göre öneri
          kesik çerçeveyle kutuya yazılır. Kutuya tıklayınca önerilenler ve öğrencinin yarıyılından başlayan tam
          plan açılır. Öneri kabul değildir; adı farklı derste komisyon içeriğe bakarak karar verir.
          Eşleşme tikini hoca koyar; sistem hiçbir zaman kendiliğinden işaretlemez. Üstteki onay kutusu
          işaretlenmeden kayıt yapılamaz ve Word çıktısı alınamaz; Word'e sadece &quot;Eşleşme&quot; tiki işaretli
          eşleştirmeler girer.
        </Typography>
      </Paper>

      {record && (
        <Paper sx={{ p: 2, mb: 2 }}>
          <Typography variant="h6" sx={{ mb: 1.5 }}>
            Word çıktıları
          </Typography>
          <RecordExports recordId={record.id} refreshKey={exportsKey}
            changedSinceExport={record.status === 'DEGISTIRILIYOR'} disabled={readOnly} />
          {record.unlocks.length > 0 && (
            <Box sx={{ mt: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 500 }}>
                Kilidi açanlar
              </Typography>
              {record.unlocks.map((u) => (
                <Typography key={u.unlockedAt} variant="body2" color="text.secondary">
                  {u.unlockedByName} · {new Date(u.unlockedAt).toLocaleString('tr-TR')}
                </Typography>
              ))}
            </Box>
          )}
        </Paper>
      )}
      {record && (
        <Typography variant="body2" color="text.secondary">
          Kaydı açan: {record.createdByName} · {new Date(record.createdAt).toLocaleString('tr-TR')}
          {record.updatedByName &&
            record.updatedAt &&
            ` · Son değiştiren: ${record.updatedByName} · ${new Date(record.updatedAt).toLocaleString('tr-TR')}`}
        </Typography>
      )}
    </>
  )
}
