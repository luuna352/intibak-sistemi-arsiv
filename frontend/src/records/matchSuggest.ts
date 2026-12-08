// Bu puanlar kabul kararı değildir; yalnızca hocanın inceleyeceği adayları sıralar.
import { courseKey, toNumber, type EditMatch, type YalovaCourse } from './records'
import { autoMatches, newMatch, normalizeName, type EditSource } from './sourceCourses'

// Uzun ifadeler önce çevrilir; örneğin "veri tabanı", tek başına "veri"ye dönüşmemeli.
const synonyms: [string, string[]][] = [
  ['objectoriented', ['nesneye yönelik', 'nesne yönelimli', 'object oriented']],
  ['database', ['veri tabanı', 'veritabanı', 'databases', 'database']],
  ['linearalgebra', ['doğrusal cebir', 'lineer cebir', 'linear algebra']],
  ['differentialequations', ['diferansiyel denklemler', 'differential equations']],
  ['logiccircuits', ['mantık devreleri', 'logic circuits', 'digital logic']],
  ['numericalmethods', ['sayısal yöntemler', 'numerical methods']],
  ['technicalenglish', ['teknik ingilizce', 'technical english']],
  ['programming', ['programlama', 'programlamaya', 'programming']],
  ['data', ['veri', 'data']], ['structures', ['yapıları', 'structures', 'structure']],
  ['algorithm', ['algoritma', 'algoritmalar', 'algorithms', 'algorithm']],
  ['computer', ['bilgisayar', 'computers', 'computer']],
  ['network', ['ağ', 'ağları', 'networks', 'network']],
  ['operating', ['işletim', 'operating']], ['system', ['sistem', 'sistemleri', 'systems', 'system']],
  ['mathematics', ['matematik', 'mathematics', 'math']], ['physics', ['fizik', 'physics']],
  ['discrete', ['ayrık', 'discrete']], ['probability', ['olasılık', 'probability']],
  ['statistics', ['istatistik', 'statistics']], ['electronics', ['elektronik', 'electronics']],
  ['software', ['yazılım', 'software']], ['engineering', ['mühendisliği', 'engineering']],
  ['introduction', ['giriş', 'introduction']], ['organization', ['organizasyonu', 'organization']],
  ['architecture', ['mimari', 'mimarisi', 'architecture']],
]
const plain = (name: string) => normalizeName(name).replace(/ı/g, 'i')
const translations = synonyms.flatMap(([word, aliases]) => aliases.map((alias) => [plain(alias), word]))
  .sort((a, b) => b[0].length - a[0].length)

// Aynı ad her tuşta yeniden çözülmesin (uzun transkript × plan); sonuç sadece ada bağlıdır.
const nameCache = new Map<string, { numbers: string; words: Set<string> }>()
function nameInfo(name: string) {
  let info = nameCache.get(name)
  if (!info) {
    info = parseName(name)
    if (nameCache.size > 5000) nameCache.clear()
    nameCache.set(name, info)
  }
  return info
}

function parseName(name: string) {
  let text = ` ${plain(name)} `
  for (const [alias, word] of translations) text = text.replaceAll(` ${alias} `, ` ${word} `)
  const words = text.trim().split(/\s+/)
  // Numaralar benzerliği artırmaz; farklı seviyedeki dersler ayrıca cezalandırılır.
  return {
    numbers: words.filter((w) => /^\d+$/.test(w)).join(' '),
    words: new Set(words.filter((w) => w && !/^\d+$/.test(w) && !['ve', 'and', 'to', 'of'].includes(w))),
  }
}

const codeOf = (code: string | null) => (code ?? '').toLocaleUpperCase('tr').replace(/[^\p{L}\d]/gu, '')
const proximity = (a: number | null, b: number | null) =>
  a !== null && b !== null && a > 0 && b > 0 ? 5 * Math.min(a, b) / Math.max(a, b) : 0

// Kredi/AKTS ve yakın kod tek başına en fazla 15 puandır; 45 eşiği ilgisiz dersleri öneriden çıkarır.
export const SUGGESTION_THRESHOLD = 45
// Açılır listedeki 2. ve 3. adaylar için daha düşük baraj: kutuya kendiliğinden yazılmazlar, sadece hocaya
// seçenek olarak gösterilirler (örneğin "Fizik 2" için Physics 1 de listede görünür).
export const LIST_THRESHOLD = 20
export type CourseSuggestion<T extends YalovaCourse = YalovaCourse> = { course: T; score: number }

/** Saf sıralama: aynı girdiye aynı adaylar döner; eşit puanda plandaki sıra korunur. */
export function suggestCourses<T extends YalovaCourse>(
  source: Pick<EditSource, 'name' | 'code' | 'credit' | 'ects' | 'language'>, plan: T[], minScore = SUGGESTION_THRESHOLD,
): CourseSuggestion<T>[] {
  if (!source.name.trim()) return []
  // Kural 1: Türkçe ders İngilizce Yalova dersine sayılmaz; böyle bir aday hiç önerilmez (komisyon isterse tam
  // plandan elle seçebilir, kural 8). Tersi (İngilizce ders → Türkçe Yalova dersi, kural 2) önerilebilir.
  if (source.language === 'TR') plan = plan.filter((course) => course.language !== 'EN')
  const incoming = nameInfo(source.name)
  const code = codeOf(source.code)
  const prefix = code.match(/^([^\d]+)(\d+)$/)
  const seen = new Set<string>()
  return plan.flatMap((course) => {
    if (seen.has(courseKey(course))) return []
    seen.add(courseKey(course))
    const target = nameInfo(course.name)
    const overlap = [...incoming.words].filter((w) => target.words.has(w)).length
    const union = new Set([...incoming.words, ...target.words]).size
    let score = union ? 70 * overlap / union : 0
    if (normalizeName(source.name) === normalizeName(course.name)) score += 10
    const targetCode = codeOf(course.code)
    if (code && code === targetCode) score += 55
    else {
      const other = targetCode.match(/^([^\d]+)(\d+)$/)
      if (prefix && other && prefix[1] === other[1]) {
        score += 5 * Math.max(0, 1 - Math.abs(Number(prefix[2]) - Number(other[2])) / 100)
      }
    }
    score += proximity(toNumber(source.credit), course.credit) + proximity(toNumber(source.ects), course.ects)
    if (incoming.numbers && target.numbers && incoming.numbers !== target.numbers) score -= 40
    else if (incoming.numbers !== target.numbers) score -= 10
    return score >= minScore ? [{ course, score }] : []
  }).sort((a, b) => b.score - a.score)
}

/**
 * Türkçe derste kural 1 yüzünden önerilmeyen İngilizce karşılık (ör. "Fizik I" → Physics 1). Kutu boş kaldığında
 * hocaya nedenini göstermek için; kutuya yazılmaz. Türkçe olmayan derste ya da uyan İngilizce ders yoksa null.
 */
export function englishOnlyCounterpart<T extends YalovaCourse>(
  source: Pick<EditSource, 'name' | 'code' | 'credit' | 'ects' | 'language'>, plan: T[],
): T | null {
  if (source.language !== 'TR') return null
  const english = plan.filter((course) => course.language === 'EN')
  return suggestCourses({ ...source, language: 'EN' }, english)[0]?.course ?? null
}

/** Önce kesin kurallar, sonra en yüksek puanlı boş çift: aynı Yalova dersi iki kez önerilmez. */
export function suggestedMatches(sources: EditSource[], plan: YalovaCourse[], matches: EditMatch[]): EditMatch[] {
  const eligible = sources.filter((s) => !s.matchDismissed)
  const exact = autoMatches(eligible, plan, matches)
  const occupied = [...matches, ...exact]
  const usedSources = new Set(occupied.flatMap((m) => m.incoming.map((c) => c.sourceKey)))
  const usedYalova = new Set(occupied.flatMap((m) => m.yalova.map(courseKey)))
  const freePlan = plan.filter((c) => !usedYalova.has(courseKey(c)))
  const pairs = eligible.filter((s) => !usedSources.has(s.key))
    .flatMap((source) => suggestCourses(source, freePlan).map((candidate) => ({ source, ...candidate })))
    .sort((a, b) => b.score - a.score)
  const result = [...exact]
  for (const { source, course } of pairs) {
    if (usedSources.has(source.key) || usedYalova.has(courseKey(course))) continue
    result.push({ ...newMatch([source.key], [course], () => ''), guessed: true, counted: false })
    usedSources.add(source.key)
    usedYalova.add(courseKey(course))
  }
  return result
}
