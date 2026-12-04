// Ders adından TR/EN önerisi üretir; veri girişini hızlandırır, komisyon dili her zaman değiştirebilir.
import type { Language } from './records'

const ENGLISH_WORDS = new Set(`
  introduction to and of programming computer science physics calculus linear algebra technical english
  organization object oriented algorithms algorithm data structures structure systems system engineering
  analysis design networks network operating software database databases discrete mathematics probability
  statistics digital logic circuits circuit electronics differential equations numerical methods theory
  management project security web mobile artificial intelligence machine learning graphics communication
  communications signals signal principles history chemistry laboratory lab seminar graduation advanced
  fundamentals basics applications development technology technologies architecture information research
  techniques economics ethics business automation control embedded distributed parallel computing
  optimization simulation modelling modeling robotics vision processing language languages turkish
`.trim().split(/\s+/))

// Ortak sözcükler (web, lab) iki listede de sayılır; yanlarındaki sözcükler öneriyi belirler.
const TURKISH_WORDS = new Set(`
  ve ile giriş programlama programlamaya bilgisayar matematik fizik kimya devre devreleri sistem sistemleri
  veri tabanı tabanları yapıları analizi analiz tasarım tasarımı kariyer planlama diferansiyel denklemler
  ayrık olasılık istatistik yöntemler yöntemleri mühendislik mühendisliği dili tarihi ilkeleri laboratuvar
  laboratuvarı proje bitirme algoritma algoritmalar algoritmaları mantık elektronik teknolojileri teknoloji
  teknik teknikleri araştırma nesne nesneye yönelik organizasyonu organizasyon doğrusal cebir yazılım
  işletim ağ ağları sayısal hesaplama kuramı teorisi yönetim yönetimi güvenlik güvenliği mobil yapay zeka
  öğrenme öğrenmesi grafik grafikleri iletişim haberleşme sinyal sinyaller ilkeler tarih seminer ileri temel
  temelleri uygulama uygulamaları geliştirme mimari mimarisi bilgi ekonomi etik işletme otomasyon kontrol
  gömülü dağıtık paralel optimizasyon benzetim modelleme robotik görüntü işleme türk türkçe ingilizce
  web lab
`.trim().split(/\s+/))

/** Adın harf ve kelimelerinden dil önerir; belirsizse null döner, son karar her zaman komisyonundur. */
export function guessLanguage(name: string): Language | null {
  // Türkçeye özgü harf kesin TR işaretidir; önce bakılır ki büyük İ küçük harfe çevrilirken kaybolmasın.
  if (/[çğıöşüÇĞİÖŞÜ]/u.test(name)) return 'TR'

  // İngilizce büyük I, Türkçe ı yapılmaz; sayılar/noktalama ayrılır, Roma rakamları oylamaya katılmaz.
  const words = name.toLowerCase().replace(/[^\p{L}]+/gu, ' ').trim().split(/\s+/)
    // Sadece I-X arası Roma rakamları ("Physics II"); "civil" gibi bu harflerden oluşan kelimeler atılmaz.
    .filter((word) => word !== '' && !/^(i{1,3}|iv|vi{0,3}|ix|x)$/.test(word))
  let english = 0
  let turkish = 0
  for (const word of words) {
    if (ENGLISH_WORDS.has(word)) english++
    if (TURKISH_WORDS.has(word)) turkish++
  }
  // Eşitlikte mevcut dil korunur; yalnızca daha çok sözcükle desteklenen dil önerilir.
  return english > turkish ? 'EN' : turkish > english ? 'TR' : null
}
