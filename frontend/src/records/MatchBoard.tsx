import { memo, useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import Alert from '@mui/material/Alert'
import Autocomplete from '@mui/material/Autocomplete'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import CheckCircle from '@mui/icons-material/CheckCircle'
import CompareArrows from '@mui/icons-material/CompareArrows'
import DeleteOutlined from '@mui/icons-material/DeleteOutlined'
import ExpandLess from '@mui/icons-material/ExpandLess'
import ExpandMore from '@mui/icons-material/ExpandMore'
import LinkOff from '@mui/icons-material/LinkOff'
import RadioButtonUnchecked from '@mui/icons-material/RadioButtonUnchecked'
import ContentComparison from './ContentComparison'
import NoContentMark from './NoContentMark'
import { courseNumberError, gradeError } from './courseNumber'
import { guessLanguage } from './courseLanguage'
import { englishOnlyCounterpart, LIST_THRESHOLD, suggestCourses, suggestedMatches } from './matchSuggest'
import {
  buildBlocks,
  changeYalova,
  detachSource,
  distinctCourses,
  orderBySemester,
  searchCourses,
  notInPlan,
  pickForSource,
  withoutSource,
  type Block,
} from './matchRows'
import {
  NO_CONTENT_NO_NAME,
  courseKey,
  findSection,
  lacksContent,
  type DocumentSection,
  type EditMatch,
  type MatchView,
  type YalovaCourse,
} from './records'
import {
  emptySource,
  isBL,
  noContentNoName,
  sourceFieldId,
  sourceNames,
  type EditSource,
  type PlanCourse,
} from './sourceCourses'

type Props = {
  sources: EditSource[]
  onSourcesChange: Dispatch<SetStateAction<EditSource[]>>
  matches: EditMatch[]
  onMatchesChange: Dispatch<SetStateAction<EditMatch[]>>
  // Kendiliğinden eklenen öneriler bu yoldan yazılır (S20): öneri kullanıcının değişikliği değildir, formu "değişti"
  // yapmaz. Verilmezse onMatchesChange kullanılır.
  onSuggest?: Dispatch<SetStateAction<EditMatch[]>>
  // Hesap sonucu (backend önizlemesi); sırası matches ile aynı.
  results: MatchView[]
  // Seçilen sınıfın planındaki Yalova dersleri (yarıyılı ve seçmeli grubuyla).
  planCourses: PlanCourse[]
  // Öğrencinin ders içerik belgesinin bölümleri (A3): içerik karşılaştırmasında kullanılır.
  sections: DocumentSection[]
  disabled: boolean
  // Word'e aktarılmış kayıtta alanlar sonradan açılsa bile yeni öneri kendiliğinden eklenmez.
  suggestionsEnabled?: boolean
  // Hesaplanan sayılan kredi toplamı; tablo kaydırılırken başlık satırında görünür kalır (null: henüz hesaplanmadı).
  countedCredit?: number | null
}

// Bloğun sütunları: öğrencinin dersi | Yalova dersi | Yalova notu | sayıldı | içerik karşılaştırması.
const BLOCK_COLUMNS = 'minmax(600px, 5fr) minmax(280px, 3fr) 52px 60px 40px'
// lg altında (dar ekran) blok iki satıra iner: üstte öğrencinin dersi, altında Yalova dersi | not | tik | içerik simgesi.
const NARROW_COLUMNS = 'minmax(0, 1fr) 52px 60px 40px'
const BLOCK_GRID = { xs: NARROW_COLUMNS, lg: BLOCK_COLUMNS }
// Dar ekranda sağ sütunların satır içi küçük etiketi (geniş ekranda başlık satırı gösterir).
const NARROW_ONLY = { display: { xs: 'block', lg: 'none' } }
// Öğrenci dersinin sütunları: kod, yarıyıl, ad, kredi, AKTS, not, dil, düğmeler.
const SOURCE_COLUMNS = '108px 36px minmax(140px, 1fr) 44px 44px 48px 56px 88px'

// Eşleşmemiş satırın seçili Yalova dersleri: her çizimde aynı dizi olmalı; yeni [] olursa Autocomplete değerin
// değiştiğini sanıp yazılan metni siler.
const NO_YALOVA: YalovaCourse[] = []
const label = (c: YalovaCourse) => `${c.code ? c.code + ' ' : ''}${c.name}`

// usedCourses'un imzadan kurulan hali: [[eşleştirme key'i, [courseKey...]], ...].
function usedFromSignature(signature: string): Map<string, number> {
  const used = new Map<string, number>()
  for (const [key, courses] of JSON.parse(signature) as [number, string[]][]) {
    for (const c of courses) used.set(c, key)
  }
  return used
}

/**
 * Ders eşleştirme ekranı (3.1), resmi Word formunun düzeninde: her satırın solunda öğrencinin geldiği üniversitede
 * aldığı ders, tam karşısında Yalova'daki karşılığı. Öğrencinin bütün dersleri (eşleşmeyenler de) satır olarak durur;
 * adı aynı dersler ve Türk Dili / Atatürk İlkeleri dersleri kural 3/4 ile kendiliğinden dolar.
 * Diğer derslerde puanlı tahmin kutuya yazılır; öneri kabul değildir, tiki komisyon koyar.
 * Önerilerin altındaki tam plan öğrencinin dersinin yarıyılından başlar.
 * Aynı Yalova dersine sayılan dersler tek blokta toplanır (çoğa-bir), birden çok Yalova dersi de seçilebilir.
 * Adı farklı derste içerik karşılaştırması açılır (kural 5).
 *
 * Hız: her blok memo'lu; bir kutuya yazınca sadece o blok yeniden çizilir (200 derse kadar liste olabilir). Yalova
 * dersi seçme kutusu (Autocomplete) sadece tıklanınca açılır; 200 satırda 200 açılır liste çizilmez.
 */
function MatchBoard({ sources, onSourcesChange, matches, onMatchesChange, onSuggest, results, planCourses, sections,
  disabled, suggestionsEnabled = true, countedCredit = null }: Props) {
  const blocks = useMemo(() => buildBlocks(sources, matches), [sources, matches])
  const choices = useMemo(() => distinctCourses(planCourses), [planCourses])

  // Yalnızca boşta ve elle dokunulmamış derslere öneri eklenir. Kilitli kaydın açılması hiçbir satırı değiştirmez.
  const addSuggestions = onSuggest ?? onMatchesChange
  useEffect(() => {
    if (disabled || !suggestionsEnabled || planCourses.length === 0) return
    if (suggestedMatches(sources, planCourses, matches).length === 0) return
    addSuggestions((prev) => {
      const added = suggestedMatches(sources, planCourses, prev)
      return added.length ? [...prev, ...added] : prev
    })
  }, [disabled, suggestionsEnabled, sources, planCourses, matches, addSuggestions])

  // Hangi Yalova dersi hangi eşleştirmede: sadece Yalova dersleri değişince yeni Map olur (içerik kutusuna yazmak ya
  // da kutuyu işaretlemek bütün blokları yeniden çizdirmesin).
  const usedSignature = JSON.stringify(matches.map((m) => [m.key, m.yalova.map(courseKey)]))
  const used = useMemo(() => usedFromSignature(usedSignature), [usedSignature])

  // Açılır listedeki ipuçları (ders başka satırda mı, içeriği var mı) sadece liste açıkken okunur; en son listeyi
  // ref'ten okuyan sabit fonksiyonlar bloklara verilir, her tuşta bütün bloklar yeniden çizilmesin.
  const latest = useRef({ sources, matches })
  useEffect(() => {
    latest.current = { sources, matches }
  }, [sources, matches])
  const ownerName = useCallback((matchKey: number) => {
    const { sources: list, matches: all } = latest.current
    const m = all.find((x) => x.key === matchKey)
    return (m?.incoming ?? []).map((c) => list.find((s) => s.key === c.sourceKey)?.name ?? '').filter(Boolean).join(', ')
  }, [])
  const isNoContent = useCallback((c: YalovaCourse) => noContentNoName(c, sourceNames(latest.current.sources)), [])

  const onField = useCallback(
    (key: number, field: keyof EditSource, value: string) => {
      onSourcesChange((prev) => prev.map((s) => {
        if (s.key !== key) return s
        const updated = { ...s, [field]: value }
        // Elle seçilen dil korunur; yeni derste komisyon dokunana kadar adın önerisi izlenir.
        if (field === 'language') updated.languageTouched = true
        if (field === 'name' && !s.languageTouched) {
          updated.language = guessLanguage(value) ?? s.language
        }
        return updated
      }))
      // Ders bilgisi değişince onaylanmamış tahmin yeni bilgiyle hesaplanır. Dil değişikliği de kural 1'i korur.
      if (field === 'name' || field === 'code' || field === 'credit' || field === 'ects' || field === 'language') {
        onMatchesChange((prev) => {
          const next = prev.filter((m) => !(m.guessed && m.incoming.length === 1 && m.incoming[0].sourceKey === key))
          return next.length === prev.length ? prev : next
        })
      }
    },
    [onSourcesChange, onMatchesChange],
  )
  const onDelete = useCallback(
    (key: number) => {
      onSourcesChange((prev) => prev.filter((s) => s.key !== key))
      onMatchesChange((prev) => withoutSource(prev, key))
    },
    [onSourcesChange, onMatchesChange],
  )
  const onDetach = useCallback(
    (matchKey: number, sourceKey: number) => {
      onSourcesChange((prev) => prev.map((s) => s.key === sourceKey ? { ...s, matchDismissed: true } : s))
      onMatchesChange((prev) => detachSource(prev, matchKey, sourceKey))
    },
    [onMatchesChange, onSourcesChange],
  )
  // Öğrenci dersinin içeriği belgede adıyla aranır (bulunamazsa boş; içerik karşılaştırmasında yazılır ya da seçilir).
  const onPick = useCallback(
    (sourceKey: number, course: YalovaCourse) => {
      onSourcesChange((prev) => prev.map((s) => s.key === sourceKey ? { ...s, matchDismissed: true } : s))
      const contentOf = (key: number) =>
        findSection(sections, latest.current.sources.find((s) => s.key === key)?.name ?? '')?.content ?? ''
      onMatchesChange((prev) => pickForSource(prev, sourceKey, course, contentOf))
    },
    [onMatchesChange, onSourcesChange, sections],
  )
  const onChangeYalova = useCallback(
    (matchKey: number, value: YalovaCourse[]) => {
      // Boşaltılan satır artık bulunamayacağı için, karar öğrenci derslerinin üzerinde tutulur.
      const keys = new Set(latest.current.matches.find((m) => m.key === matchKey)?.incoming.map((c) => c.sourceKey))
      onSourcesChange((prev) => prev.map((s) => keys.has(s.key) ? { ...s, matchDismissed: true } : s))
      onMatchesChange((prev) => changeYalova(prev, matchKey, value))
    },
    [onMatchesChange, onSourcesChange],
  )
  const onUpdate = useCallback(
    (matchKey: number, change: Partial<EditMatch>) =>
      onMatchesChange((prev) => prev.map((m) => (m.key === matchKey ? { ...m, ...change } : m))),
    [onMatchesChange],
  )

  // "+ Ders ekle" sonrası odak yeni satırın kod kutusuna gelir (sekreter satıra tıklamak zorunda kalmasın).
  const focusKey = useRef<number | null>(null)
  const boardRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (focusKey.current === null) return
    const input = boardRef.current?.querySelector<HTMLInputElement>(`input[data-source-key="${focusKey.current}"]`)
    if (input) {
      input.focus()
      focusKey.current = null
    }
  }, [sources])
  const onAdd = () => {
    const added = emptySource()
    focusKey.current = added.key
    onSourcesChange((prev) => [...prev, added])
  }

  const unmatched = blocks.filter((b) => b.match === null && b.sources[0].name.trim() !== '').length

  return (
    <Paper ref={boardRef} variant="outlined" sx={{ p: 1.5, mb: 2 }}>
      {/* Sayfa kaydırılırken ekranın üstünde kalır (üst çubuk static olduğundan top: 0). */}
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', mb: 1, py: 0.5,
        position: 'sticky', top: 0, zIndex: 3, bgcolor: 'background.paper' }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Dersler
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {sources.length} öğrenci dersi · {unmatched} eşleşmemiş
        </Typography>
        <Box sx={{ flex: 1 }} />
        <Chip color="primary" variant="outlined" sx={{ fontWeight: 600 }}
          label={`Sayılan kredi: ${countedCredit === null ? '…' : countedCredit.toLocaleString('tr-TR')}`} />
      </Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Adı aynı dersler ve Türk Dili / Atatürk İlkeleri dersleri kendiliğinden dolar.
        Diğer derslerde kutuya isme göre en yakın ders öneri olarak yazılır (kesik çerçeveli).
        Kutuya tıklayınca önerilenler ve öğrencinin yarıyılından başlayan tam plan açılır; kod ya da adla aranabilir.
        Eşleşme tikini hoca koyar; sadece tikli satırlar sayılır ve Word'e girer.
        Çok dersli blokta ilk dersin yarıyılı kullanılır.
        Aynı Yalova dersi birden çok derse seçilirse dersler tek satırda birleşir (çoğa-bir).
      </Typography>

      {/* Geniş ekranda tablo kendi içinde yana kayar; dar ekranda satırlar alt alta iner. Başlık satırı kaydırınca üstte kalır. */}
      <Box sx={{ maxHeight: 720, overflow: 'auto', border: 1, borderColor: 'divider', borderRadius: 1 }}>
        <Box sx={{ minWidth: { xs: 0, lg: 1040 } }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: BLOCK_COLUMNS }, gap: 1, px: 0.5, py: 0.5,
            position: 'sticky', top: 0, bgcolor: 'background.paper', zIndex: 2, borderBottom: 1, borderColor: 'divider' }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: SOURCE_COLUMNS, gap: 0.5 }}>
              {['Kod', 'Yy', 'Öğrencinin aldığı ders', 'Kredi', 'AKTS', 'Not', 'Dil', ''].map((h, i) => (
                <Header key={i} text={h} />
              ))}
            </Box>
            {/* Dar ekranda bu başlıklar her satırda küçük etiket olarak görünür. */}
            <Box sx={{ display: { xs: 'none', lg: 'contents' } }}>
              <Header text="Yalova Üniversitesi'ndeki karşılığı" />
              <Header text="Not" />
              <Header text="Eşleşme" />
              <Header text="" />
            </Box>
          </Box>
          {blocks.map((b) => (
            <BlockRow key={b.key} block={b} r={b.index >= 0 ? results[b.index] : undefined} planCourses={choices}
              used={used} sections={sections} disabled={disabled} ownerName={ownerName} isNoContent={isNoContent}
              onField={onField} onDelete={onDelete} onDetach={onDetach} onPick={onPick}
              onChangeYalova={onChangeYalova} onUpdate={onUpdate} />
          ))}
          {sources.length === 0 && (
            <Typography variant="body2" color="text.secondary" sx={{ p: 1 }}>
              Henüz ders yok. Öğrencinin transkriptindeki dersleri "+ Ders ekle" ile girin.
            </Typography>
          )}
        </Box>
      </Box>
      <Button size="small" sx={{ mt: 1 }} disabled={disabled}
        onClick={onAdd}>
        + Ders ekle
      </Button>
      {planCourses.length === 0 && (
        <Alert severity="info" sx={{ mt: 1 }}>
          Seçilen sınıfın ders planı yok ya da boş. Planlar Ayarlar &gt; Ders Plan ve İçerikleri'nden yüklenir.
        </Alert>
      )}
    </Paper>
  )
}

// memo: formun başka bir alanına (ör. öğrenci adı) yazınca bu bölüm yeniden çizilmez.
export default memo(MatchBoard)

function Header({ text }: { text: string }) {
  return (
    <Typography variant="caption" sx={{ fontWeight: 600 }}>
      {text}
    </Typography>
  )
}

type BlockProps = {
  block: Block
  r: MatchView | undefined
  planCourses: PlanCourse[]
  used: Map<string, number>
  sections: DocumentSection[]
  disabled: boolean
  ownerName: (matchKey: number) => string
  isNoContent: (c: YalovaCourse) => boolean
  onField: (key: number, field: keyof EditSource, value: string) => void
  onDelete: (key: number) => void
  onDetach: (matchKey: number, sourceKey: number) => void
  onPick: (sourceKey: number, course: YalovaCourse) => void
  onChangeYalova: (matchKey: number, value: YalovaCourse[]) => void
  onUpdate: (matchKey: number, change: Partial<EditMatch>) => void
}

// Blok yeniden çizilsin mi? Dersleri aynı nesnelerse ve hesap sonucunun içeriği aynıysa hayır (blok listesi her
// değişiklikte yeniden kurulur ama değişmeyen bloklar çizilmez).
function sameBlock(a: BlockProps, b: BlockProps) {
  return (Object.keys(a) as (keyof BlockProps)[]).every((k) => {
    if (k === 'r') return JSON.stringify(a.r) === JSON.stringify(b.r)
    if (k === 'block') {
      return a.block.match === b.block.match && a.block.index === b.block.index
        && a.block.sources.length === b.block.sources.length
        && a.block.sources.every((s, i) => s === b.block.sources[i])
    }
    return a[k] === b[k]
  })
}

// Bir blok: soldaki öğrenci ders(ler)i, sağdaki Yalova ders(ler)i (Word'deki birleşik hücre gibi bir kez), Yalova notu,
// sayıldı kutusu; altında uyarılar ve içerik karşılaştırması.
const BlockRow = memo(function BlockRow(props: BlockProps) {
  const { block, r, planCourses, sections, disabled, onField, onDelete, onDetach, onUpdate } = props
  const m = block.match
  // İçerik karşılaştırması kapalı başlar, hoca simgeyle açar. Adı farklı satırda (kural 5) simge turuncudur.
  const [showContent, setShowContent] = useState(false)
  const contentShown = m !== null && m.yalova.length > 0 && showContent
  const contentNeeded = r?.basis === 'CONTENT'
  const missingFromPlan = m ? notInPlan(m, planCourses) : []
  // Kural 6 (3.5): kredi uyumsuzsa satır kırmızı; kayıt engellenmez.
  const creditWarning = m && m.yalova.length > 0 ? (r?.creditWarning ?? null) : null

  return (
    <Box data-credit-warning={creditWarning ? 'true' : undefined}
      sx={{ borderBottom: 1, borderColor: 'divider', px: 0.5, py: 0.5,
        ...(creditWarning && { bgcolor: '#fdecea', boxShadow: (t) => `inset 4px 0 0 ${t.palette.error.main}` }) }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: BLOCK_GRID, gap: 1, alignItems: 'start' }}>
        <Box sx={{ gridColumn: { xs: '1 / -1', lg: 'auto' } }}>
          {block.sources.map((s) => (
            <SourceLine key={s.key} s={s} match={m} sections={sections} disabled={disabled}
              canDetach={m !== null && block.sources.length > 1} onField={onField} onDelete={onDelete}
              onDetach={onDetach} />
          ))}
          {block.sources.length === 0 && (
            <Typography variant="body2" color="text.secondary" sx={{ py: 0.5 }}>
              Öğrencinin dersi listeden silinmiş; Yalova dersini kaldırın ya da yeniden eşleştirin.
            </Typography>
          )}
        </Box>
        <Box>
          <Typography variant="caption" sx={{ fontWeight: 600, ...NARROW_ONLY }}>
            Yalova Üniversitesi'ndeki karşılığı
          </Typography>
          <YalovaCell {...props} />
          {m?.yalova.map((c) => {
            const p = planCourses.find((x) => courseKey(x) === courseKey(c))
            return (
              <Typography key={courseKey(c)} variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                {c.code ?? ''} · {p?.semester ? `${p.semester}. yy · ` : ''}{c.credit ?? '-'} kr · {c.ects ?? '-'} AKTS
                {c.language === 'EN' ? ' · EN' : ''}
              </Typography>
            )
          })}
          {missingFromPlan.length > 0 && (
            <Typography variant="caption" color="warning.main" sx={{ display: 'block' }}>
              Seçilen sınıfın planında yok: {missingFromPlan.map(label).join(', ')}. Sınıf değiştiyse dersi yeniden
              seçin.
            </Typography>
          )}
        </Box>
        <Box>
          <Typography variant="caption" sx={{ fontWeight: 600, ...NARROW_ONLY }}>Not</Typography>
          <Typography variant="body2" sx={{ fontWeight: 600, pt: { xs: 0.5, lg: 0.75 } }}>
            {r?.grade ?? ''}
          </Typography>
        </Box>
        <Box>
          <Typography variant="caption" sx={{ fontWeight: 600, ...NARROW_ONLY }}>Eşleşme</Typography>
          {m && m.yalova.length > 0 && (
            // Tik yalnızca komisyonun onayıyla konur; sisteme ait öneri onay yerine geçmez.
            <Tooltip title={m.counted ? 'Eşleşme onaylı; sayılır ve Word\'e girer. Kaldırmak için tıklayın.' : 'Eşleşme onaysız; sayılmaz ve Word\'e girmez. Onaylamak için tıklayın.'}>
              <Checkbox size="small" color="success" checked={m.counted} disabled={disabled}
                icon={<RadioButtonUnchecked fontSize="small" />} checkedIcon={<CheckCircle fontSize="small" />}
                onChange={(e) => onUpdate(m.key, { counted: e.target.checked, countedTouched: true, guessed: false })}
                slotProps={{ input: { 'aria-label': 'Eşleşme' } }} />
            </Tooltip>
          )}
        </Box>
        <Box sx={{ pt: { xs: 2, lg: 0 } }}>
          {m && m.yalova.length > 0 && (
            <IconButton size="small" aria-label="İçerik karşılaştırması" color={contentShown ? 'primary' : contentNeeded ? 'warning' : 'default'}
              onClick={() => setShowContent(!contentShown)}>
              <CompareArrows fontSize="small" />
            </IconButton>
          )}
        </Box>
      </Box>

      {m && r && r.problems.length > 0 && m.yalova.length > 0 && (
        <Alert severity={m.counted ? 'error' : 'warning'} sx={{ mt: 0.5, py: 0 }}>
          {m.counted ? 'Bu satır bu haliyle sayılamaz (eksik bilgi): ' : ''}
          {r.problems.join(' ')}
        </Alert>
      )}
      {/* Kural uyarısı engel değil: sistem "sayılmaz" önerir, komisyon isterse kutuyu işaretleyip sayar. */}
      {m && r && r.warnings.length > 0 && (
        <Alert severity={m.counted ? 'info' : 'warning'} sx={{ mt: 0.5, py: 0 }}>
          Kurala göre sayılmaz önerisi: {r.warnings.join(' ')}
          {m.counted ? ' Komisyon kararıyla sayılıyor.' : ' Komisyon yine de saymak isterse "Eşleşme" tikini işaretleyebilir.'}
        </Alert>
      )}
      {creditWarning && (
        <Alert severity="error" sx={{ mt: 0.5, py: 0 }}>
          {creditWarning} Kayıt engellenmez; karar komisyonundur.
        </Alert>
      )}
      {contentShown && m && (
        <ContentComparison match={m} result={r} sections={sections} sources={block.sources} disabled={disabled}
          onChange={(change) => onUpdate(m.key, change)} />
      )}
    </Box>
  )
}, sameBlock)

// Sağ hücre: seçili Yalova dersleri. Tıklanınca kod ya da ad yazılarak seçilen açılır liste olur.
type YalovaOption = YalovaCourse & { suggestionRank?: number }
function YalovaCell({ block, r, planCourses, used, disabled, ownerName, isNoContent, onPick, onChangeYalova }: BlockProps) {
  const [editing, setEditing] = useState(false)
  // Tam plan yarıyıl sırasıyla görünür; kod/ad araması aynı sırayı koruyarak süzer.
  const [typed, setTyped] = useState('')
  const m = block.match
  const value = m?.yalova ?? NO_YALOVA
  const canEdit = !disabled && block.sources.length > 0
  const options = useMemo(() => {
    // Kapalı kutuların listesini hesaplamayız; uzun transkriptte yalnızca açılan hücre sıralanır.
    if (!editing) return []
    // Çok dersli blokta adaylar puanla birleşir; aynı ders öneri grubunda yalnız bir kez görünür.
    const ranked = block.sources.flatMap((s) => suggestCourses(s, planCourses, LIST_THRESHOLD))
      .sort((a, b) => b.score - a.score)
    const top = distinctCourses(ranked.map((s) => s.course)).slice(0, 3)
    return [...top.map((c, i) => ({ ...c, suggestionRank: i + 1 })),
      ...orderBySemester(planCourses, block.sources[0]?.semester ?? '').map((c) => ({ ...c, suggestionRank: 0 }))]
  }, [editing, block.sources, planCourses])
  // Kutu boşsa ve kural 1 bir İngilizce karşılığı öneriden çıkardıysa nedeni kutunun altında yazılır.
  const hiddenEnglish = useMemo(() => {
    if (value.length > 0 || !canEdit) return null
    for (const s of block.sources) {
      const c = englishOnlyCounterpart(s, planCourses)
      if (c) return c
    }
    return null
  }, [value.length, canEdit, block.sources, planCourses])

  const chip = (c: YalovaCourse, extra: object = {}) => {
    const missing = m !== null && lacksContent(m, r?.basis, c)
    return (
      <Tooltip title={m?.guessed ? 'İsme göre öneri — kontrol edip Eşleşme tikini koyun' : ''}>
        <Chip size="small" label={label(c)} color={missing ? 'error' : 'default'}
          variant={m?.guessed || missing ? 'outlined' : 'filled'}
          sx={m?.guessed ? { borderStyle: 'dashed' } : undefined}
          icon={missing ? <NoContentMark /> : undefined} {...extra} />
      </Tooltip>
    )
  }

  if (!editing) {
    return (
      <Box>
      <Box role="button" tabIndex={canEdit ? 0 : -1} aria-label="Yalova dersi seç" aria-disabled={!canEdit}
        onClick={() => canEdit && setEditing(true)}
        onKeyDown={(e) => {
          if (canEdit && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault()
            setEditing(true)
          }
        }}
        sx={{ minHeight: 34, border: 1, borderColor: 'divider', borderRadius: 1, px: 0.75, py: 0.5,
          display: 'flex', flexWrap: 'wrap', gap: 0.5, alignItems: 'center', cursor: canEdit ? 'text' : 'default',
          '&:hover': canEdit ? { borderColor: 'text.primary' } : undefined }}>
        {value.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            {canEdit ? 'Yalova dersi seçin' : '-'}
          </Typography>
        ) : (
          value.map((c) => <Box key={courseKey(c)}>{chip(c)}</Box>)
        )}
      </Box>
      {hiddenEnglish && (
        <Tooltip title="Türkçe ders İngilizce derse sayılmaz (kural 1); komisyon isterse listeden yine de seçebilir.">
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
            {label(hiddenEnglish)} İngilizce olduğu için önerilmedi.
          </Typography>
        </Tooltip>
      )}
      </Box>
    )
  }

  return (
    <Autocomplete<YalovaOption, true>
      multiple
      size="small"
      options={options}
      value={value}
      inputValue={typed}
      onInputChange={(_, text) => setTyped(text)}
      // Kural 1 önerileri süzer; tam plandaki İngilizce dersler elle seçim için görünür kalır.
      open={editing && canEdit}
      disabled={!canEdit}
      onClose={(_, reason) => {
        if (reason === 'escape' || reason === 'selectOption') {
          setEditing(false)
          setTyped('')
        }
      }}
      // İlk uyan ders işaretli gelir: kodu yazıp Enter'a basmak yeter.
      autoHighlight
      filterOptions={(options, state) => state.inputValue.trim()
        ? searchCourses(options.filter((c) => !c.suggestionRank), state.inputValue) : options}
      groupBy={(c) => {
        if (c.suggestionRank) return 'Önerilen'
        const semester = (c as PlanCourse).semester
        return semester == null ? 'Diğer' : `${semester}. yarıyıl`
      }}
      getOptionKey={(c) => `${courseKey(c)}|${c.suggestionRank}`}
      getOptionLabel={label}
      isOptionEqualToValue={(a, b) => courseKey(a) === courseKey(b)}
      onChange={(_, v) => {
        // İlk elle seçim tahminin yerine geçer; elle kurulmuş satırda bire-çok seçimi sürer.
        const added = v.filter((c) => !value.some((old) => courseKey(old) === courseKey(c)))
        if (m) onChangeYalova(m.key, m.guessed && added.length ? added : v)
        else if (v.length > 0) onPick(block.sources[0].key, v[v.length - 1])
      }}
      // Odak kutunun dışına çıkınca (seçim bitti) yeniden etikete döner; kutudaki etiketlere tıklamak çıkış sayılmaz.
      onBlur={(e: React.FocusEvent<HTMLDivElement>) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setEditing(false)
          setTyped('')
        }
      }}
      renderOption={(props, option) => {
        const { key, ...optionProps } = props
        // Seçenekler plandan gelir (yarıyılı ve seçmeli grubuyla); seçili değerler kayıttaki kopyadır.
        const c = option as PlanCourse
        const owner = used.get(courseKey(c))
        const elsewhere = owner !== undefined && owner !== m?.key
        const noContent = isNoContent(c)
        return (
          // Açılır listenin kendi satırı (li); MenuItem sadece Menu içinde çalışır.
          <Box component="li" key={key} {...optionProps} sx={{ display: 'block !important' }}>
            <Typography variant="body2" color={noContent ? 'error' : undefined}
              sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              {noContent && <NoContentMark />}
              {option.suggestionRank ? `${option.suggestionRank}. ` : ''}{label(c)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {c.semester ? `${c.semester}. yy · ` : ''}{c.credit ?? '-'} kr · {c.ects ?? '-'} AKTS
              {c.language === 'EN' ? ' · EN' : ''}
              {c.compulsory ? '' : ` · seçmeli${c.groupName ? ` (${c.groupName})` : ''}`}
              {noContent ? ` · ${NO_CONTENT_NO_NAME.toLocaleLowerCase('tr')}` : ''}
              {elsewhere ? ` · "${ownerName(owner)}" satırında, seçilirse birleşir` : ''}
            </Typography>
          </Box>
        )
      }}
      renderValue={(v, getItemProps) =>
        v.map((c, i) => {
          const { key, ...itemProps } = getItemProps({ index: i })
          return <Box key={key} component="span">{chip(c, itemProps)}</Box>
        })
      }
      noOptionsText="Planda bu yazıya uyan ders yok"
      renderInput={(params) => <TextField {...params} autoFocus placeholder="Kod ya da ad yazın" />}
    />
  )
}

type SourceLineProps = {
  s: EditSource
  match: EditMatch | null
  sections: DocumentSection[]
  canDetach: boolean
  disabled: boolean
  onField: (key: number, field: keyof EditSource, value: string) => void
  onDelete: (key: number) => void
  onDetach: (matchKey: number, sourceKey: number) => void
}

// Öğrencinin bir dersi: kutular doğrudan düzenlenir (transkript okuma hatalarını düzeltmek için).
function SourceLine({ s, match, sections, canDetach, disabled, onField, onDelete, onDetach }: SourceLineProps) {
  const [open, setOpen] = useState(false)
  const field = (name: keyof EditSource) => ({
    value: s[name],
    disabled,
    size: 'small' as const,
    variant: 'standard' as const,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => onField(s.key, name, e.target.value),
  })
  const creditError = courseNumberError(s.credit)
  const ectsError = courseNumberError(s.ects)
  const gradeProblem = gradeError(s.grade)
  const suggestedLanguage = guessLanguage(s.name)
  // Dersin içeriği: eşleştirmede yazılmışsa o, yoksa öğrencinin içerik belgesinde dersin adıyla bulunan bölüm.
  const content = open
    ? (match?.incoming.find((c) => c.sourceKey === s.key && c.content.trim() !== '')?.content
      ?? findSection(sections, s.name)?.content ?? '')
    : ''
  return (
    <Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: SOURCE_COLUMNS, gap: 0.5, alignItems: 'center' }}>
        <TextField {...field('code')} slotProps={{ htmlInput: { 'aria-label': 'Kod', 'data-source-key': s.key } }} />
        <TextField {...field('semester')} slotProps={{ htmlInput: { 'aria-label': 'Yarıyıl' } }} />
        <TextField {...field('name')} slotProps={{ htmlInput: { 'aria-label': 'Ders adı' } }} />
        {/* Negatif, 999.9'dan büyük ya da iki ondalıklı sayı anında kırmızı; açıklama üzerine gelince görünür. */}
        <TextField {...field('credit')} id={sourceFieldId(s.key, 'credit')} error={!!creditError}
          slotProps={{ htmlInput: { 'aria-label': 'Kredi', title: creditError ?? undefined } }} />
        <TextField {...field('ects')} id={sourceFieldId(s.key, 'ects')} error={!!ectsError}
          slotProps={{ htmlInput: { 'aria-label': 'AKTS', title: ectsError ?? undefined } }} />
        {/* Biçimi yanlış not (ör. 101, A1) ve BL anında kırmızı; notun tabloda olup olmadığını sunucu söyler. */}
        <TextField {...field('grade')} error={isBL(s.grade) || !!gradeProblem}
          slotProps={{ htmlInput: { 'aria-label': 'Not', title: gradeProblem ?? undefined } }} />
        <TextField {...field('language')} select slotProps={{ htmlInput: { 'aria-label': 'Dil' } }}>
          <MenuItem value="TR">TR</MenuItem>
          <MenuItem value="EN">EN</MenuItem>
        </TextField>
        <Box sx={{ display: 'flex' }}>
          <IconButton size="small" aria-label="İçeriği göster" onClick={() => setOpen(!open)}>
            {open ? <ExpandLess fontSize="small" /> : <ExpandMore fontSize="small" />}
          </IconButton>
          {canDetach && match && (
            <IconButton size="small" aria-label="Satırdan ayır" disabled={disabled}
              onClick={() => onDetach(match.key, s.key)}>
              <LinkOff fontSize="small" />
            </IconButton>
          )}
          <IconButton size="small" aria-label="Dersi sil" disabled={disabled} onClick={() => onDelete(s.key)}>
            <DeleteOutlined fontSize="small" />
          </IconButton>
        </Box>
      </Box>
      {/* Ad ile komisyonun dili farklı görünüyorsa yalnızca ipucu verilir; kayıt engellenmez. */}
      {s.languageTouched && suggestedLanguage !== null && suggestedLanguage !== s.language && (
        <Typography variant="caption" color="warning.main" sx={{ display: 'block' }}>
          Ders adı {suggestedLanguage === 'EN' ? 'İngilizce' : 'Türkçe'} görünüyor; dil {suggestedLanguage} olmalı mı?
        </Typography>
      )}
      {gradeProblem && (
        <Typography variant="caption" color="error" sx={{ display: 'block' }}>
          {gradeProblem}
        </Typography>
      )}
      {/* BL: önceki üniversitede notsuz geçirilmiş ders; gerçek harf önceki kaydın transkriptinden yazılır. */}
      {isBL(s.grade) && (
        <Typography variant="caption" color="error" sx={{ display: 'block' }}>
          BL notsuzdur: gerçek harf notunu öğrencinin önceki kaydının transkriptinden yazın.
        </Typography>
      )}
      {open && (
        <Typography variant="body2" component="div" color={content.trim() === '' ? 'text.secondary' : undefined}
          sx={{ whiteSpace: 'pre-wrap', maxHeight: 200, overflow: 'auto', bgcolor: 'action.hover', borderRadius: 1,
            p: 1, my: 0.5 }}>
          {content.trim() === ''
            ? 'İçerik yok: eşleştirmede yazılmamış, belgede de bu adla bölüm bulunamadı.'
            : content}
        </Typography>
      )}
    </Box>
  )
}
