// İntibak kaydı ekranlarının ortak tipleri ve yardımcıları (backend: RecordService kayıtları).

export type RecordStatus = 'OLUSTURULUYOR' | 'DEGISTIRILIYOR' | 'IPTAL' | 'WORDE_AKTARILDI'

export type RecordListItem = {
  id: number
  tcMasked: string
  fullName: string
  // Ayarlar > Kayıt Türleri'ndeki tür (kimlik ve adı).
  transferTypeId: number
  transferTypeLabel: string
  university: string | null
  createdByName: string
  createdAt: string
  updatedByName: string | null
  updatedAt: string | null
  status: RecordStatus
  statusLabel: string
}

export type RecordDetail = {
  id: number
  tcNo: string
  fullName: string
  // Ayarlar > Kayıt Türleri'ndeki tür (kimlik ve adı).
  transferTypeId: number
  transferTypeLabel: string
  university: string | null
  facultyDepartment: string | null
  registrationDate: string | null
  prepStatus: PrepStatus
  departmentLanguage: DepartmentLanguage
  status: RecordStatus
  statusLabel: string
  createdByName: string
  createdAt: string
  updatedByName: string | null
  updatedAt: string | null
}

// Eski kayıtlarda kalan alanlar: formda artık sorulmuyor, hesapta kullanılmıyor (veritabanı kolonları sonra
// kaldırılacak). Kaydederken olduğu gibi geri gönderilir.
export type PrepStatus = 'PASSED' | 'NOT_TAKEN' | 'UNKNOWN'
export type DepartmentLanguage = 'TR' | 'EN30' | 'EN100' | 'UNKNOWN'

// Durum etiketinin rengi: MUI Chip renk adları.
export const statusColor: Record<RecordStatus, 'info' | 'warning' | 'default' | 'success'> = {
  OLUSTURULUYOR: 'info',
  DEGISTIRILIYOR: 'warning',
  IPTAL: 'default',
  WORDE_AKTARILDI: 'success',
}

// Her durumun anlamı (kayıt hangi işlemle o duruma geçer). Listede durum etiketinin üzerine gelince görünür.
export const statusMeaning: Record<RecordStatus, string> = {
  OLUSTURULUYOR: 'Kayıt yeni açıldı, henüz değiştirilmedi.',
  DEGISTIRILIYOR: 'Kayıt açıldıktan sonra en az bir kez değiştirildi (Word\'e aktarıldıktan sonra değişirse de bu duruma döner).',
  IPTAL: 'Kayıt iptal edildi; listede gizli, silinmedi. "İptali geri al" ile önceki durumuna döner.',
  WORDE_AKTARILDI: 'İntibak formu Word belgesi olarak alındı; kayıt kilitli. Değiştirmek için kaydı açıp "Düzenlemeyi Aç"a basılır.',
}

// Backend /api/records/status-counts: her durumda kaç kayıt var (bütün kayıtlar, aramadan bağımsız).
export type StatusCount = { status: RecordStatus; label: string; count: number }

/** "2026-11-21T10:00:00Z" -> "21.11.2026" (boşsa boş metin). */
export const formatDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('tr-TR') : '')

// ---- Ders eşleştirme (backend: RecordService.MatchView / Evaluation) ----

export type Language = 'TR' | 'EN'

export type CourseView = {
  code: string | null
  name: string
  credit: number | null
  ects: number | null
  language: Language
  grade: string | null
  convertedGrade: string | null
  // Dersin içeriği, konu konu (kural 5). covered: Yalova konusu karşı derste karşılanıyor mu.
  topics: { text: string; covered: boolean }[]
  // Karşı dersin öğrencinin ders listesindeki sırası; semester: karşı dersin ya da Yalova dersinin yarıyılı.
  source: number | null
  semester: string | null
  // Yalova dersinin kaydetme anındaki T ve U+L saatleri (V27).
  theoryHours?: number | null
  practiceHours?: number | null
}

export type MatchView = {
  counted: boolean
  incoming: CourseView[]
  yalova: CourseView[]
  grade: string | null
  yalovaCredit: number
  // Eksik bilgi: satır bu haliyle sayılamaz (not yok, ders seçilmemiş...).
  problems: string[]
  // Kural önerisi: sistem "sayılmaz" der ama komisyon yine de sayabilir (dil farkı, başarısız not...).
  warnings: string[]
  // Sistemin önerisi: eksik bilgi ve kural uyarısı yoksa true.
  suggestCounted: boolean
  // Hangi kural: Türk Dili / tarih ve aynı ad doğrudan kabul, ad farklıysa içerik karşılaştırması (kural 3-5).
  basis: 'COMMON_COURSE' | 'SAME_NAME' | 'CONTENT' | null
  basisLabel: string | null
  // İçerik örtüşme yüzdesi: karşılanan / toplam Yalova konusu (konu girilmemişse null). Eşik yok.
  contentPercent: number | null
  // Kural 6 (3.5): gelen derslerin kredisi (yoksa AKTS'si) Yalova derslerininkinin yarısından azsa uyarı metni.
  // Öneriyi değiştirmez, kaydı engellemez; satır kırmızı gösterilir, karar komisyonundur.
  creditWarning: string | null
}

export type Placement = { countedCredit: number; classLevel: number; semester: number; reason: string }

export type Evaluation = { matches: MatchView[]; placement: Placement }

// Eşleştirme satırındaki karşı kurum dersi: öğrencinin ders listesindeki bir derse bağlıdır (sourceKey = o dersin
// key'i); kod, ad, not gibi bilgiler listeden okunur. content: bu eşleştirmedeki içerik karşılaştırması için dersin
// içeriği, her satır bir konu. key: React'in satırları ayırt etmesi için sabit numara.
export type EditIncoming = {
  key: number
  sourceKey: number
  content: string
}

// Plandan seçilen Yalova dersi (kayda metin olarak kopyalanır). content: plandaki içeriği (sadece plan listesinde
// gelir; seçilince konulara kopyalanır, dersin kendisinde tutulmaz). semester/theoryHours/practiceHours: Word çıktısı
// için kaydetme anında saklanır (V27).
export type YalovaCourse = {
  code: string | null
  name: string
  credit: number | null
  ects: number | null
  language: Language
  semester?: string | number | null
  theoryHours?: number | null
  practiceHours?: number | null
  content?: string | null
}

// Bir Yalova dersinin konuları: text = her satır bir konu (kutuda yazıldığı gibi), covered = karşılanıyor
// işaretli konuların metinleri. Metin ayrı tutulur ki yazarken boş satır (yeni konu) kaybolmasın.
export type YalovaTopics = { text: string; covered: string[] }

// countedTouched: komisyon "Eşleşme" tikine kendisi dokundu mu? Dokunmadıysa sistem tiki sadece kaldırabilir;
// dokunduysa (ya da kayıt açıldıysa) komisyonun kararı korunur. yalovaTopics: Yalova derslerinin konuları
// (anahtar: courseKey).
export type EditMatch = {
  key: number
  counted: boolean
  countedTouched: boolean
  // Yalnızca formda: isme göre öneri, komisyon onaylayana kadar tahmindir; API'ye gönderilmez.
  guessed?: boolean
  incoming: EditIncoming[]
  yalova: YalovaCourse[]
  yalovaTopics: Record<string, YalovaTopics>
}

/** Yalova dersini tanıyan anahtar (kodu olmayan dersler de var; kod + ad birlikte). */
export const courseKey = (c: YalovaCourse) => `${c.code ?? ''}|${c.name}`

/** Kutudaki metni konulara böler: her satır bir konu, boş satırlar atlanır. */
export const lines = (text: string) =>
  text
    .split('\n')
    .map((x) => x.trim())
    .filter((x) => x !== '')

// Kural 5b'nin ekrandaki metni (backend MatchCalculator.NO_CONTENT_NO_NAME ile aynı).
export const NO_CONTENT_NO_NAME = 'İçeriği yok, isim benzerliği yok'

/**
 * Kural 5b: satır içerik karşılaştırmasına düştü (adlar farklı) ama bu Yalova dersinin konusu yok mu? Öyleyse
 * dersin yanında kırmızı ünlem gösterilir; sistem eşleştirmeyi önermez.
 */
export const lacksContent = (m: EditMatch, basis: MatchView['basis'] | undefined, c: YalovaCourse) =>
  basis === 'CONTENT' && lines(m.yalovaTopics[courseKey(c)]?.text ?? '').length === 0

// Öğrencinin ders içerik belgesinin bir bölümü (backend: ContentDocument.Section). Belge sunucuda saklanmaz;
// bölümler sadece bu formun hafızasında durur, seçilen bölüm karşı dersin içerik kutusuna kopyalanır.
export type DocumentSection = { heading: string; code: string | null; content: string }

// Ad karşılaştırması için sadeleştirme: Türkçe küçük harf, harf/rakam dışı her şey boşluk, fazla boşluk tek.
// ı -> i: Türkçe küçültmede "II" "ıı" olur ama elle yazılan "ii" öyle kalır; ikisi aynı sayılsın.
const plainName = (s: string) =>
  s
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

/**
 * Karşı dersin adını belgede arar: başlığında dersin adı geçen bölümler aday olur, en çok satırı olan seçilir
 * (başta içindekiler listesi varsa oradaki boş bölüm değil, asıl bölüm gelsin). Bulunamazsa null; o zaman
 * komisyon bölümü listeden elle seçer.
 */
export function findSection(sections: DocumentSection[], courseName: string): DocumentSection | null {
  const name = plainName(courseName)
  if (name === '') return null
  let best: DocumentSection | null = null
  for (const s of sections) {
    if (s.content === '' || !` ${plainName(s.heading)} `.includes(` ${name} `)) continue
    if (!best || lines(s.content).length > lines(best.content).length) best = s
  }
  return best
}

let nextKey = 1
export const newKey = () => nextKey++

export const emptyMatch = (): EditMatch => ({
  key: newKey(),
  counted: false,
  countedTouched: false,
  incoming: [],
  yalova: [],
  yalovaTopics: {},
})

// "3,5" gibi Türkçe virgüllü yazımı da kabul eder; boş kutu = değer yok (null).
export const toNumber = (s: string): number | null => (s.trim() === '' ? null : Number(s.replace(',', '.')))

/**
 * Yalova dersleri seçilince: yeni seçilen dersin konuları plandaki içeriğinden gelir (A2). Daha önce konusu yazılmış
 * ders değişmez; komisyonun yazdığı ya da işaretlediği konular ezilmez. İçerik dersin içinde taşınmaz.
 */
export function withPlanTopics(m: EditMatch, value: YalovaCourse[]): Pick<EditMatch, 'yalova' | 'yalovaTopics'> {
  const yalovaTopics = { ...m.yalovaTopics }
  for (const c of value) {
    const key = courseKey(c)
    if (!yalovaTopics[key] && c.content) yalovaTopics[key] = { text: c.content, covered: [] }
  }
  const yalova = value.map(({ code, name, credit, ects, language, semester, theoryHours, practiceHours }) => ({
    code,
    name,
    credit,
    ects,
    language,
    semester: semester == null ? null : String(semester),
    theoryHours: theoryHours ?? null,
    practiceHours: practiceHours ?? null,
  }))
  return { yalova, yalovaTopics }
}

/**
 * Kayıttan gelen satırı düzenlenebilir hale getirir. sourceKeyOf: karşı dersin öğrencinin listesindeki dersinin
 * key'i (sayfa, kayıttaki listeyi ekrana alırken verir).
 */
export function toEditMatch(m: MatchView, sourceKeyOf: (c: CourseView) => number): EditMatch {
  return {
    key: newKey(),
    counted: m.counted,
    // Kaydedilmiş karar komisyonundur: sistem önerisi onu değiştirmez.
    countedTouched: true,
    incoming: m.incoming.map((c) => ({
      key: newKey(),
      sourceKey: sourceKeyOf(c),
      content: c.topics.map((t) => t.text).join('\n'),
    })),
    yalova: m.yalova.map((c) => ({
      code: c.code,
      name: c.name,
      credit: c.credit,
      ects: c.ects,
      language: c.language,
      semester: c.semester ?? null,
      theoryHours: c.theoryHours ?? null,
      practiceHours: c.practiceHours ?? null,
    })),
    yalovaTopics: Object.fromEntries(
      m.yalova.map((c) => [
        courseKey(c),
        { text: c.topics.map((t) => t.text).join('\n'), covered: c.topics.filter((t) => t.covered).map((t) => t.text) },
      ]),
    ),
  }
}

/**
 * Backend'e gidecek biçim (RecordService.MatchInput). indexOf: listedeki dersin gönderilen listedeki sırası (-1:
 * listede yok, o karşı ders gönderilmez). Karşı dersin bilgilerini backend listeden alır; buradan sadece sıra ve
 * içerik gider.
 */
export function toMatchInput(m: EditMatch, indexOf: (sourceKey: number) => number) {
  return {
    counted: m.counted,
    incoming: m.incoming
      .map((c) => ({
        source: indexOf(c.sourceKey),
        // Karşı dersin konularında "karşılanıyor" işareti yok.
        topics: lines(c.content).map((text) => ({ text, covered: false })),
      }))
      .filter((c) => c.source >= 0),
    yalova: m.yalova.map((c) => {
      const t = m.yalovaTopics[courseKey(c)] ?? { text: '', covered: [] }
      return {
        code: c.code,
        name: c.name,
        credit: c.credit,
        ects: c.ects,
        language: c.language,
        semester: c.semester == null ? null : String(c.semester),
        theoryHours: c.theoryHours ?? null,
        practiceHours: c.practiceHours ?? null,
        topics: lines(t.text).map((text) => ({ text, covered: t.covered.includes(text) })),
      }
    }),
  }
}

/**
 * Sistem "Eşleşme" tikini hiçbir zaman koymaz; komisyonun dokunmadığı tikli satırda suggestCounted=false
 * gelirse tiki kaldırır. Tahminlere dokunmaz; komisyonun dokunduğu veya kayıttan açılan satırın kararı korunur.
 * keys: önizleme istenirken satırların sırası; cevap gelene kadar satır silinmiş olabilir, bu yüzden satırlar
 * sıra numarasıyla değil key ile eşleştirilir. Değişiklik yoksa aynı dizi döner (gereksiz hesap yapılmasın).
 */
export function applySuggestions(matches: EditMatch[], keys: number[], results: MatchView[]): EditMatch[] {
  let changed = false
  const next = matches.map((m) => {
    const r = results[keys.indexOf(m.key)]
    if (!r || m.guessed || m.countedTouched || !m.counted || r.suggestCounted) return m
    changed = true
    return { ...m, counted: false }
  })
  return changed ? next : matches
}
