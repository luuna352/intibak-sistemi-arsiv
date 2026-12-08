// Word formu düzenindeki eşleştirme ekranının kuralları (3.1). Her öğrenci dersi bir satırdır; tam karşısında Yalova
// dersi durur. Aynı Yalova dersine sayılan birden çok öğrenci dersi tek blokta toplanır (çoğa-bir), Yalova hücresi
// Word'deki gibi bir kez yazılır. Veri yapısı değişmedi: öğrenci listesi (EditSource) ve eşleştirmeler (EditMatch).
import { courseKey, newKey, withPlanTopics, type EditMatch, type YalovaCourse } from './records'
import { newMatch, type EditSource } from './sourceCourses'

// Ekrandaki bir blok: bir eşleştirme (bir ya da birden çok öğrenci dersi + Yalova dersleri) ya da henüz eşleşmemiş
// tek öğrenci dersi (match = null). index: eşleştirmenin listedeki sırası (hesap sonucu bu sırayla gelir), yoksa -1.
export type Block = {
  key: string
  match: EditMatch | null
  index: number
  sources: EditSource[]
}

/**
 * Blokları transkript sırasıyla dizer: eşleştirme, içindeki ilk öğrenci dersinin yerinde durur; eşleşmeyen ders kendi
 * yerinde. Öğrenci dersi kalmamış eski eşleştirme (ders listeden silinmiş) en sona gelir.
 */
export function buildBlocks(sources: EditSource[], matches: EditMatch[]): Block[] {
  const position = new Map(sources.map((s, i) => [s.key, i]))
  const used = new Set<number>()
  const placed: { pos: number; block: Block }[] = []
  matches.forEach((m, index) => {
    const own = m.incoming
      .map((c) => c.sourceKey)
      .filter((k) => position.has(k))
      .sort((a, b) => position.get(a)! - position.get(b)!)
    own.forEach((k) => used.add(k))
    placed.push({
      pos: own.length > 0 ? position.get(own[0])! : Number.MAX_SAFE_INTEGER,
      // Kendiliğinden eşleşirken aynı öğrenci satırı korunur; ad yazılan kutu odağını kaybetmez.
      block: { key: own.length ? `s${own[0]}` : `m${m.key}`, match: m, index, sources: own.map((k) => sources[position.get(k)!]) },
    })
  })
  sources.forEach((s, i) => {
    if (!used.has(s.key)) placed.push({ pos: i, block: { key: `s${s.key}`, match: null, index: -1, sources: [s] } })
  })
  // Aynı yerde eşleştirme ve eşleşmeyen ders olamaz (ders ya birinde ya ötekinde); sıralama kararlıdır.
  return placed.sort((a, b) => a.pos - b.pos).map((p) => p.block)
}

/** Yalova dersi hangi eşleştirmede kullanılıyor (courseKey -> eşleştirmenin key'i). */
export function usedCourses(matches: EditMatch[]): Map<string, number> {
  const used = new Map<string, number>()
  for (const m of matches) for (const c of m.yalova) used.set(courseKey(c), m.key)
  return used
}

/**
 * Eşleşmemiş öğrenci dersine Yalova dersi seçildi. Ders başka bir eşleştirmede zaten varsa öğrenci dersi oraya
 * katılır (çoğa-bir; aynı Yalova dersi iki kez sayılıp kredisi iki kez toplanmasın). Yoksa yeni eşleştirme açılır.
 * Yeni satır tiksiz başlar; mevcut satıra ders eklemek o satırın tik kararını değiştirmez.
 * contentOf: öğrenci dersinin içeriği (belgede adıyla bulunur).
 */
export function pickForSource(
  matches: EditMatch[],
  sourceKey: number,
  course: YalovaCourse,
  contentOf: (key: number) => string,
): EditMatch[] {
  const owner = usedCourses(matches).get(courseKey(course))
  if (owner === undefined) return [...matches, newMatch([sourceKey], [course], contentOf)]
  return matches.map((m) =>
    m.key === owner
      ? { ...m, guessed: false,
        incoming: [...m.incoming, { key: newKey(), sourceKey, content: contentOf(sourceKey) }] }
      : m,
  )
}

/**
 * Eşleştirmenin Yalova dersleri değişti. Liste boşaldıysa eşleştirme kalkar, öğrenci dersleri eşleşmemiş satırlara
 * döner. Başka bir eşleştirmede kullanılan ders eklendiyse iki eşleştirme birleşir (öğrenci dersleri ve Yalova
 * dersleri tek blokta). Konular korunur; birleşen satırlardan biri tiksizse sonuç tiksizdir.
 */
export function changeYalova(matches: EditMatch[], matchKey: number, value: YalovaCourse[]): EditMatch[] {
  const target = matches.find((m) => m.key === matchKey)
  if (!target) return matches
  if (value.length === 0) return matches.filter((m) => m.key !== matchKey)
  const used = usedCourses(matches)
  const mergeKeys = new Set(
    value.map((c) => used.get(courseKey(c))).filter((k): k is number => k !== undefined && k !== matchKey),
  )
  const others = matches.filter((m) => mergeKeys.has(m.key))
  // Birleşen eşleştirmenin Yalova dersleri de bloğa gelir (aynı ders iki kez yazılmaz).
  const seen = new Set(value.map(courseKey))
  const extra: YalovaCourse[] = []
  for (const c of others.flatMap((m) => m.yalova)) {
    if (seen.has(courseKey(c))) continue
    seen.add(courseKey(c))
    extra.push(c)
  }
  const merged: EditMatch = {
    ...target,
    // Elle seçim tahminin yerini alır; tik kararı aşağıdaki kuralla korunur.
    guessed: false,
    // Tik ancak bütün satırlar tikliyse korunur; farklı kararlarda komisyon yeniden onaylar.
    counted: target.counted && others.every((m) => m.counted),
    countedTouched: target.countedTouched || others.some((m) => m.countedTouched),
    incoming: [
      ...target.incoming,
      ...others.flatMap((m) => m.incoming).filter((c) => !target.incoming.some((x) => x.sourceKey === c.sourceKey)),
    ],
    yalovaTopics: Object.assign({}, ...others.map((m) => m.yalovaTopics), target.yalovaTopics),
  }
  const next = { ...merged, ...withPlanTopics(merged, [...value, ...extra]) }
  return matches.filter((m) => !mergeKeys.has(m.key)).map((m) => (m.key === matchKey ? next : m))
}

/** Öğrenci dersi bloktan ayrılır (eşleşmemiş satıra döner); son ders de ayrılırsa eşleştirme kalkar. */
export function detachSource(matches: EditMatch[], matchKey: number, sourceKey: number): EditMatch[] {
  return matches.flatMap((m) => {
    if (m.key !== matchKey) return [m]
    const incoming = m.incoming.filter((c) => c.sourceKey !== sourceKey)
    return incoming.length === 0 ? [] : [{ ...m, incoming }]
  })
}

/** Öğrenci dersi listeden silindi: bulunduğu eşleştirmelerden çıkar; öğrenci dersi kalmayan eşleştirme kalkar. */
export function withoutSource(matches: EditMatch[], sourceKey: number): EditMatch[] {
  return matches.flatMap((m) => {
    if (!m.incoming.some((c) => c.sourceKey === sourceKey)) return [m]
    const incoming = m.incoming.filter((c) => c.sourceKey !== sourceKey)
    return incoming.length === 0 ? [] : [{ ...m, incoming }]
  })
}

/**
 * Açılır listede her Yalova dersi bir kez çıkar. Planda aynı ders iki seçmeli grupta (ör. İME'ye gidenler / gitmeyenler)
 * ayrı satır olarak durabilir; eşleştirme kod ve adla tutulduğu için ikisi aynı derstir, ilki kalır.
 */
export function distinctCourses<T extends YalovaCourse>(courses: T[]): T[] {
  const seen = new Set<string>()
  return courses.filter((c) => {
    const k = courseKey(c)
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

/**
 * Sınıf (dolayısıyla plan) değişince eski plandan seçilmiş Yalova dersleri satırda kalır; hangileri şu anki planda
 * yok? Plan henüz yüklenmediyse (boş) uyarı verilmez.
 */
export function notInPlan(m: EditMatch, planCourses: YalovaCourse[]): YalovaCourse[] {
  if (planCourses.length === 0) return []
  const keys = new Set(planCourses.map(courseKey))
  return m.yalova.filter((c) => !keys.has(courseKey(c)))
}

// Aramada büyük-küçük harf ve Türkçe harf farkı sayılmaz (ı/i, ş/s, ç/c, ğ/g, ö/o, ü/u): "turk dili" = "Türk Dili".
export const fold = (text: string) =>
  text.toLocaleLowerCase('tr').replace(/[ıİ]/g, 'i').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ğ/g, 'g')
    .replace(/ö/g, 'o').replace(/ü/g, 'u')
// Kodda boşluk ve tire de sayılmaz: "bsm 151" = "BSM151", "stj4" = "STJ-401".
const foldCode = (text: string) => fold(text).replace(/[\s-]/g, '')

/**
 * Yalova dersi seçerken kodu yazılanla başlayan veya adında yazılan geçen dersleri süzer.
 * Verilen sıra korunur; arama yarıyıl sırasını değiştirmez. Boş aramada tam liste döner.
 */
export function searchCourses<T extends YalovaCourse>(courses: T[], text: string): T[] {
  const typed = text.trim()
  if (typed === '') return [...courses]
  const code = foldCode(typed)
  const name = fold(typed).replace(/\s+/g, ' ')
  return courses.filter((c) =>
    (c.code !== null && code !== '' && foldCode(c.code).startsWith(code))
    || fold(c.name).replace(/\s+/g, ' ').includes(name),
  )
}

/**
 * Liste öğrencinin yarıyılından başlar, son yarıyıldan sonra başa döner; yarıyılsız dersler sona gelir.
 * Kararlı sıralama aynı yarıyıldaki plan sırasını korur. Boş/geçersiz yarıyılda plan sırası değişmez.
 * Kopya üzerinde çalışır; paylaşılan plan dizisini değiştirmez.
 */
export function orderBySemester<T extends { semester: number | null }>(plan: T[], semester: string): T[] {
  const start = Number(semester)
  if (semester.trim() === '' || !Number.isFinite(start)) return [...plan]
  const group = (n: number | null) => n === null ? 2 : n >= start ? 0 : 1
  return [...plan].sort((a, b) =>
    group(a.semester) - group(b.semester) || (a.semester ?? 0) - (b.semester ?? 0),
  )
}

/**
 * Hesap sonuçlarını satırlara sırayla değil satır anahtarıyla bağlar. Yeni hesap gelene kadar (yarım saniye + istek)
 * satır eklenir, silinir ya da yer değiştirirse eski sonuç başka satırda görünmez; yeni satırın sonucu boş kalır.
 */
export function resultsByKey<R>(matches: { key: number }[], evaluatedKeys: number[], results: R[]): (R | undefined)[] {
  const byKey = new Map(evaluatedKeys.map((k, i) => [k, results[i]]))
  return matches.map((m) => byKey.get(m.key))
}
