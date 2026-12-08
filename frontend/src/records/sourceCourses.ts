// Öğrencinin ders listesi (transkriptteki bütün dersler) ve eşleştirme ekranının kuralları: otomatik eşleştirme
// (kural 3 ve 4) ve kural 5b işareti. Backend: RecordService.SourceCourse*.
import {
  courseKey,
  lines,
  newKey,
  toNumber,
  withPlanTopics,
  type EditMatch,
  type Language,
  type YalovaCourse,
} from './records'
import type { Problem } from '../components/problems'
import { courseNumberError } from './courseNumber'

// Backend SourceCourseView.
export type SourceCourseView = {
  code: string | null
  name: string
  semester: string | null
  credit: number | null
  ects: number | null
  language: Language
  grade: string | null
  // Dersin kalıcı kimliği (V19): kaydederken geri gönderilir, ders yerinde güncellenir.
  id: number | null
  // Komisyon karşılığı elle seçti ya da bilerek boşalttı (V28, S21): kayıt açılınca derse öneri yazılmaz.
  matchDismissed?: boolean
}

// Ekranda düzenlenen ders: kutular metin tutar. key: eşleştirmedeki karşı ders bu numarayla listedeki derse bağlanır
// (dizideki sıra değil; satır silinince/eklenince bağlantılar karışmasın).
export type EditSource = {
  key: number
  // Kayıtta zaten olan dersin kimliği; yeni eklenen satırda null.
  id: number | null
  code: string
  name: string
  semester: string
  credit: string
  ects: string
  grade: string
  language: Language
  // Yalnızca formda tutulur: komisyonun seçtiği/kayıtlı dil, ad önerisiyle değiştirilmez.
  languageTouched: boolean
  // Elle seçilen/boşaltılan ders kendiliğinden yeniden eşleştirilmez. Kaydedilir ve kayıt açılınca geri gelir (V28).
  matchDismissed?: boolean
}

// Plandaki Yalova dersi, ekranda gruplamak için yarıyılı ve seçmeli grubuyla (backend CurriculumService.Course).
export type PlanCourse = YalovaCourse & { semester: number | null; groupName: string | null; compulsory: boolean }

export const emptySource = (): EditSource => ({
  key: newKey(),
  id: null,
  code: '',
  name: '',
  semester: '',
  credit: '',
  ects: '',
  grade: '',
  language: 'TR',
  languageTouched: false,
})

export const toEditSource = (s: SourceCourseView): EditSource => ({
  key: newKey(),
  id: s.id,
  code: s.code ?? '',
  name: s.name,
  semester: s.semester ?? '',
  credit: s.credit?.toString() ?? '',
  ects: s.ects?.toString() ?? '',
  grade: s.grade ?? '',
  language: s.language,
  // Kayıtlı dil komisyonun kararıdır (eşleştirmedeki countedTouched gibi).
  languageTouched: true,
  // Kayıtlı "elle seçildi/boşaltıldı" kararı (S21); işaretsiz derse açılışta öneri gelebilir, form kirlenmez (S20).
  matchDismissed: s.matchDismissed === true,
})

/** Tamamen boş ve hiçbir eşleştirmede kullanılmayan satır kayda gitmez (yeni eklenip doldurulmamış satır). */
export function sourcesToSend(sources: EditSource[], matches: EditMatch[]): EditSource[] {
  const used = new Set(matches.flatMap((m) => m.incoming.map((c) => c.sourceKey)))
  return sources.filter(
    (s) => used.has(s.key) || [s.code, s.name, s.semester, s.credit, s.ects, s.grade].some((x) => x.trim() !== ''),
  )
}

/** Backend'e gidecek biçim (RecordService.SourceCourseInput). */
export const toSourceInput = (s: EditSource) => ({
  id: s.id,
  code: s.code,
  name: s.name,
  semester: s.semester,
  credit: toNumber(s.credit),
  ects: toNumber(s.ects),
  language: s.language,
  grade: s.grade,
  matchDismissed: s.matchDismissed === true,
})

// "BL": önceki üniversitede alınıp notsuz geçirilmiş ders; gerçek harf önceki kaydın transkriptinden yazılır.
export const isBL = (grade: string) => grade.trim().toLocaleUpperCase('tr') === 'BL'

// 0.5: öğrencinin ders listesindeki kredi ve AKTS kutuları. Kutunun id'si ve hata özetindeki maddeler.
export const sourceFieldId = (key: number, field: 'credit' | 'ects') => `ders-${key}-${field}`
export function sourceProblems(sources: EditSource[]): Problem[] {
  return sources.flatMap((s, i) =>
    (['credit', 'ects'] as const).flatMap((field) => {
      const error = courseNumberError(s[field])
      if (!error) return []
      const course = [s.code, s.name].filter((x) => x.trim() !== '').join(' ') || 'adsız ders'
      const label = field === 'credit' ? 'Kredi' : 'AKTS'
      return [{ field: sourceFieldId(s.key, field), text: `Öğrencinin dersleri, ${i + 1}. satır (${course}): ${label}: ${error}` }]
    }),
  )
}

// Sondaki Roma rakamı (I-X) sayıya çevrilir ("Fizik II" = "Fizik 2", "Fizik V" = "Fizik 5"); backend
// MatchCalculator.ROMAN ile aynı. Türkçe küçük harfte "I" -> "ı" olduğu için iki yazım da var.
const ROMAN: Record<string, string> = {
  i: '1', ı: '1',
  ii: '2', ıı: '2',
  iii: '3', ııı: '3',
  iv: '4', ıv: '4',
  v: '5',
  vi: '6', vı: '6',
  vii: '7', vıı: '7',
  viii: '8', vııı: '8',
  ix: '9', ıx: '9',
  x: '10',
}

/**
 * Ad karşılaştırması için sadeleştirme (backend MatchCalculator.normalizeName ile birebir aynı kural; ikisi farklı
 * olursa ekran "aynı ad" deyip backend "içerik karşılaştırması" diyebilir): Türkçe küçük harf, harf/rakam dışı her
 * şey boşluk, sondaki I-X Roma rakamı sayı. "FİZİK - II" ile "fizik 2" aynı sonucu verir.
 */
export function normalizeName(name: string): string {
  const words = name
    .toLocaleLowerCase('tr')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(' ')
  const last = words[words.length - 1]
  words[words.length - 1] = ROMAN[last] ?? last
  return words.join(' ')
}

/**
 * Kural 3 dersi mi: Türk Dili (öğrencide "Türkçe" de olabilir) ya da Atatürk İlkeleri ve İnkılap Tarihi. Sondaki
 * numarayla birlikte döner ("Türk Dili II" -> { kind: 'DIL', number: '2' }); numara yoksa null. Otomatik eşleştirme
 * sadece tür ve numara ikisi de tutuyorsa yapılır; numarasız dersi komisyon eşleştirir.
 */
export function commonCourse(name: string): { kind: 'DIL' | 'TARIH'; number: string | null } | null {
  const n = normalizeName(name)
  const last = n.split(' ').pop() ?? ''
  const number = /^\d+$/.test(last) ? last : null
  if (n.includes('türk dili') || n.includes('türkçe')) return { kind: 'DIL', number }
  // Backend'deki Yalova tarafı kelimeleri: "atatürk", "inkılap", "inkilap".
  if (n.includes('atatürk') || n.includes('inkılap') || n.includes('inkilap')) return { kind: 'TARIH', number }
  return null
}

/** Öğrenci derslerinin sadeleştirilmiş adları (kural 4 kontrolünde her ders için listeyi baştan taramamak için). */
export const sourceNames = (sources: EditSource[]) =>
  new Set(sources.filter((s) => s.name.trim() !== '').map((s) => normalizeName(s.name)))

/**
 * Kural 5b (Yalova dersi seçilirken): Yalova dersinin içeriği yok ve öğrencinin listesinde aynı adlı ders yok. Bu ders
 * içerikle karşılaştırılamaz; yanında kırmızı ünlem gösterilir. Kutuya tahminle gelebilir veya elle seçilebilir;
 * bu kabul değildir, komisyon onayı gerekir.
 * names: sourceNames sonucu.
 */
export const noContentNoName = (c: YalovaCourse, names: Set<string>) =>
  lines(c.content ?? '').length === 0 && !names.has(normalizeName(c.name))

/** Yeni eşleştirme satırı: seçilen karşı dersler ve Yalova dersleri (Yalova konuları plandan gelir). */
export function newMatch(sourceKeys: number[], yalova: YalovaCourse[], contentOf: (key: number) => string): EditMatch {
  const base: EditMatch = {
    key: newKey(),
    // Dersin seçilmesi onay değildir; Eşleşme tikini komisyon ayrıca koyar.
    counted: false,
    countedTouched: false,
    incoming: sourceKeys.map((sourceKey) => ({ key: newKey(), sourceKey, content: contentOf(sourceKey) })),
    yalova: [],
    yalovaTopics: {},
  }
  return { ...base, ...withPlanTopics(base, yalova) }
}

/**
 * Otomatik eşleştirme (kural 3 ve 4): henüz hiçbir satırda olmayan öğrenci dersleri, yine hiçbir satırda olmayan
 * Yalova dersleriyle birebir eşleşir. Önce adı aynı olanlar (kural 4), sonra Türk Dili / tarih dersleri tür ve
 * numarası tutuyorsa (kural 3). Adı farklı diğer dersler eşleşmez: onları komisyon seçip içerikle karşılaştırır.
 * Dönen satırlar mevcut satırlara eklenecek yeni satırlardır.
 */
export function autoMatches(sources: EditSource[], plan: YalovaCourse[], matches: EditMatch[]): EditMatch[] {
  const usedSources = new Set(matches.flatMap((m) => m.incoming.map((c) => c.sourceKey)))
  const usedYalova = new Set(matches.flatMap((m) => m.yalova.map(courseKey)))
  const free = sources.filter((s) => s.name.trim() !== '' && !usedSources.has(s.key))
  const result: EditMatch[] = []

  const take = (s: EditSource, y: YalovaCourse) => {
    usedSources.add(s.key)
    usedYalova.add(courseKey(y))
    result.push(newMatch([s.key], [y], () => ''))
  }

  // Plan derslerinin sadeleştirilmiş adları bir kez hesaplanır (her öğrenci dersi için tekrar tekrar değil).
  const planInfo = plan.map((c) => ({ c, name: normalizeName(c.name), common: commonCourse(c.name) }))
  // Kural 1 kutuyu kendiliğinden doldururken de geçerlidir; tam plandan elle seçim serbesttir.
  const languageAllowed = (s: EditSource, c: YalovaCourse) => s.language !== 'TR' || c.language !== 'EN'

  // Kural 4: ad aynı.
  for (const s of free) {
    const name = normalizeName(s.name)
    const y = planInfo.find((p) => !usedYalova.has(courseKey(p.c)) && languageAllowed(s, p.c) && p.name === name)
    if (y) take(s, y.c)
  }
  // Kural 3: Türk Dili / tarih, tür ve numara aynı.
  for (const s of free) {
    if (usedSources.has(s.key)) continue
    const sc = commonCourse(s.name)
    if (!sc || sc.number === null) continue
    const y = planInfo.find(
      (p) => !usedYalova.has(courseKey(p.c)) && languageAllowed(s, p.c)
        && p.common?.kind === sc.kind && p.common.number === sc.number,
    )
    if (y) take(s, y.c)
  }
  return result
}

/**
 * Kayda/önizlemeye gidecek ders listesi ve her dersin o listedeki sırası. Eşleştirmedeki karşı ders backend'e bu
 * sıra numarasıyla gider (indexOf: -1 = listede yok).
 */
export function sendPlan(sources: EditSource[], matches: EditMatch[]) {
  const list = sourcesToSend(sources, matches)
  const index = new Map(list.map((s, i) => [s.key, i]))
  return { list, indexOf: (key: number) => index.get(key) ?? -1 }
}
