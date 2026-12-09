# İntibak Sistemi (Credit Transfer System): Test Planı

> Sürüm 0.2 · 28 Kasım 2026
> Dal: `feature/requirements-update`. İstekler: [change-requests-2026-11-28.md](../change-requests-2026-11-28.md). Çalışma
> sırası: [roadmap.md](../roadmap.md); sıra konusunda yol haritası esastır.

Bu dosya projenin **her tür testini** tek yerde toplar: ne test edilecek, hangi teknikle, hangi araçla, beklenen sonuç
ne ve şu an durumu ne. Test yazıldıkça güncellenen çalışan bir belgedir. "Durum" sütunundaki değerler:

| Durum | Anlamı |
|---|---|
| ✅ Var | Kodda bu davranışı test eden bir test zaten var (sınır değerleri yine kontrol edilecek) |
| ⬜ Yazılacak | Test henüz yok |
| ❗ Bulgu | Kodu okurken bulunan, test yazılınca büyük ihtimalle **fail** edecek bir eksik/hata |
| ❓ Karar | Beklenen sonuç belli değil; açık soru olarak netleşecek |

---

## İçindekiler

0. [Kaynaklar: hangi kitaptan ne alındı](#0-kaynaklar-hangi-kitaptan-ne-alındı)
1. [Mevcut durum (test envanteri)](#1-mevcut-durum-test-envanteri)
2. [Test stratejisi ve risk analizi](#2-test-stratejisi-ve-risk-analizi)
3. [Test seviyeleri ve araçlar](#3-test-seviyeleri-ve-araçlar)
4. [Backend: black-box test tasarımı](#4-backend-black-box-test-tasarımı)
5. [Backend: white-box testler ve coverage](#5-backend-white-box-testler-ve-coverage)
6. [Backend: integration testleri (gerçek PostgreSQL)](#6-backend-integration-testleri-gerçek-postgresql)
7. [API testleri](#7-api-testleri)
8. [Güvenlik ve KVKK testleri](#8-güvenlik-ve-kvkk-testleri)
9. [Frontend testleri](#9-frontend-testleri)
10. [End-to-end (E2E) testler](#10-end-to-end-e2e-testler)
11. [Word çıktısı testleri](#11-word-çıktısı-testleri)
12. [Non-functional testler](#12-non-functional-testler)
13. [Static testing (review) ve bulunan sorunlar](#13-static-testing-review-ve-bulunan-sorunlar)
14. [Acceptance testleri](#14-acceptance-testleri)
15. [Regression ve CI](#15-regression-ve-ci)
16. [Test verisi ve KVKK](#16-test-verisi-ve-kvkk)
17. [Defect raporu şablonu](#17-defect-raporu-şablonu)
18. [Uygulama sırası](#18-uygulama-sırası)

---

## 0. Kaynaklar: hangi kitaptan ne alındı

Bu planın her bölümü aşağıdaki kitapların tekniklerine dayanıyor. Sayfa numarası henüz verilmedi; bölüm ve sayfa
atıfları kitaplardan doğrulanıp eklenecek.

| Kitap | Bu planda nerede kullanıldı |
|---|---|
| **Software Testing: An ISTQB-BCS Certified Tester Foundation Level Guide** (CTFL v4.0) | Test seviyeleri ve türleri, 7 test prensibi, black-box teknikleri (equivalence partitioning, boundary value analysis 2-value/3-value, decision table, state transition), white-box (statement/branch coverage), experience-based (error guessing, exploratory, checklist), static testing (review), risk-based testing, test pyramid, testing quadrants, defect raporu. Bölüm 2, 4, 5, 13, 14, 17 |
| **Vladimir Khorikov, Unit Testing: Principles, Practices, and Patterns** | İyi testin 4 sütunu, output-based / state-based / communication-based test ayrımı, "mock sadece unmanaged out-of-process dependency için", functional core / imperative shell (bizde `MatchCalculator`), integration testte gerçek veritabanı. Bölüm 3, 5, 6 |
| **Maurício Aniche, Effective Software Testing** | Specification-based testing adımları, boundary'ler için on-point / off-point, MC/DC coverage, property-based testing, mutation testing. Bölüm 4, 5 |
| **Lisa Crispin & Janet Gregory, Agile Testing** | Agile testing quadrants (Q1-Q4), acceptance test'lerin müşteriyle (komisyonla) birlikte yazılması. Bölüm 2, 14 |
| **Glenford Myers, The Art of Software Testing** | Error guessing, "testin amacı hata bulmaktır" bakışı, geçersiz girdiler için test case tasarımı. Bölüm 4, 8 |
| Kitap değil ama referans: **OWASP Web Security Testing Guide** ve **Testing Library dokümantasyonu** | Güvenlik testleri (Bölüm 8) ve frontend testlerinin kullanıcı gibi yazılması (Bölüm 9) |

### CTFL'nin 7 test prensibi ve bu projeye karşılığı

| # | Prensip | Bu projede ne demek |
|---|---|---|
| 1 | Test hataların varlığını gösterir, yokluğunu kanıtlamaz | 147 testin geçmesi "not çevirme doğru" demek değil; sadece test edilen girdilerde doğru demek |
| 2 | Exhaustive testing imkânsız | Her not × her PT × her ders kombinasyonu denenemez; equivalence partitioning ve BVA ile seçeceğiz |
| 3 | Early testing (shift-left) | `docs/eslestirme-kurallari.md` kod yazılmadan önce review edilmeli (Bölüm 13) |
| 4 | Defect clustering | Hataların çoğu `RecordService` (825 satır) ve `MatchCalculator`'da toplanır; test eforu oraya |
| 5 | Pesticide paradox (testler eskir) | Yeni kural geldikçe (kredi %60-70, BL/YT/M notları) test case'ler de güncellenmeli |
| 6 | Testing is context dependent | Resmi belge (Word formu) ve kişisel veri (TC) olduğu için doğruluk ve KVKK, performanstan önemli |
| 7 | Absence-of-errors fallacy | Hatasız ama komisyonun işine yaramayan ekran da başarısızlıktır; acceptance testleri komisyonla (Bölüm 14) |

---

## 1. Mevcut durum (test envanteri)

8 Aralık 2026 itibarıyla kodda olan testler:

| Katman | Dosya sayısı | Test sayısı | Tür |
|---|---|---|---|
| Backend | 31 test sınıfı | 423 test | Birim testleri (Mockito), `@WebMvcTest` / MockMvc API testleri ve gerçek PostgreSQL ile Testcontainers testleri |
| Frontend | 44 test dosyası | 394 test | Vitest + Testing Library: yardımcı fonksiyonlar, component ve sayfa testleri |

Bu belgedeki durum sayımı (9 Aralık 2026; tablo satırı sayısı, işaret açıklama tablosu dahil; bir satırda birden çok işaret olabilir): ✅ 384, ⬜ 6, ❓ 17, ⚠️ 7, ❗ 7, 🟡 3, 🔶 5.

(Eski sayım, 28 Kasım: backend 14 sınıf / 91 test, frontend 11 dosya / 56 test.)

Aşağıdaki "Hiç olmayan test türleri" tablosu 28 Kasım durumudur; Testcontainers, E2E (Playwright), CI ve güvenlik
testleri o günden sonra eklendi.

**Hiç olmayan test türleri:**

| Eksik | Neden önemli |
|---|---|
| Gerçek PostgreSQL ile integration test | Flyway migration'ları (V1–V19), CHECK kısıtları, `ddl-auto=validate` ve V19'daki ders kimliği bağlantısı hiç gerçek veritabanında test edilmiyor |
| E2E test | ~~"Giriş → kayıt aç → eşleştir → onayla → Word indir" akışı sadece elle deneniyor~~ Playwright ile (`frontend/e2e/`) |
| CI | Bu repoda `.github/workflows` yok; testler sadece elle çalışınca koşuyor |
| Coverage ölçümü | Hangi satırların/dalların test edilmediği bilinmiyor |
| Güvenlik testi | CSRF ve 401 kısmen `AuthFlowTest`'te var; brute force, dosya yükleme saldırıları yok |
| Performans testi | 200 dersli kayıtta canlı önizlemenin (`/api/records/evaluate`) hızı ölçülmedi |
| Accessibility testi | Yok |

Bir de elle yapılmış uçtan uca deneme var: `raporlar/transkript-testi-sorunlar.pdf` (25 Kasım, 44 derslik gerçek
transkript, karartılmış). Bu, CTFL'deki **exploratory testing**'in güzel bir örneği; bulduğu sorunlar Bölüm 13'te.

---

## 2. Test stratejisi ve risk analizi

### 2.1 Risk-based testing

CTFL'de risk = **olasılık × etki**. Test eforunu riskin yüksek olduğu yere veriyoruz.

| # | Risk | Olasılık | Etki | Seviye | Nerede test edilir |
|---|---|---|---|---|---|
| R1 | Not yanlış çevrilir (öğrenci yanlış harf alır) | Orta | Çok yüksek (resmi karar, hukuki sorumluluk) | 🔴 | 4.3, 4.4, 5 |
| R2 | Sınıf/dönem yanlış önerilir | Orta | Yüksek | 🔴 | 4.2 |
| R3 | Word formu yanlış ya da eksik çıkar | Orta | Çok yüksek (imzalanan belge) | 🔴 | 11 |
| R4 | İki komisyon üyesi aynı kaydı aynı anda değiştirir, biri diğerinin işini siler (lost update) | Düşük-orta | Yüksek | 🟠 | 6.4 |
| R5 | Eşleştirme kuralı (dil, ad aynı, içerik) yanlış öneri verir | Orta | Orta (komisyon düzeltebilir, kural 8) | 🟠 | 4.6, 4.8 |
| R6 | TC ve transkript sızar (KVKK) | Düşük | Çok yüksek | 🔴 | 8 |
| R7 | Yetkisiz giriş | Düşük | Yüksek | 🟠 | 8 |
| R8 | Kaydedilen sonuç sonradan kendiliğinden değişir (V17 kararına aykırı) | Düşük | Yüksek | 🟠 | 6.3 |
| R9 | Yanlış dosya yüklenir / sunucu bozuk dosyada çöker | Orta | Orta | 🟡 | 4.10 |
| R10 | Form yavaşlar, komisyon kullanamaz | Orta | Orta | 🟡 | 12 |

### 2.2 Test pyramid

```text
            ▲  E2E (Playwright)          ~10 senaryo   yavaş, kırılgan, az
           ▲▲▲ Integration (Testcontainers + MockMvc)  ~30-40
        ▲▲▲▲▲▲ Unit (JUnit 5 / Vitest)                 çok, hızlı
```

Mantığı: hesaplama kuralları (`MatchCalculator`) unit testte binlerce kombinasyonla ucuza test edilir. Veritabanı ve
Spring bağlantısı integration testte, kullanıcı akışı E2E'de birkaç senaryoyla test edilir. Aynı kural üç seviyede
tekrar test edilmez.

### 2.3 Agile testing quadrants (Crispin & Gregory)

| | Takımı destekleyen | Ürünü eleştiren |
|---|---|---|
| **Teknoloji yüzlü** | Q1: unit + component testleri (Bölüm 4, 5, 9) | Q4: performans, güvenlik (Bölüm 8, 12) |
| **İş yüzlü** | Q2: kural örnekleriyle functional test, acceptance (Bölüm 4.6, 14) | Q3: exploratory, usability, komisyonla deneme (Bölüm 12.3, 14) |

### 2.4 Giriş ve çıkış kriterleri (entry / exit criteria)

- **Giriş:** `docs/eslestirme-kurallari.md` ve istek listesi review edilmiş (Bölüm 13), test ortamı kurulu (Docker,
  Java 21, Node).
- **Çıkış (dönem sonu demo için):** 🔴 risklerin bütün test case'leri geçiyor, `MatchCalculator` branch coverage ≥ %90,
  açık "Engel" seviyeli defect yok, E2E ana akış geçiyor, CI yeşil.

---

## 3. Test seviyeleri ve araçlar

| Seviye | Araç | Ne için | Projede var mı |
|---|---|---|---|
| Unit (backend) | JUnit 5, AssertJ, Mockito | `MatchCalculator`, `TcNo`, `GradeTableService` doğrulamaları, `WordFormExporter` | ✅ |
| Integration (backend) | `@SpringBootTest` + **Testcontainers** (PostgreSQL 17) | Flyway, JPA, CHECK kısıtları, transaction'lar | ✅ |
| API | MockMvc (`@WebMvcTest` / `@AutoConfigureMockMvc`) | HTTP status, JSON, CSRF, 401 | ✅ `RecordApiTest`: kayıt JSON alan adları, Word indirme ve arşiv, belge yükleme |
| Unit / component (frontend) | Vitest, Testing Library, user-event, jsdom | Yardımcı fonksiyonlar, form davranışı | ✅ |
| E2E | **Playwright** | Tarayıcıda tüm akış | ✅ ana akış (E2E-03, E2E-05'in iptal kısmı) |
| Coverage | **JaCoCo** (backend), `vitest --coverage` (frontend) | Test edilmeyen satır/dal | elle çalışıyor (pit profili) |
| Mutation | **PIT (pitest)** | Testlerin hatayı gerçekten yakalayıp yakalamadığı | elle çalışıyor (pit profili) |
| Static | ESLint, `tsc -b`, (isteğe bağlı) SpotBugs | Kod okumadan bulunan hatalar | ✅ ESLint, tsc |
| Accessibility | axe-core (`@axe-core/playwright`) | Klavye, etiket, kontrast | ⬜ |

### 3.1 Khorikov'a göre "iyi test" ölçüsü

Her yeni testi şu 4 sütuna göre değerlendireceğiz:

1. **Protection against regressions:** Kod bozulunca test fail ediyor mu? (Mutation testing bunu ölçer.)
2. **Resistance to refactoring:** Kodun iç yapısı değişip davranışı aynı kalınca test **geçmeye devam ediyor mu?**
   Private metodu ya da "şu metot 1 kez çağrıldı mı"yı test eden testler bunu bozar.
3. **Fast feedback:** Saniyeler içinde koşuyor mu?
4. **Maintainability:** Okunuyor mu, kurulumu kısa mı?

### 3.2 Khorikov'un sınıflandırması bu projeye nasıl oturuyor

| Kod | Tür | Nasıl test edilir |
|---|---|---|
| `MatchCalculator` | **Functional core**: veritabanına dokunmuyor, girdi alıp sonuç döndürüyor | **Output-based** test: girdi ver, çıktıyı kontrol et. Mock yok. En değerli testler burada |
| `TcNo`, `GradeTableService` doğrulamaları, `PlanExcel`, `ContentDocument` | Saf mantık | Output-based |
| `RecordService`, `RecordWordService` | **Controller** (Khorikov anlamında: koordine eden kod) | Integration test, **gerçek veritabanıyla**. Repository'leri mock'lamak yerine Testcontainers |
| Veritabanı | **Managed dependency** (sadece bizim uygulama kullanıyor) | Mock'lanmaz, gerçeği kullanılır |
| İleride Ollama / yerel LLM | **Unmanaged dependency** (dışarıdaki süreç) | Sadece bu mock'lanır |

Bugünkü `RecordServiceTest` Mockito ile repository'leri mock'luyor. Bu testler hızlı ama V19 gibi "önce flush, sonra
bağla" sırası hatalarını yakalayamaz, çünkü mock veritabanı gibi davranmaz. Bölüm 6'daki integration testler bu
boşluğu kapatır.

---

## 4. Backend: black-box test tasarımı

Bu bölüm CTFL Bölüm 4.2'nin teknikleriyle yazıldı. Her tabloda: **ID · girdi · beklenen · teknik · durum**.

Kısaltmalar: EP = equivalence partitioning, BVA = boundary value analysis, DT = decision table, ST = state
transition, EG = error guessing.

### 4.1 TC Kimlik No (`TcNo.isValid`, `RecordService.validate`)

Kural: 11 hane, ilk hane 0 değil, 10. ve 11. hane resmi algoritmayla tutmalı. Aradaki boşluklar silinir.

| ID | Girdi | Beklenen | Teknik | Durum |
|---|---|---|---|---|
| TC-01 | `10000000146` | Geçerli | EP (geçerli sınıf) | ✅ |
| TC-02 | `11111111110` | Geçerli (algoritma tutuyor) | EP | ✅ ekranda anında (`studentInfo.test.ts`, `7348395`); sunucu da reddediyor |
| TC-03 | `99999999999` | Geçersiz (istek listesindeki örnek) | EG | ✅ ekranda anında (`studentInfo.test.ts`, `7348395`); sunucu da reddediyor |
| TC-04 | `12345678901` | Geçersiz (kontrol hanesi tutmuyor) | EP | ✅ ekranda anında (`studentInfo.test.ts`, `7348395`); sunucu da reddediyor |
| TC-05 | `10000000147` | Geçersiz (sadece 11. hane yanlış) | EP | ✅ ekranda anında (`studentInfo.test.ts`, `7348395`); sunucu da reddediyor |
| TC-06 | `10000000156` | Geçersiz (sadece 10. hane yanlış) | EP | ✅ ekranda anında (`studentInfo.test.ts`, `7348395`); sunucu da reddediyor |
| TC-07 | `01234567890` | Geçersiz (ilk hane 0) | EP | ✅ ekranda anında (`studentInfo.test.ts`, `7348395`); sunucu da reddediyor |
| TC-08 | 10 hane `1000000014` | Geçersiz | BVA (uzunluk 10) | ✅ ekranda anında (`studentInfo.test.ts`, `7348395`); sunucu da reddediyor |
| TC-09 | 12 hane `100000001460` | Geçersiz | BVA (uzunluk 12) | ✅ 8 Aralık: ekranda 12. hane kutuya girmez (`RecordFormPage.test.tsx`); sunucu da reddediyor |
| TC-10 | `100 000 001 46` | Geçerli (boşluklar silinir) | EG | ✅ ekranda anında (`studentInfo.test.ts`, `7348395`); sunucu da reddediyor |
| TC-11 | `1000000014a` | Geçersiz | EP (harf) | ✅ ekranda anında (`studentInfo.test.ts`, `7348395`); sunucu da reddediyor |
| TC-12 | `null`, `""` | Geçersiz, mesaj "TC Kimlik No geçersiz" | EP | ✅ ekranda anında (`studentInfo.test.ts`, `7348395`); sunucu da reddediyor |
| TC-13 | `١٠٠٠٠٠٠٠١٤٦` (Arapça rakam) | Geçersiz (regex `[0-9]` sadece ASCII) | EG | ✅ ekranda anında (`studentInfo.test.ts`, `7348395`); sunucu da reddediyor |
| TC-14 | `mask("10000000146")` | `100•••••146` | EP | ✅ `TcNoTest.maskKeepsFirstThreeAndLastThreeDigits`, `maskEdgeCasesForNullAndShortInputs`; listede maske: `RecordApiTest` |

> TC-02, TC-03 ve TC-04'ün sonuçları algoritmayla hesaplandı; test yazılırken yeniden kontrol edilecek.

### 4.2 Yerleşim (sınıf/dönem) önerisi (`MatchCalculator.place`)

Kural 7: sayılan kredi < 30 → 1. sınıf 1. dönem; 30–60 (ikisi dahil) → 2. sınıf 3. dönem; > 60 → 3. sınıf 5. dönem;
DGS her zaman 5. dönem. **Açık soru S15:** Senato Esasları 6/b sınıfı zorunlu derslerin AKTS toplamıyla ve plandaki
zorunlu AKTS'nin yarısından bir fazla sınırıyla belirliyor; cevaba göre PL-01…08'in sınırları değişebilir. 1.5'ten (V21) beri her kayıt türünün kuralı Ayarlar > Kayıt Türleri'nden gelir: krediye göre
ya da sabit sınıf/dönem (bkz. 4.12). Kredi virgülden sonra en fazla 1 hane olabildiği için en küçük adım **0.1**.

**3-value BVA** (CTFL v4.0): her sınırın kendisi, bir altı, bir üstü.

| ID | Sayılan kredi | Geçiş türü | Beklenen sınıf / dönem | Durum |
|---|---|---|---|---|
| PL-01 | 0 | YATAY | 1 / 1 | ✅ (`placementThresholds`, değerleri kontrol et) |
| PL-02 | 29.9 | YATAY | 1 / 1 | ✅ `00d9204` (`MatchRulesTest`) |
| PL-03 | 30 | YATAY | 2 / 3 | ✅ `00d9204` (`MatchRulesTest`) |
| PL-04 | 30.1 | YATAY | 2 / 3 | ✅ `00d9204` (`MatchRulesTest`) |
| PL-05 | 59.9 | YATAY | 2 / 3 | ✅ `00d9204` (`MatchRulesTest`) |
| PL-06 | 60 | YATAY | 2 / 3 | ✅ `00d9204` (`MatchRulesTest`) |
| PL-07 | 60.1 | YATAY | 3 / 5 | ✅ `00d9204` (`MatchRulesTest`) |
| PL-08 | 240 | YATAY | 3 / 5 (4. sınıf önerilmez) | ✅ Cevap: 4. sınıf hiç yok. Yatay Geçiş Yönergesi'ne göre lisansın son iki yarıyılına yatay geçiş yapılamaz (Madde 6/1, kurumlar arası için de aynı). Hesap 60'tan fazla krediyle 3 / 5 önerir (`placementThresholds`) |
| PL-09 | 0 | DGS | 3 / 5 | ✅ (`placementThresholds`; DGS'nin sınıfı artık Ayarlar > Kayıt Türleri'nden gelir) |
| PL-10 | 100 | DGS | 3 / 5 | ✅ (sabit sınıflı tür kredi ne olursa olsun kendi sınıfı: `fixedTypeFromSettingsPlacesAtItsOwnClass`) |
| PL-11 | 45 | AF, YOS, OSYS | 2 / 3 | ✅ (krediye göre türler Yatay gibi yerleşir; Ayarlar'dan eklenen tür için KT-04) |

**Komisyonun elle kararı** (`RecordService.checkPlacement`): boş ya da formdaki üç seçenekten biri (1. sınıf
1. dönem, 2. sınıf 3. dönem, 3. sınıf 5. dönem). 4. sınıf yok (PL-08). Kayıt türünün sabit sınıfı da aynı kuralla
kontrol edilir (KT-13). Hata mesajı: "Sınıf/dönem kararı 1. sınıf 1. dönem, 2. sınıf 3. dönem ya da 3. sınıf 5. dönem
olmalı."

| ID | Sınıf / dönem | Beklenen | Teknik | Durum |
|---|---|---|---|---|
| PL-12 | boş / boş | Kabul (sistem önerisi kullanılır) | EP | ✅ `commissionCanOverrideSuggestedPlacement` |
| PL-13 | 1/1, 2/3, 3/5 | Kabul | EP | ✅ `282b4d1` birim testi; test sitesinde 2/3 ile kayıt (201) |
| PL-14 | 4/7, 4/8, 0/1, 5/9 | 400 | BVA (dışı) | ✅ `282b4d1` birim testi; test sitesinde 4/7, 4/8 → 400 |
| PL-15 | 1/2, 2/4, 3/6, 2/5 | 400 (çift dönem ya da sınıfa ait olmayan dönem) | EP | ✅ `282b4d1` birim testi; test sitesinde 1/2, 2/4 → 400 |
| PL-16 | 2 / boş, boş / 3 | 400 (ikisi birlikte girilmeli) | EP | ✅ `282b4d1` birim testi |

**Sayılan krediye ne girer** (`evaluate`): sadece "sayıldı" işaretli ve eksik bilgisi olmayan satırlar. Kural uyarılı
ama "sayıldı" işaretli satır **girer** (kural 8).

| ID | Durum | Beklenen | Durum |
|---|---|---|---|
| PL-17 | Satır sayıldı + eksik bilgi yok | Kredi toplama girer | ✅ `00d9204` (`MatchRulesTest`) |
| PL-18 | Satır sayılmadı | Girmez | ✅ `00d9204` (`MatchRulesTest`) |
| PL-19 | Satır sayıldı + not girilmemiş | Girmez (önizlemede), kaydetme 400 | ✅ (`rulesOnlySuggestButMissingDataBlocks`) |
| PL-20 | Satır sayıldı + FF notu (kural uyarısı) | Girer | ✅ `00d9204` (`MatchRulesTest`) |
| PL-21 | Çoğa-bir satır: 2 Yalova dersi 3 + 4 kredi | 7 kredi eklenir (Yalova kredisi sayılır, karşı ders değil) | ✅ `00d9204` (`MatchRulesTest`) |

### 4.3 Not çevirme: PT1 (100'lük) (`MatchCalculator.convert`)

PT1 aralıkları (V3): 90–100 AA · 85–89 BA · 80–84 BB · 75–79 CB · 65–74 CC · 58–64 DC · 50–57 DD · 40–49 FD · 0–39 FF ·
"DEVAMSIZ" DZ. Aralıklar tam sayı; 89 ile 90 arası gibi boşluklara düşen puan **öğrenci lehine üst aralığa** gider.

Aniche'nin **on-point / off-point** yöntemi: her sınırın tam üstündeki değer (on-point) ve hemen yanındaki değer
(off-point).

| ID | Girdi | Beklenen | Teknik | Durum |
|---|---|---|---|---|
| PT1-01 | `100` | AA | BVA (üst sınır) | ✅ `00d9204` (`MatchRulesTest`) |
| PT1-02 | `90` | AA | BVA | ✅ `00d9204` (`MatchRulesTest`) |
| PT1-03 | `89` | BA | BVA | ✅ `00d9204` (`MatchRulesTest`) |
| PT1-04 | `89.5` | AA (boşluk → üst) | BVA | ✅ (`scoreInGapGetsTheHigherGradeForTheStudent`) |
| PT1-05 | `89.01` | AA | BVA + EG | ❓ 89.01 bile AA oluyor. Komisyon "yuvarlama" mı istiyor (89.4 → 89 → BA), "her zaman yukarı" mı? |
| PT1-06 | `85`, `84`, `80`, `79`, `75`, `74`, `65`, `64`, `58`, `57`, `50`, `49`, `40`, `39` | Her biri kendi aralığının harfi | BVA (bütün iç sınırlar) | ✅ `00d9204` parameterized (`MatchRulesTest`) |
| PT1-07 | `0` | FF | BVA (alt sınır) | ✅ `00d9204` (`MatchRulesTest`) |
| PT1-08 | `-1`, `-0.1` | Çevrilmez → "notu seçilen tabloda yok" | BVA (dışı) | ✅ `00d9204` (`MatchRulesTest`) |
| PT1-09 | `100.1`, `101` | Çevrilmez | BVA (dışı) | ✅ `00d9204` (`MatchRulesTest`) |
| PT1-10 | `72,5` (virgül) | CC | EG (Türkçe yazım) | ✅ `00d9204` (`MatchRulesTest`) |
| PT1-11 | `  85  ` | BA (kırpılır) | EG | ✅ `00d9204` (`MatchRulesTest`) |
| PT1-12 | `devamsız`, `DEVAMSIZ` | DZ (büyük/küçük harf farkı yok) | EP | ✅ `00d9204` (`MatchRulesTest`) |
| PT1-13 | `BA` (PT1 seçiliyken) | Çevrilmez → "başka PT tablosu seçin" | EP | ✅ `00d9204` (`MatchRulesTest`) |
| PT1-14 | `1e2` | ❓ `BigDecimal("1e2")` = 100 → AA olur. Bilimsel yazım kabul edilmeli mi? | EG | ⬜ |
| PT1-15 | `85.` / `.5` | ❓ Java `BigDecimal` ikisini de kabul eder | EG | ⬜ |

### 4.4 Not çevirme: PT2, PT3 ve iki adımlı çeviri

| ID | Tablo | Girdi | Beklenen | Teknik | Durum |
|---|---|---|---|---|---|
| PT2-01 | PT2 | `A-` | AA | EP | ✅ |
| PT2-02 | PT2 | `a-` | AA (harf büyütülür) | EG | ✅ `00d9204` (`MatchRulesTest`) |
| PT2-03 | PT2 | `3.5` (sayı) | 3.30 ile 3.70 arası → üstteki A- → AA | BVA | ✅ `00d9204` (`MatchRulesTest`) |
| PT2-04 | PT2 | `3.30` / `3.29` | BA / B+ ile B arası → üst B+ → BA | BVA | ✅ `00d9204` (`MatchRulesTest`) |
| PT2-05 | PT2 | `F0` | DZ | EP | ✅ `00d9204` (`MatchRulesTest`); ❓ tablodaki F0 → DZ satırı komisyona sorulacak (V7 notu) |
| PT2-06 | PT2 | `4.01` | Çevrilmez | BVA | ✅ `00d9204` (`MatchRulesTest`) |
| PT3-01 | PT3 | `A1` … `F3` her biri | V3'teki karşılık | EP | ✅ `00d9204` parameterized (`MatchRulesTest`) |
| SC-01 | Öğrenci tablosu BB 73–80 + PT1 | `BB` | 80 → BB | EP | ✅ (`studentScaleTurnsLetterIntoTopScoreThenPt`) |
| SC-02 | Öğrenci tablosu BB 73–80 + PT2 | `BB` | 80 puan PT2'de yok → "PT1 seçin" uyarısı | EP | ✅ (`studentScaleNeedsAScoreTable`) |
| SC-03 | Öğrenci tablosu var, not tabloda yok (`XX`) | `XX` | Not doğrudan PT tablosunda aranır | EP | ✅ `00d9204` (`MatchRulesTest`) |
| SC-04 | Öğrenci tablosu var, not sayı (`85`) | `85` | Öğrenci tablosu atlanır, PT1 → BA | EP | ✅ `00d9204` (`MatchRulesTest`) |
| SC-05 | Öğrenci tablosu `bb 73-80`, not `BB` | | Eşleşir (harf büyütülür) | EG | ✅ `00d9204` (`MatchRulesTest`) |
| SC-06 | Öğrenci tablosu BB üst puanı 89.5 | `BB` | 89.5 → AA (boşluk kuralı ikinci adımda da işliyor) | EG | ✅ `00d9204` (`MatchRulesTest`) |

**Öğrenci not tablosunun doğrulaması** (`RecordService.gradeScale`):

| ID | Girdi | Beklenen | Teknik | Durum |
|---|---|---|---|---|
| SC-07 | 40 satır | Kabul | BVA | ✅ `RecordServiceTest.gradeScaleRowCountLimit` |
| SC-08 | 41 satır | 400 "en fazla 40 satır" | BVA | ✅ `RecordServiceTest.gradeScaleRowCountLimit` |
| SC-09 | Harf boş ya da üst puan boş | 400 | EP | ✅ `RecordServiceTest.gradeScaleRowBoundaries` |
| SC-10 | Alt 81, üst 80 | 400 | BVA | ✅ `RecordServiceTest.gradeScaleRowBoundaries` |
| SC-11 | Alt 80, üst 80 | Kabul (alt = üst) | BVA | ✅ `RecordServiceTest.gradeScaleRowBoundaries` |
| SC-12 | Aynı harf iki kez (`BB`, `bb`) | 400 | EG | ✅ `RecordServiceTest.savesStudentGradeScaleAndUsesItInTheEvaluation` (BA / ba: büyük-küçük harf farkı da yakalanıyor) |
| SC-13 | Puan -0.1 / 999.9 / 1000 | 400 / kabul / 400 | BVA | ✅ `RecordServiceTest.gradeScaleRowBoundaries` |
| SC-14 | Harf 10 / 11 karakter | Kabul / 400 | BVA | ✅ `RecordServiceTest.gradeScaleRowBoundaries` |
| SC-15 | İki aralık çakışıyor (BB 73-80, CB 78-85) | Sarı uyarı, kayıt engellenmez; uçların değmesi (73-80 / 80-89) de uyarılır (8 Aralık kararı) | EG | ✅ |

### 4.5 Sayı ve metin alanları: sınır değerler

İstek listesi, bölüm 6: negatif sayılar, aşırı uzun metinler, çakışan tarihler gibi durumlar test tekniklerine uygun
olarak test edilecek ve belgelenecek. Bu tablo o belgenin kendisi.

**Sayılar** (kredi, AKTS, T/U saat; `checkNumber`, `CurriculumService`): 0 ile 999.9 arası, en fazla 1 ondalık.

| ID | Değer | Beklenen | Durum |
|---|---|---|---|
| NUM-01 | `-0.1` | 400 | ✅ |
| NUM-02 | `0` | Kabul | ✅ |
| NUM-03 | `0.1` | Kabul | ✅ |
| NUM-04 | `999.9` | Kabul | ✅ |
| NUM-05 | `1000` | 400 | ✅ |
| NUM-06 | `1.25` | 400 (2 ondalık) | ✅ |
| NUM-07 | `1.50` | Kabul (`stripTrailingZeros` → 1.5) | ✅ |
| NUM-08 | `null` | T/U'da kabul (değer yok); kredi ve AKTS'de 400 "kredi ve AKTS girilmeli" | ✅ |
| NUM-09 | JSON'da `"abc"` | 400, anlaşılır Türkçe mesaj | ✅ `733ec30` 400, '"Yıl" geçersiz: tam sayı olmalı.' (alan adı Türkçe) · `ApiErrorsTest`; test sitesinde |

**Metin uzunlukları** (her biri için `max` ve `max+1` denenir; ayrıca boş ve sadece boşluk):

| ID | Alan | Max | max → | max+1 → | Durum |
|---|---|---|---|---|---|
| LEN-01 | Ad-soyad | 200 | Kabul | 400 | ✅ `RecordServiceTest.studentTextLengthLimits` (200 kabul, 201 → 400) |
| LEN-02 | Geldiği üniversite | 200 | Kabul | 400 | ✅ `RecordServiceTest.studentTextLengthLimits` (200 kabul, 201 → 400) |
| LEN-03 | Fakülte / bölüm | 300 | Kabul | 400 | ✅ `RecordServiceTest.studentTextLengthLimits` (300 kabul, 301 → 400) |
| LEN-04 | Ders adı (kayıt) | 200 | Kabul | 400 | ✅ `RecordServiceTest.sourceCourseTextLengthLimits`, `matchCourseNameLengthLimit` |
| LEN-05 | Ders kodu | 20 | Kabul | 400 | ✅ `RecordServiceTest.sourceCourseTextLengthLimits` |
| LEN-06 | Karşı ders notu | 10 | Kabul | 400 | ✅ `RecordServiceTest.sourceCourseTextLengthLimits` |
| LEN-07 | Bir konu | 500 | Kabul | 400 | ✅ `RecordServiceTest.topicCountAndLengthLimits` |
| LEN-08 | Konu sayısı (bir ders) | 100 | Kabul | 400 | ✅ `RecordServiceTest.topicCountAndLengthLimits` |
| LEN-09 | Öğrencinin ders listesi | 200 ders | Kabul | 400 | ✅ `RecordServiceTest.sourceCourseCountLimit` |
| LEN-10 | Görünen ad (kullanıcı) | 200 | Kabul | 400 | ✅ `UserServiceTest.paddedNameAtMaxLengthAfterNormalizationIsAccepted` (200 kabul), `nameExceedingMaxLengthAfterNormalizationIsRejected` (201 → 400) |
| LEN-11 | Not tablosu adı | 200 | Kabul | 400 | ✅ |
| LEN-12 | Not tablosu harf | 10 | Kabul | 400 | ✅ |
| LEN-13 | Plan dersi adı / kod / grup | 200 / 20 / 100 | Kabul | 400 | ✅ |
| LEN-14 | Plan dersi içeriği | 20 000 | Kabul | 400 (DB CHECK de var) | ✅ |
| LEN-15 | Excel satır sayısı | 1000 | Kabul | 400 | ✅ birim testi (`atMostThousandCourseRowsAreRead`) |
| LEN-16 | Parola (sıfırlanmış hesap) | min 8 | 7 → 400 | 8 → kabul | ✅ `LoginServiceTest.newPasswordBoundaryIsEightCharacters` (7 → 400, 8 kabul) |
| LEN-17 | Ad-soyad `"   "` (sadece boşluk) | | 400 "Ad-soyad girilmeli" | | ✅ `RecordServiceTest.invalidInputIsRejected` |
| LEN-18 | Ad-soyad `"  Ayşe  Yılmaz "` | | Baş/son boşluk kırpılır | | ✅ `RecordServiceTest.studentTextIsTrimmedBeforeTheLengthCheck` (içteki çift boşluk kalır; sınır kırpılmış hale bakar) |

> Not: Java'da `String.length()` UTF-16 birimini sayar. Emoji gibi bazı karakterler 2 sayılır. 199 harf + 1 emoji
> = 201 → 400 döner. Hata değil ama bilinmesi iyi (EG).

**Yıllar** (aktif yıl, plan başlangıç yılı, kaydın eğitim yılı): 2000–2100.

| ID | Değer | Beklenen | Durum |
|---|---|---|---|
| YR-01 | 1999 | 400 | ✅ aktif yıl (AY-02) · plan yılı `CurriculumServiceTest.planYearMustBeBetween2000And2100`, kayıt yılı `RecordServiceTest.recordYearBoundsAre2000And2100` (A6) |
| YR-02 | 2000 | Kabul | ✅ aktif yıl (AY-02) · plan yılı `CurriculumServiceTest.planYearMustBeBetween2000And2100`, kayıt yılı `RecordServiceTest.recordYearBoundsAre2000And2100` (A6) |
| YR-03 | 2100 | Kabul | ✅ aktif yıl (AY-02) · plan yılı `CurriculumServiceTest.planYearMustBeBetween2000And2100`, kayıt yılı `RecordServiceTest.recordYearBoundsAre2000And2100` (A6) |
| YR-04 | 2101 | 400 | ✅ aktif yıl (AY-02) · plan yılı `CurriculumServiceTest.planYearMustBeBetween2000And2100`, kayıt yılı `RecordServiceTest.recordYearBoundsAre2000And2100` (A6) |
| YR-05 | `null` (aktif yıl) | 400 "Yıl girilmelidir" | ✅ (AY-01) |

**Aktif yıl ekranı** (Ayarlar > Aktif Eğitim Yılı, yol haritası 1.1). Test sitesinde (5176 → 8081) ve test
veritabanında denendi. "İlk" sütunu ilk denemenin sonucu, "Son" sütunu düzeltmelerden sonraki durumdur.

| ID | Girdi / işlem | Beklenen | İlk | Son | Otomatik test |
|---|---|---|---|---|---|
| AY-01 | API: `null`, alan yok | 400 "Yıl girilmelidir." | ✅ | ✅ | `ActiveYearControllerTest.missingYearIsRejected` |
| AY-02 | API: 1999 / 2000 / 2100 / 2101 | 400 / kabul / kabul / 400 "Yıl 2000 ile 2100 arasında olmalı." | ✅ | ✅ | `ActiveYearServiceTest.unrealisticYearIsRejected` (26, 3000); sınırlar elle |
| AY-03 | API: -5, 0 | 400 | ✅ | ✅ | elle |
| AY-04 | API: `2026.5`, `2026.0` | 400 | ❌ 2026 kaydedildi | ✅ `f09da30` | `ActiveYearControllerTest.nonIntegerYearIsRejected` |
| AY-05 | API: `"2026"` (metin) | 400 | ❌ 2026 kaydedildi | ✅ `f09da30` | aynı test |
| AY-06 | API: `2e3` | 400 | ❌ 2000 kaydedildi | ✅ `f09da30` | aynı test |
| AY-07 | API: `"abc"`, 99999999999, bozuk JSON, boş gövde | 400 ve Türkçe mesaj | ❌ 400, İngilizce genel hata | ✅ `733ec30` "abc" → tam sayı olmalı, 99999999999 → sayı çok büyük, bozuk JSON → "İstek okunamadı", boş gövde → "İstek boş geldi"; test sitesinde | `ApiErrorsTest` |
| AY-08 | API: CSRF token'sız, girişsiz | Reddedilir | ✅ 403 | ✅ 403 | elle |
| AY-09 | Ekran: kutuyu boşaltmak | Anında kırmızı, "Yıl girilmeli"; önizleme yok, düğme pasif | ❌ uyarı yok | ✅ `8686fa4` | `activeYear.test.ts` |
| AY-10 | Ekran: 1999, -5, 20266 | Anında kırmızı, "2000 ile 2100 arasında olmalı" | ❌ önizleme "-5--4", "20266-20267" | ✅ `8686fa4` | `activeYear.test.ts` |
| AY-11 | Ekran: hatalı yılda Güncelle / Enter | Kaydedilmez, istek gitmez | ⚠️ sunucu reddediyordu, kutu kırmızı değildi | ✅ düğme pasif, istek gitmiyor | `ActiveYearPage.test.tsx` |
| AY-12 | Ekran: "abc" | Kaydedilemez | ✅ kutu harf almıyordu | ✅ harf yazılır ama anında "Tam sayı olmalı", kaydedilemez | `activeYear.test.ts` |
| AY-13 | Ekran: `2027.9` + Güncelle | Kabul edilmez | ❌ 2027 kaydedildi | ✅ `8686fa4` "Tam sayı olmalı" | `activeYear.test.ts` |
| AY-14 | Ekran: `2e3` | Kabul edilmez | ❌ önizleme "2-3" | ✅ `8686fa4` "Tam sayı olmalı" | `activeYear.test.ts` |
| AY-15 | Ekran: Enter | Kaydeder; düğmenin adı "Güncelle" | ❌ hiçbir şey olmuyordu | ✅ `8147c19` | `ActiveYearPage.test.tsx` |
| AY-16 | Ekran: kaydettikten sonra üst çubuk | Yenilemeden güncellenir | ✅ | ✅ | elle |
| AY-17 | Ekran: kaydetmeden başka sayfaya geçmek | Uyarı | ⚠️ uyarısız | ✅ `f2ef1ce` "Değişiklikler kaybolacak, emin misiniz?" (0.5'teki ortak uyarı; A2 kapandı) | `unsaved.test.tsx` |
| AY-18 | Ekran: sınıf → plan tablosu | 3 sütun (Sınıf / Başlama yılı / Kullanılacak plan), sistemde olan plan; plan yoksa "Plan yok" | ❌ 2 sütun, olmayan planı gösteriyordu | ✅ `1ad7fd7` | `ActiveYearServiceTest.classUsesItsOwnPlanOrTheNearestOlderOneOrNone` |
| AY-19 | Ekran: yıl yüklenirken | Önizleme yok, düğme pasif | ❌ önizleme "0-1", düğme aktif (tekrar testte bulundu) | ✅ `235769d` | `ActiveYearPage.test.tsx` |

> Not: Kutu artık `type="number"` değil, düz metin. Tarayıcının sayı kutusu 2026.5 ve 2e3'ü sessizce sayıya
> çeviriyordu. Uzunluk sınırı da konmadı: 4 hane sınırı 2026.5'i sessizce 2026'ya keserdi, uyarı görünmezdi.

**Kullanıcılar ekranı** (Ayarlar > Kullanıcılar ve sağ üstteki ad, yol haritası 1.2). Test sitesinde ve test
veritabanında denendi; denemeden sonra adlar ve şifre durumları eski haline getirildi. "Son" sütunu düzeltmeler
yapıldıktan sonraki durumdur.

| ID | Girdi / işlem | Beklenen | İlk | Son |
|---|---|---|---|---|
| KU-01 | API: boş, sadece boşluk, alan yok, `null` | 400 "Görünen ad boş olamaz." | ✅ | ✅ `UserServiceTest.blankNameIsRejected` |
| KU-02 | API: `"  Dr. Deneme  Bir  "` | Baş ve son boşluk kırpılır | ✅ kırpılıyor; içteki çift boşluk kalıyor | ✅ kırpılıyor; içteki çift boşluk kalıyor (istek dışı, A7) |
| KU-03 | API: 1 karakter, Türkçe harf (ĞÜŞİÖÇ ğüşıöç), emoji | Kabul, aynen saklanır | ✅ | ✅ |
| KU-04 | API: 200 / 201 / 10 000 karakter | Kabul / 400 / 400 | ✅ | ✅ |
| KU-05 | API: 198 harf + baş ve sonda 2'şer boşluk | Kırpılınca 198, kabul | ⚠️ 400: sınır kırpmadan önce sayılıyor | ✅ 8 Aralık: sunucu önce kırpar, sonra sayar · `UserServiceTest.paddedNameAtMaxLengthAfterNormalizationIsAccepted` |
| KU-06 | API: `<b>…</b><script>…</script>`, `' OR 1=1 --` | Düz metin olarak saklanır | ✅ | ✅ |
| KU-07 | API: rol `ADMIN`, rol `uye_2` (API-16) | 400 ve Türkçe mesaj | ❌ 400, mesaj yok (A1 → 0.5) | ✅ `733ec30` 400 "Adresteki "role" değeri geçersiz." (ADMIN ve uye_2), test sitesinde; ad değişmedi |
| KU-08 | API: `{"displayName": 123}` | 400 | ⚠️ "123" olarak kaydediliyor | ⚠️ istek dışı (A7) |
| KU-09 | API: bozuk JSON | 400 ve Türkçe mesaj | ❌ 400, mesaj yok (A1 → 0.5) | ✅ `733ec30` yarım JSON 400 ""Görünen ad" geçersiz.", boş gövde 400 "İstek boş geldi", test sitesinde; ad değişmedi |
| KU-10 | API: CSRF token'sız, girişsiz | Reddedilir | ✅ 403 (A5) | ✅ 403 (A5) |
| KU-11 | API: iki role aynı ad ("Üye 1") | Karar: S6 | Kabul ediliyor | ✅ `e2bef15` 400 "Bu görünen ad başka bir rolde kullanılıyor (Üye 1)."; harf ve boşluk farkı sayılmaz · `UserServiceTest` |
| KU-12 | API: şifresi olmayan hesabı sıfırlama | 204, durum değişmez | ✅ | ✅ |
| KU-13 | API: sıfırlamada rol `ADMIN` / CSRF'siz | 400 / 403 | ✅ | ✅ |
| KU-14 | API: kendi şifresini sıfırlama (API-17) | Karar: S7 | Yapılabiliyor; açık oturum kapanmıyor; çıkıp girilince yazılan parola yeni şifre oluyor | ✅ karar S7: böyle kalır |
| KU-15 | Ekran: ad kutusunu boşaltmak, sadece boşluk yazmak | Anında kırmızı, altında "Görünen ad girilmeli" | ❌ uyarı yok | ✅ `3a9e957` · `displayName.test.ts`, `UsersPage.test.tsx` |
| KU-16 | Ekran: adı değiştirip Enter | Kaydeder | ❌ hiçbir şey olmuyor | ✅ `3a9e957` · `UsersPage.test.tsx` |
| KU-17 | Ekran: düğmenin adı | "Güncelle" | ❌ "Görünen adları kaydet" | ✅ `3a9e957` |
| KU-18 | Ekran: Üye 1 geçerli, Üye 2 boşken kaydet | Hiçbiri kaydedilmez ya da hangisinin kaydedildiği açıkça söylenir; sağ üst doğru | ❌ Üye 1 sunucuda kaydedildi, sağ üst eski adı gösteriyor, mesaj sadece "Görünen ad boş olamaz." | ✅ `3a9e957` bir satır hatalıyken hiçbiri gönderilmiyor (PUT=0); sunucu reddederse hangi satır ve kaydedilenler yazılıyor; her kayıttan sonra tablo ve sağ üst tazeleniyor · `UsersPage.test.tsx` |
| KU-19 | Ekran: kendi adını değiştirip kaydet | Sağ üst anında yeni ad | ✅ | ✅ |
| KU-20 | Başka oturumdan kendi adı değişince | Sağ üst ve tablo yenilemeden güncellenir | ❌ 35 sn sonra da, sekmeye dönünce de eski; sadece sayfa yenilenince | ✅ `582968a` 29 sn sonra geldi; sekmeye dönünce hemen · `AuthProvider.test.tsx` |
| KU-21 | Ekran: 205 karakter yazmak | Kutu kırmızı, "en fazla 200 karakter" | ⚠️ 200'de sessizce duruyor | ✅ `3a9e957` kutu kırmızı, "En fazla 200 karakter olabilir" |
| KU-22 | Ekran: HTML içeren ad kaydedilince | Düz metin görünür, script çalışmaz | ✅ | ✅ |
| KU-23 | Ekran: değişiklik yokken kaydet | "Değişiklik yok." | ✅ | ✅ |
| KU-24 | Ekran: şifre sıfırlamada İptal / Tamam | İstek gitmez / rozet "İlk girişte belirlenecek" | ✅ | ✅ |
| KU-25 | Ekran: 200 karakterlik ad, sağ üst | Tek satır, gerekirse "…" ile kısalır | ⚠️ üst çubuk 4 satıra çıkıyor, "Aktif yıl" kırılıyor | ✅ `d063813` tek satır, "…" ile kısalıyor, üzerine gelince tamamı; aktif yıl hiç kısalmıyor (375, 698, 1280 px) |
| KU-26 | Ekran: telefon genişliği (375 px) | Ad ve aktif yıl görünür | ❌ ikisi de gizli; sol menü açık kalıp sayfayı daraltıyor (A4) | ✅ `d063813` ad ve aktif yıl alt alta görünüyor; sol menünün açık kalması 4.1 (A4) |
| KU-27 | Ekran: dar pencere (~700 px) | "Şifreyi sıfırla" görünür | ⚠️ tablo yatay kayıyor, düğme sağda gizli kalıyor | ✅ A8 yol haritası 4.1'de kapandı (`dad528b`, FE-C-27: Kullanıcılar tablosu 700 px'te yana kaymaz) · `Layout.test` |

**Ders planları ekranı** (Ayarlar > Ders planları, yol haritası 1.4). Test sitesinde ve test veritabanında denendi
(NUM-01…08 ve LEN-13…14 de); denemeden sonra planlar eski haline getirildi.

| ID | Girdi / işlem | Beklenen | İlk | Son |
|---|---|---|---|---|
| DP-01 | Üstteki düğmeler | "Excel'den İçeri Aktar" var, "Excel'e aktar" yok | "Excel yükle" ve "Excel'e aktar" | ✅ `10b8db5` |
| DP-02 | 1. sınıfta 158 derslik planı aşağı kaydırma | Kod, Ders adı, Kredi, AKTS başlıkları üstte kalır | Başlık kayboluyor | ✅ `99586a7` tablo kendi kutusunda kayıyor, başlık sabit |
| DP-03 | Kod kutusuna `isg 101` | `İSG 101` (Türkçe büyük harf) | Küçük kalıyor | ✅ `a3e9dfc` |
| DP-04 | API ile kod `isg101` | `İSG101` kaydedilir (Excel'den gelen küçük kod da) | Küçük kaydediliyor | ✅ `a3e9dfc` |
| DP-05 | 1. sınıf sekmesinde yarıyıl listesi | Sadece 1 ve 2 | 1–8 ve Havuz | ✅ `678499a` |
| DP-06 | Seçmeli havuzları sekmesinde yarıyıl listesi | Sadece Havuz | 1–8 ve Havuz | ✅ `678499a`; `d5e54cc` sonra seçmeli sekmelerinde yarıyıl yerine "Tür" kutusu (Teknik / Sosyal) geldi |
| DP-07 | İçerik sütunu | Ayrı İçerik sütunu yok: konular soldaki okla dersin altında açılır, içerik yoksa "İçerik girilmemiş."; düzenleme penceresi yok | "Ekle" / "N konu" düzenleme penceresi açıyor | ✅ `73f02f3`; sütun kullanıcı isteğiyle kaldırıldı · `PlanCourseRow.test.tsx` |
| DP-12 | Kod kutusunda Enter | Plan kaydedilir ("2025-2026 planı kaydedildi."); düğmenin adı "Güncelle" | "Kaydet"e basmak gerekiyor | ✅ `f0df85d` |
| DP-08 | API ile yarıyıl 9 | 400 "yarıyıl 1 ile 8 arasında olmalı" | 400 | ✅ |
| DP-09 | Aynı plan ve yarıyılda aynı kod | Uyarı, kayıt engellenmez (S9 kararı); XX'li yer tutucular, boş kodlar ve farklı gruplar sayılmaz | Kabul | ✅ |
| DP-10 | "Grup" sütunu | Sekmedeki derslerin hiçbirinde grup yoksa Grup sütunu görünmez; grup verisi silinmez | Her sekmede var | ✅ `7f3bee1` 1–3. sınıfta yok; 4. sınıfta (İME grupları) ve seçmeli sekmelerinde var. S10 |
| DP-11 | Seçmeli havuzu Teknik / Sosyal | İki ayrı sekme; tür veritabanında | Grup adları serbest ("5-6. yarıyıl teknik seçmeli", "sosyal seçmeli", "üniversite seçmeli") | ✅ `1e69b33` V22 test veritabanında: 2021 planı 44 teknik / 48 sosyal, 2025 planı 48 / 48, yarıyıl derslerinde tür yok. `d5e54cc` SSD101'in türü Teknik yapılınca Teknik sekmesine geçti, kaydedildi, veritabanında TEKNIK; sonra geri alındı. S10 |
| DP-13 | 1366 px genişlikte (laptop) bütün sekmeler | Tablo sağa kaymaz; Ders adı kalan yeri alır; başlıklar büyük, kalın, renkli zeminli | Tablo ~1500 px, sağa kayıyor; başlıklar küçük | ✅ `7f3bee1`, `d5e54cc`: 1–4. sınıf ve iki seçmeli sekmesinde kayma yok, seçim kutularında kesilen yazı yok, toplamlar sütunlarının altında |

**Tarih: kayıt tarihi** (`registrationDate`):

| ID | Değer | Beklenen (istek) | Şu an | Durum |
|---|---|---|---|---|
| DT-01 | Bugün | Kabul | Kabul | ✅ (bugün Türkiye saatine göre) |
| DT-02 | Yarın | **400** ("ileri tarih girilemez") | Kabul ediliyordu | ✅ `03ec3cf` 400 "Kayıt tarihi bugünden ileri olamaz"; `7348395` takvimde `max` = bugün, elle yazılınca kırmızı |
| DT-03 | 2030-01-01 | 400 | Kabul ediliyordu | ✅ `03ec3cf` |
| DT-04 | 1900-01-01 | 400: kayıt tarihi 2010'dan eski olamaz (S12) | Kabul ediliyordu | ✅ `d7af6c0` 400 "Kayıt tarihi 2010'dan eski olamaz."; sınır: 2009-12-31 red, 2010-01-01 kabul; `a095487` takvimde `min` = 2010-01-01, elle yazılınca kırmızı |
| DT-05 | `2026-02-30` | 400 | Spring 400 döner, mesaj Türkçe değil | ✅ `733ec30` 400, '"Kayıt tarihi" geçersiz: tarih YYYY-AA-GG biçiminde ve takvimde olan bir gün olmalı' · test sitesinde |
| DT-06 | Boş | 400: kayıt tarihi zorunlu (S12) | Kabul ediliyordu | ✅ `d7af6c0` 400 "Kayıt tarihi girilmeli."; `a095487` Kaydet'te kırmızı |

### 4.6 Eşleştirme kuralları: decision table (kural 1, 2, 3, 4, 5, 5b)

Koşullar ve sonuçlar `MatchCalculator.evaluate` ve `basis` metodundan. Bir sütun = bir test case. Kural 2b (hazırlık
şartı) `0022f81` ile kalktı: D4 ve D5 artık D3 ile aynı sonucu verir (uyarı yok, "sayılır" önerisi).

| Koşul / Sonuç | D1 | D2 | D3 | D4 | D5 | D6 | D7 | D8 | D9 | D10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Yalova dersi İngilizce | H | E | H | H | H | H | H | E | H | H |
| Karşı ders İngilizce | H | H | E | E | E | H | H | E | H | H |
| Yalova dersi Türk Dili / Atatürk / İnkılap | H | H | H | H | H | E | H | H | H | H |
| Ad aynı (normalize) | E | H | H | H | H | – | H | E | H | H |
| Yalova dersinin içeriği var | – | E | E | E | E | – | E | – | H | E |
| Not başarısız (FD/FF/DZ) | H | H | H | H | H | H | H | H | H | E |
| **basis** | SAME_NAME | CONTENT | CONTENT | CONTENT | CONTENT | COMMON_COURSE | CONTENT | SAME_NAME | CONTENT | CONTENT |
| **Uyarı** | – | Dil (kural 1) | – | – (eskiden hazırlık) | – (eskiden hazırlık "bilgi girilmeli") | – | – | – | 5b "içeriği yok" | Başarısız not |
| **suggestCounted** | E | H | E | E | E | E | E | E | H | H |

Karar tablosunun D1…D10 sütunlarının hepsi `MatchRulesTest`te (`00d9204`) birer testle sınanıyor.

Ek durumlar (EG):

| ID | Durum | Beklenen | Durum |
|---|---|---|---|
| DT-E1 | Çoğa-bir: 2 karşı dersten biri TR, biri EN; Yalova dersi EN | Kural 1 uyarısı (en az biri Türkçe) | ✅ `00d9204` (`MatchRulesTest`) |
| DT-E2 | Çoğa-bir: Yalova tarafında 2 ders, biri Türk Dili biri değil | COMMON_COURSE değil (hepsi olmalı) | ✅ `00d9204` (`MatchRulesTest`) |
| DT-E3 | Birden çok Yalova dersi, sadece birinin karşı tarafta aynı adlısı var | CONTENT | ✅ `00d9204` (`MatchRulesTest`) |
| DT-E4 | Karşı ders yok / Yalova dersi yok | problems'a "girilmedi/seçilmedi", basis `null` | ✅ `00d9204` (`MatchRulesTest`) |
| DT-E5 | PT seçilmemiş | problems: "PT seçilmedi" | ✅ `00d9204` (`MatchRulesTest`) |
| DT-E6 | Ad aynı ama Yalova içeriği yok | 5b uyarısı **yok** (kural 4 geçerli) | ✅ (kontrol et) |
| DT-E7 | Gelen kredi Yalova kredisinin yarısından az (kural 6, S1 geçici; engellenmez, S2) | `creditWarning` dolu, satır kırmızı; `suggestCounted` değişmez; tam yarısı uyarı vermez; kredi eksikse AKTS, o da eksikse kontrol yok | ✅ `371996e` MatchCalculatorTest (3 test), MatchBoard.test; test sitesinde Algoritmalar → BSM151 (4 kr, 7 AKTS): kredi 1 → kırmızı, 2 → normal, kredi boş + AKTS 2 → "AKTS uyumsuz" |

### 4.7 Ad karşılaştırma (`normalizeName`, `isCommonCourse`)

| ID | Ad 1 | Ad 2 | Beklenen | Teknik | Durum |
|---|---|---|---|---|---|
| NM-01 | `Veri Yapıları` | `veri  yapıları` | Aynı | EP | ✅ |
| NM-02 | `Fizik I` | `Fizik 1` | Aynı | EP | ✅ |
| NM-03 | `Fizik - II` | `fizik 2` | Aynı | EP | ✅ `00d9204` (`MatchRulesTest`) |
| NM-04 | `İŞLETİM SİSTEMLERİ` | `işletim sistemleri` | Aynı (Türkçe locale: İ → i) | EG | ✅ `00d9204` (`MatchRulesTest`) |
| NM-05 | `Fizik IV` | `Fizik 4` | Aynı | BVA (tablonun son elemanı) | ✅ `00d9204` (`MatchRulesTest`) |
| NM-06 | `Fizik V` | `Fizik 5` | ❗ **Farklı** çıkar (Roma tablosu IV'te bitiyor) | BVA (tablonun dışı) | ✅ Roma tablosu I–X'e uzatıldı; `MatchRulesTest.namesThatAreTheSame` (Fizik V = Fizik 5, VI–X dahil), `nonRomanTokensAreNotCorrupted` |
| NM-07 | `Programlama` | `Programlama I` | Farklı | EP | ✅ `00d9204` (`MatchRulesTest`) |
| NM-08 | `Türk Dili I` | `Turk Dili 1` (ASCII) | ❗ Farklı çıkar; `isCommonCourse("Turk Dili")` da false | EG | ❗ ❓ |
| NM-09 | `Ataturk Ilkeleri` (ASCII) | | ❗ Ortak ders sayılmaz | EG | ❗ ❓ |
| NM-10 | `Object Oriented Programming` | `Object Oriented Programming 1` | Farklı (25 Kasım raporu, Sorun 2) | EP | ❓ |
| NM-11 | `---` / `""` / `null` | | Çökmeden `""` | EG | ✅ `00d9204` (`MatchRulesTest`) |
| NM-12 | `Matematik I.` (sonda nokta) | `Matematik 1` | Aynı (noktalama boşluk olur) | EG | ✅ `00d9204` (`MatchRulesTest`) |
| NM-13 | Tek kelimelik ders adı `I` | | `"1"` olur; çökmez | EG | ✅ `00d9204` (`MatchRulesTest`) |

**Property-based test fikri** (Aniche): rastgele üretilen her ad için `normalizeName(normalizeName(x)) ==
normalizeName(x)` (idempotent) ve `normalizeName(x.toUpperCase(TR)) == normalizeName(x)` olmalı. Java'da `jqwik`
kütüphanesiyle yazılır.

### 4.8 Çoğa-bir not birleştirme (`combine`)

Kredi ağırlıklı ortalama, iki harf arasında kalırsa üstteki harf.

| ID | Girdi (Yalova harfi, kredi) | Hesap | Beklenen | Durum |
|---|---|---|---|---|
| CB-01 | (AA, 3) | tek ders | AA | ✅ `00d9204` (`MatchRulesTest`) |
| CB-02 | (AA 4.00, 3) + (BB 3.00, 3) | 3.50 | BA (tam eşit) | ✅ `00d9204` (`MatchRulesTest`) |
| CB-03 | (AA, 3) + (BB, 2) | 3.60 | AA (üst harf) | ✅ `MatchRulesTest.unequalCreditsWeighTheAverage`. Önceki ✅ yanlıştı: anılan test eşit kredili olduğu için ağırlığı ayırt etmiyordu (mutation testi gösterdi). Yeni test: (AA,3)+(CC,1) → BA, (AA,1)+(CC,3) → CB; düz ortalama ikisinde de BB verirdi |
| CB-04 | (AA, 3) + (BB, kredi yok) | Düz ortalama 3.50 | BA | ✅ `00d9204` (`MatchRulesTest`) |
| CB-05 | (AA, 0) + (BB, 3) | Kredi 0 → düz ortalama | BA | ✅ `00d9204` (`MatchRulesTest`) |
| CB-06 | (FF, 3) + (AA, 3) | 2.00 | CC, başarısız uyarısı **yok** | ❓ Bir dersi FF olan çoğa-bir satır kabul mü? |
| CB-07 | (DZ, 3) + (AA, 3) | 2.00 | CC (DZ yuvarlamada kullanılmaz ama ortalamaya 0 olarak girer) | ❓ |
| CB-08 | Bir dersin notu çevrilemedi | | Birleşik not `null`, problems dolu | ✅ `00d9204` (`MatchRulesTest`) |

### 4.9 Not dönüşüm tablosu yönetimi (`GradeTableService`)

Test sitesinde (8081, test veritabanı) API ile ve ekranda denendi; denemeden sonra tablolar eski haline getirildi.
100'lük tabloda aralıklar tam sayıdır ve 0-100 arasını boşluksuz, çakışmadan kapsar (backend `59ddf42`, ekran
`e52ab5e`).

| ID | Girdi | Beklenen | Teknik | Durum |
|---|---|---|---|---|
| GT-01 | 80–85 ve 85–89 | 400 "Puan aralıkları üst üste biniyor: 80-85 ve 85-89." | BVA | ✅ |
| GT-02 | 80–84 ve 85–89 (EK-1 tablosunun tamamı) | Kabul | BVA | ✅ |
| GT-03 | 80–84.5 ve 84.5–89 | 400 "puan aralığı tam sayı olmalı (örn. 85-89)" | BVA | ✅ `59ddf42` |
| GT-04 | -1–39 / 90–101 | 400 "0-100 arasında ve alt sınır üst sınırdan küçük olmalı" | BVA | ✅ |
| GT-05 | 0–39 ve 41–100 (40 boşta) | 400 "40 puan hiçbir nota karşılık gelmiyor" | EP | ✅ `59ddf42` |
| GT-06 | Alt sınır var, üst yok | 400 "alt ve üst sınırı birlikte girilmeli" | EP | ✅ |
| GT-07 | Aynı harf iki kez (DEVAMSIZ) | 400 "birden fazla kez var" | EP | ✅ |
| GT-08 | Satır yok | 400 "Tabloda en az bir satır olmalı" | BVA (0 satır) | ✅ |
| GT-11 | 1–40 ve 41–99 (0 ve 100 boşta) | 400, ilk boşluk yazılır: "0 puan …" | BVA | ✅ |
| GT-12 | Sadece DEVAMSIZ satırı, aralık yok | 400 "0-100 arası puanlar hiçbir nota karşılık gelmiyor" | EP | ✅ |
| GT-13 | Tek sayı 100 ve 0–99 | Kabul | BVA | ✅ |
| GT-14 | 90.0–100 ve 0–89.00 (tam sayının ondalıklı yazımı) | Kabul | EP | ✅ |
| GT-15 | Ekran: aralık kutusuna `85.5-89`, `8a`, `85-` | Kutu anında kırmızı "Aralık tam sayı olmalı (örn. 85-89)", Kaydet kapalı | EP | ✅ `e52ab5e` |
| GT-16 | Ekran: 85–89 yerine 86–89 | Tablonun altında "85 puan hiçbir nota karşılık gelmiyor", Kaydet kapalı | EP | ✅ `e52ab5e` |
| GT-17 | Ekran: değişiklik varken başka tablo seçilir, "İptal" | "Değişiklikler kaybolacak, emin misiniz?" sorulur, tablo ve değişiklik yerinde kalır | Durum | ✅ `e52ab5e` |
| GT-18 | Ekran: aynı durumda "Tamam" / değişiklik yokken geçiş | Tablo değişir / hiç sorulmaz | Durum | ✅ `e52ab5e` |
| GT-19 | Ekran: aralık kutusunda Enter | Tablo kaydedilir ("PT1 kaydedildi."); düğmenin adı "Güncelle"; hatalı satır varken Enter göndermez | Durum | ✅ `b19ae4e` |
| GT-09 | İstek: BL, YT, M, YZ, BZ notları | ❗ `YalovaGrade` enum'unda ve DB CHECK'te sadece AA…FF, DZ var | ❗ ❓ Bu notların Yalova karşılığı ne olacak? |
| GT-10 | Hazır tablo PT1–PT3 değiştirilebiliyor mu? | ❓ Değiştirilmemeli mi? | ❓ |

### 4.10 Dosya yükleme (`RecordDocumentService`, `ContentDocument`, `PlanExcel`)

| ID | Dosya | Beklenen | Teknik | Durum |
|---|---|---|---|---|
| UP-01 | Geçerli PDF | Kabul | EP | ✅ |
| UP-02 | Geçerli DOCX | Kabul | EP | ✅ |
| UP-03 | `.pdf` uzantılı ama içi ZIP (`PK`) | 400 | EG | ✅ `ApiContractTest.mismatchedZipAndPdfUploadsAreRejected` (SEC-10) |
| UP-04 | `.docx` uzantılı ama içi PDF | 400 | EG | ✅ `ApiContractTest.mismatchedZipAndPdfUploadsAreRejected` (SEC-10) |
| UP-05 | `.PDF` (büyük harf uzantı) | Kabul | EG | ✅ `RecordDocumentServiceTest`.onlyRealPdfOrDocxIsAccepted (`.PDF`, `.DOCX`) |
| UP-06 | `.doc` | 400 "Farklı kaydet" mesajı | EP | ✅ (kontrol et) |
| UP-07 | 0 bayt | 400 "Dosya boş" | BVA | ✅ `RecordDocumentServiceTest`.fileSizeBoundariesAreEnforced ("Dosya boş.") |
| UP-08 | Tam 30 MB (31 457 280 bayt) | Kabul | BVA | ✅ `RecordDocumentServiceTest`.fileSizeBoundariesAreEnforced |
| UP-09 | 30 MB + 1 bayt | 400 | BVA | ✅ `RecordDocumentServiceTest`.fileSizeBoundariesAreEnforced |
| UP-10 | 31 MB üstü (istek sınırı) | 400 "en fazla 30 MB" (handler) | BVA | 🟡 `RecordDocumentLimitsTest`: sınır aşılınca gelen istisna 400 "Dosya en fazla 30 MB olabilir." olur. 9 Aralık test sitesinde elle: 30,5 MB → 400 ve bu mesaj (doğru); **35 MB → sunucu bağlantıyı kesiyor, ekranda "Sunucuya ulaşılamıyor…" çıkıyor** (Tomcat 31 MB'ı ~2 MB'tan fazla aşan isteği okumadan kapatıyor). Düzeltme onay bekliyor (yol haritası B-09) |
| UP-11 | Dosya adı `C:\Users\x\transkript.pdf` | Ad `transkript.pdf` olarak saklanır | EG | ✅ (kontrol et) |
| UP-12 | 300 karakterlik ad | Sondan 255 karakter, uzantı korunur | BVA | ✅ `RecordDocumentServiceTest`.fileNameLosesFolderPathTraversalAndTruncatesSafely |
| UP-13 | Türkçe ad `İçerik Belgesi Ğ.pdf` | İndirmede ad bozulmaz (UTF-8) | EG | ✅ saklanan ad: `RecordDocumentServiceTest.preservesTurkishCharactersInUploadedFileName`; indirme başlığı: `RecordApiTest.downloadedDocumentKeepsTurkishFileName` (`filename*=UTF-8''%C4%B0%C3%A7erik%20Belgesi%20%C4%9E.pdf`) |
| UP-14 | Şifreli PDF | 400 "bozuk ya da şifreli" | EG | ✅ ApiContractTest.pdfThatCannotBeOpenedIsRejected (açılış şifreli PDF yüklenirken reddedilir) |
| UP-15 | Taranmış (resim) PDF | 400 "Belgede yazı bulunamadı" | EP | ✅ farklı davranış: yüklemede kabul edilir, içerik okunurken (Belgede bul) "Belgede yazı bulunamadı" der · `RecordDocumentLimitsTest` |
| UP-16 | Bozuk PDF (`%PDF` ile başlayıp sonu kesik) | 400, sunucu 500 vermez | EG | ✅ ApiContractTest.pdfThatCannotBeOpenedIsRejected (8 Aralık: PDF yüklenirken açılıp sayfası olduğu kontrol edilir) |
| UP-17 | İptal edilmiş kayda yükleme | 400 | ST | ✅ (kontrol et) |
| UP-18 | Aynı türden ikinci belge | Eskisinin yerine geçer (UNIQUE record_id, kind) | EP | ✅ `RecordDocumentServiceTest.uploadingSameKindReplacesExistingDocument` |
| UP-19 | "Zip bomb" DOCX (çok küçük, açılınca GB'larca) | Sunucu belleği dolmamalı | EG (güvenlik) | ✅ POI sıkıştırma oranı koruması açık: yükleme kabul eder, okuma temiz biçimde "Dosya okunamadı" der, bellek dolmaz · `RecordDocumentLimitsTest.zipBombDocxIsRejectedCleanlyWhenRead` |
| UP-20 | Excel başlıkları yanlış sırada | 400 "şablon tanınmadı" | EP | ✅ (kontrol et) |
| UP-21 | Excel'de kredi hücresinde `"üç"` | 400 "Excel 2. satır: Kredi sayı olmalı" | EP | ✅ birim testi (`textInNumberCellNamesTheCell`) |

### 4.11 State transition: kayıt durumları

Durumlar: `OLUSTURULUYOR`, `DEGISTIRILIYOR`, `WORDE_AKTARILDI`, `IPTAL`. İptal önceki durumu saklar, geri alma ona
döndürür.

```text
           create            update                 word
   (yok) ─────────► OLUSTURULUYOR ─────► DEGISTIRILIYOR ◄──────┐
                        │   │  word          │  ▲  update      │
                        │   └──────────► WORDE_AKTARILDI ───────┘
                        │                    │
               cancel   ▼        cancel      ▼
                       IPTAL ◄───────────────┘
                        │ restore → iptalden önceki durum
```

| ID | Başlangıç | Olay | Beklenen | Durum |
|---|---|---|---|---|
| ST-01 | (yok) | create | OLUSTURULUYOR | ✅ `RecordStateMachineTest.createAndUpdateTransitionFromOlusturuluyorToDegistiriliyor` |
| ST-02 | OLUSTURULUYOR | update | DEGISTIRILIYOR | ✅ `RecordStateMachineTest.createAndUpdateTransitionFromOlusturuluyorToDegistiriliyor` |
| ST-03 | OLUSTURULUYOR | word | WORDE_AKTARILDI | ✅ `RecordStateMachineTest.exportLocksRecordAndUnlockReturnsToDegistiriliyorForUpdate` |
| ST-04 | WORDE_AKTARILDI | update | DEGISTIRILIYOR | ✅ `RecordStateMachineTest.exportLocksRecordAndUnlockReturnsToDegistiriliyorForUpdate` |
| ST-05 | WORDE_AKTARILDI | cancel → restore | WORDE_AKTARILDI | ✅ `RecordStateMachineTest.cancelAndRestoreReturnToExactPreviousActiveStatus` |
| ST-06 | DEGISTIRILIYOR | cancel → restore | DEGISTIRILIYOR | ✅ `RecordStateMachineTest.cancelAndRestoreReturnToExactPreviousActiveStatus` |
| ST-07 | IPTAL | cancel | 400 "zaten iptal" (**geçersiz geçiş**) | ✅ `RecordStateMachineTest.cancelledRecordRejectsCancelUpdateExportAndDocumentChanges` |
| ST-08 | OLUSTURULUYOR | restore | 400 "iptal edilmemiş" | ✅ `RecordStateMachineTest.restoreFromActiveStatusIsRejected` |
| ST-09 | IPTAL | update | 400 | ✅ `RecordStateMachineTest.cancelledRecordRejectsCancelUpdateExportAndDocumentChanges` |
| ST-10 | IPTAL | word | 400 | ✅ `RecordStateMachineTest.cancelledRecordRejectsCancelUpdateExportAndDocumentChanges` |
| ST-11 | IPTAL | belge yükleme | 400 | ✅ `RecordStateMachineTest.cancelledRecordRejectsCancelUpdateExportAndDocumentChanges` |
| ST-12 | IPTAL | "içerikler transkriptte" kutusunu değiştirme | ❓ İptal edilmiş kayıtta engellenmeli mi? | ❓ |
| ST-13 | Her geçiş | `updated_by_name` ve `updated_at` o anki kullanıcı ve saat | ✅ `RecordStateMachineTest` (üç geçiş testinde `updatedByName` ve `updatedAt` denetlenir) |
| ST-14 | Kayıt V17'den önce (sonuç saklanmamış) | Açılınca o anki hesap | ✅ `RecordStateMachineTest.legacyRecordWithoutStoredPlacementComputesLiveEvaluationOnOpen` |

**Giriş durumu** (ST, `LoginService`):

| ID | Hesap durumu | Olay | Beklenen | Durum |
|---|---|---|---|---|
| LG-01 | Şifresi yok | 8+ karakter ile giriş | Şifre belirlenir, giriş olur, `passwordCreated=true` | ✅ |
| LG-02 | Şifresi yok | 7 karakter | 400 | ✅ (kontrol et) |
| LG-03 | Şifresi var | Doğru şifre | Giriş | ✅ |
| LG-04 | Şifresi var | Yanlış şifre | 401 | ✅ |
| LG-05 | Şifresi var | Başka üye "sıfırla" der | Şifre silinir, sonraki girişte yeni şifre belirlenir | ✅ `PasswordRaceTest.resetClearsThePasswordAndTheNextLoginSetsTheNewOne` (gerçek veritabanı) |
| LG-06 | Şifresi yok | İki giriş aynı anda, farklı şifrelerle | Sadece biri şifreyi belirler, diğeri 401 alır | ✅ `PasswordRaceTest.twoSimultaneousFirstLoginsSetOnlyOnePassword` (gerçek veritabanı, iki iş parçacığı) |

### 4.12 Kayıt türleri (`TransferTypeService`, Ayarlar > Kayıt Türleri)

S11: türler Ayarlar'dan eklenir ve düzenlenir. Her türün sınıf kuralı vardır: krediye göre ya da sabit sınıf/dönem
(dönem o sınıfın dönemi olmalı). Kayıtta kullanılan tür silinmez, pasif yapılır. Test sitesinde (8081, test
veritabanı) API ile ve ekranda denendi; denemeden sonra deneme türü ve kaydı silindi.

| ID | Girdi | Beklenen | Teknik | Durum |
|---|---|---|---|---|
| KT-01 | Ad boş / 101 karakter | 400 "Tür adı girilmeli" / "en fazla 100 karakter"; ekranda kutu kırmızı, istek gitmez | BVA | ✅ `42e37f5` `invalidTypeIsRejected`, `transferTypes.test.ts`; ekranda boş adla "Ekle" |
| KT-02 | Sabit sınıf: sınıf/dönem boş ya da üç seçenek dışında | 400 "Sabit sınıf / dönem 1. sınıf 1. dönem, 2. sınıf 3. dönem ya da 3. sınıf 5. dönem olmalı."; ekranda seçilmeden "Sınıf / dönem seçilmeli" | EP, BVA | ✅ `42e37f5`, `6be73c6` birim testleri; ekranda |
| KT-03 | Var olan adın farklı yazımı ("deneme ÖZEL geçiş", "YATAY GEÇİŞ") | 400 "… adında bir kayıt türü zaten var." (Türkçe büyük/küçük harf farkı sayılmaz) | EP | ✅ `42e37f5` test sitesinde ve `nameIsUniqueIgnoringTurkishCase` |
| KT-04 | Yeni sabit tür (2. sınıf, 3. dönem) ile kayıt | Önerilen sınıf 2 / 3, gerekçe "… ile gelen öğrenci 2. sınıfa (3. dönem) yerleşir." | EP | ✅ `42e37f5`, `11195ff` test sitesinde (o zaman 2 / 4 ile denendi; 2.5'ten beri 2 / 4 seçilemez, KT-13) |
| KT-05 | Kayıtta kullanılan türü silme | 400 "Bu tür 1 kayıtta kullanılıyor, silinemez…"; ekranda "Sil" düğmesi yok | EP | ✅ test sitesinde |
| KT-06 | Kullanılmayan türü silme | Silinir | EP | ✅ `unusedTypeIsDeleted` |
| KT-07 | Son aktif türü pasif yapma ya da silme | 400 "En az bir aktif kayıt türü kalmalı." | BVA | ✅ `lastActiveTypeStays` |
| KT-08 | Pasif türle yeni kayıt / yeni formdaki liste | 400 "… kayıt türü pasif; başka bir tür seçin."; yeni formda pasif tür listede yok | Durum | ✅ test sitesinde, `inactiveTransferTypeStaysOnlyOnItsOwnRecords` |
| KT-09 | Pasif türdeki eski kayıt açılır ve kaydedilir | Kaydedilir, türü kalır; formda "… (pasif)" olarak görünür. Başka türdeki kayıt pasif türe geçirilemez | Durum | ✅ test sitesinde ve birim testinde |
| KT-10 | Kullanılan türün sınıf kuralı değişir | Ayarlar'da "kural değişince … 'Yeniden hesapla' düğmesi çıkar" bilgisi; kayıttaki sınıf değişmez (2 / 4 kaldı), kayıt "sonuç eski" (`resultOutdated`) olur | Durum | ✅ test sitesinde |
| KT-11 | Word çıktısı | "KAYIT TÜRÜ" satırında eski sabit liste yerine kaydın türü büyük harfle ("DİKEY GEÇİŞ (DGS)") | EP | ✅ `3505af5` `WordFormExporterTest` (gerçek şablon), `RecordWordServiceTest`; test sitesinde Word indirilmedi |
| KT-13 | Sabit sınıf seçenekleri (2.5) | Ayarlar'da tek "Sınıf / dönem" kutusu, formdakiyle aynı üç seçenek: 1/1, 2/3, 3/5. API ile 2 / 4 gönderilince 400, 2 / 3 kabul | EP | ✅ `6be73c6` test sitesinde (DGS düzenlenirken üç seçenek, 3/5 seçili; API 400 ve 201) · `invalidTypeIsRejected`, `transferTypes.test.ts` |
| KT-12 | V21: eski kayıtların türü | YATAY, DGS, AF, YOS, OSYS sırasıyla "Yatay geçiş", "Dikey geçiş (DGS)", "Af", "YÖS", "ÖSYS"e bağlanır | EP | ✅ eşleme test veritabanında geri alınan bir denemede beşi için doğrulandı; ana veritabanındaki kayıtların türü sadece YATAY (okuyarak bakıldı). Gerçek kayıtlarla migration denemesi 0.3'te |

---

## 5. Backend: white-box testler ve coverage

### 5.1 Coverage hedefleri

| Sınıf | Statement | Branch | Neden |
|---|---|---|---|
| `MatchCalculator` | %100 | ≥ %95 | Bütün kurallar burada, risk R1/R2/R5 |
| `TcNo` | %100 | %100 | Küçük ve kritik |
| `RecordService` | ≥ %85 | ≥ %80 | Doğrulamalar ve kayıt sırası |
| `GradeTableService`, `CurriculumService` | ≥ %80 | ≥ %75 | |
| `WordFormExporter`, `RecordWordService` | ≥ %80 | ≥ %75 | Risk R3 |

> CTFL'nin uyarısı: %100 coverage "hata yok" demek değil (prensip 1). Coverage sadece **test edilmeyen** yeri gösterir.

### 5.2 JaCoCo kurulumu

`backend/pom.xml` içinde `<build><plugins>` altına `jacoco-maven-plugin` eklenir (`prepare-agent` ve `report`
goal'leri). Sonra:

```powershell
cd C:\projeler\intibak-sistemi\backend
.\mvnw.cmd test jacoco:report
```

- `cd ...backend`: Maven Wrapper `backend` klasöründe olduğu için komut oradan çalışır.
- `.\mvnw.cmd`: Projeyle gelen Maven Wrapper. Bilgisayarında Maven kurulu olmadığı için bunu kullanıyoruz; doğru
  Maven sürümünü kendisi indirir.
- `test`: Bütün testleri derleyip çalıştırır.
- `jacoco:report`: Testler çalışırken toplanan coverage verisinden HTML rapor üretir.
- Nereye yazılır: VS Code'daki terminal paneline (PowerShell). Rapor `backend\target\site\jacoco\index.html`;
  Chrome'da açınca kırmızı satırlar hiç çalışmamış, sarılar dallardan biri çalışmamış demek.

### 5.3 Branch listesi: `MatchCalculator` (her biri en az bir testle "doğru" ve "yanlış" yönden geçmeli)

| Metot | Dal | Test ID |
|---|---|---|
| `evaluate` | `incoming().isEmpty()` / `yalova().isEmpty()` / `rows == null` | DT-E4, DT-E5 |
| `evaluate` | not boş / sayı / harf / öğrenci tablosunda var | PT1-*, SC-* |
| `evaluate` | `converted == null && top != null` (öğrenci tablosu puanı PT'de yok) | SC-02 |
| `evaluate` | `match.counted() && problems.isEmpty()` (4 kombinasyon) | PL-17…PL-20 |
| `convert` | aralık içinde / boşlukta / negatif (`score.signum() >= 0` false) / hiçbir aralıktan büyük | PT1-02, 04, 08, 09 |
| `combine` | tek ders / `allCredits` true / false | CB-01, 03, 04 |
| `englishCondition` | 4 koşul → MC/DC (aşağıda) | |
| `place` | DGS / < 30 / ≤ 60 / > 60 | PL-* |
| `normalizeName` | `null` / Roma rakamı var / yok | NM-* |

### 5.4 MC/DC: `englishCondition` (kaldırıldı)

Kural 2b kalktığı için `englishCondition` silindi (`0022f81`); MC-1…MC-8 artık uygulanmıyor. MC/DC örneği tez için
başka bir bileşik koşulla (ör. `basis` ya da not çevirme) yazılabilir.

### 5.5 Mutation testing (PIT)

PIT, koda küçük hatalar sokar (`<` yerine `<=`, `+` yerine `-`, `return x` yerine `return null`) ve testleri tekrar
çalıştırır. Testler fail ederse mutant "öldürülmüş" demektir. Yaşayan mutant = o hatayı hiçbir test yakalamıyor.

Örnek: `place` metodundaki `countedCredit.compareTo(THIRD_CLASS_ABOVE) <= 0` satırında `<=` → `<` yapılırsa sadece
**60 kredilik** test (PL-06) bunu yakalar. PL-06 yoksa mutant yaşar. Yani BVA eksikliğini PIT ölçer.

Hedef: `MatchCalculator` ve `TcNo` için mutation score ≥ %85. `pitest-maven` plugin'i sadece bu iki sınıfa
(`targetClasses`) çalıştırılır, çünkü bütün projede çok yavaş olur.

---

## 6. Backend: integration testleri (gerçek PostgreSQL)

### 6.1 Kurulum

- `pom.xml`'e `spring-boot-testcontainers` ve `org.testcontainers:postgresql` (test scope) eklenir.
- Test sınıfında `@SpringBootTest` + `@Testcontainers` + `@ServiceConnection PostgreSQLContainer("postgres:17")`.
- Docker Desktop açık olmalı. Testcontainers her test çalıştırmasında boş bir PostgreSQL container'ı açar, Flyway
  bütün migration'ları (8 Aralık: V1–V28) çalıştırır, test bitince container'ı siler. Böylece geliştirme veritabanındaki (5433) gerçek verine
  dokunulmaz.
- Uygulandı (`ed732d5`): `PostgresTestConfig` (`@ServiceConnection` ile postgres:17). Bu ayarı kullanan test sınıfları
  aynı container'ı paylaşır. `mvnw test` artık Docker açıkken çalışır. CC-01 ve CC-03 de gerçek veritabanıyla
  (`RecordConcurrencyTest`: iki iş parçacığı aynı anda Word çıktısı alır, sürümler 1 ve 2).

### 6.2 Şema ve migration testleri

| ID | Test | Beklenen | Durum |
|---|---|---|---|
| DB-01 | Boş veritabanında uygulama açılır | Flyway V1–V19 hatasız, `ddl-auto=validate` geçer | ✅ `ed732d5` V1–V24 boş veritabanında hatasız, Hibernate validate geçiyor · `SchemaMigrationTest` |
| DB-02 | Seed verisi | 4 rol hesabı (şifresiz), PT1–PT3 satırları V3/V7 ile aynı | ✅ `ed732d5` 4 rol şifresiz; PT1=10, PT2=12, PT3=11 satır, PT1 en üst satırı 90-100 AA; 5 kayıt türü |
| DB-03 | `tc_no` CHECK | 10 haneli TC'yi doğrudan SQL ile eklemek hata verir | ✅ `ed732d5` Bulgu: `tc_no`'da kısıt yoktu, 10 haneli TC SQL ile girilebiliyordu. V24 ile "11 hane, 0 ile başlamaz" kısıtı eklendi (asıl veritabanındaki kayıt uyuyor, salt okuma sorgusuyla bakıldı) |
| DB-04 | `academic_start_year` CHECK | 1999 → hata | ✅ `ed732d5` |
| DB-05 | `suggested_class_level` CHECK | 5 → hata | ✅ `ed732d5` |
| DB-06 | `uq_intibak_document_kind` | Aynı kayda iki TRANSCRIPT → hata | ✅ `ed732d5` |
| DB-07 | `uq_intibak_export_version` | Aynı kayda aynı sürüm iki kez → hata | ✅ `ed732d5` |
| DB-08 | Java tarafı CHECK'ten önce yakalıyor mu | Aynı geçersiz değer API'den gelince 400 (500 değil) | ✅ `ed732d5` 10 haneli TC API'den gelince veritabanına gitmeden 400 · `RecordConcurrencyTest` |

### 6.3 İş kuralı integration testleri

| ID | Senaryo | Beklenen | Risk | Durum |
|---|---|---|---|---|
| IT-01 | Kayıt oluştur → aç | Bütün alanlar, ders listesi, satırlar, konular, not tablosu aynen geri gelir (round-trip) | | ✅ `345e4d4` `RecordPersistenceTest`: gerçek PostgreSQL'de 3 ders, 2 satır (biri çoğa-bir), konular ve öğrencinin not tablosu yazılıp yeni işlemde okunuyor; satırların derslere bağlantısı veritabanında doğru, yeniden hesap aynı sonucu veriyor (`resultOutdated` yok) |
| IT-02 | **V19:** ders listesinin sırası değiştirilip kaydedilir | Eşleştirme satırındaki karşı ders hâlâ **aynı derse** bağlı (sıra kaymıyor) | R5 | ✅ `345e4d4` `RecordPersistenceTest`: bir ders silinip ikisinin yeri değişince kalanlar kimliğini korur, satır aynı derse bağlı kalır, silinen satırın konuları veritabanından da silinir, sürüm artar |
| IT-03 | Listeden ders silinir | O dersi içeren satırlardan da çıkar | | ✅ Ekranda `matchRows.test.ts` (`withoutSource`: çoğa-bir satırda sadece o ders çıkar, tek dersli satır silinir) ve `MatchBoard.test.tsx`; veritabanında `RecordPersistenceTest` (silinen satır ve konuları kalmaz) |
| IT-04 | **V17:** kayıt kaydedilir → Ayarlar'da PT1 değiştirilir → kayıt açılır → sadece ad düzeltilip kaydedilir | Saklanan not ve sınıf **değişmez**; formda "tablo değişti" bilgisi ve "Yeniden hesapla" düğmesi | R8 | ✅ `616bac6`, `73add22` test sitesinde: 95 puan AA kaydedildi, PT1'de 90-100 BA yapıldı; ad düzeltilip kaydedilince AA kaldı (API ve ekran); "Yeniden hesapla" ekranda BA gösterdi, Kaydet'e basılınca BA saklandı · `RecordServiceTest` |
| IT-05 | IT-04'ten sonra Word | Word saklanan değerleri kullanır | R3, R8 | ✅ `RecordWordOutputTest`: 95 → AA saklandı, PT1'de 90-100 BA yapıldı; kayıt "tablo değişti" gösteriyor, Word'de AA |
| IT-11 | Hesaba giren bilgi değişir (not 95 → 92) | Kayıt şu anki tabloyla yeniden hesaplanır | R8 | ✅ `616bac6` `RecordServiceTest.changingAGradeRecalculatesWithTheCurrentTable` |
| IT-12 | Ad, kod, dil farkı; "4" / "4.0"; "ba" / "BA" | Hesaba giren bilgi sayılmaz (saklanan sonuç kalır); kredi, "sayıldı", PT, geçiş türü, öğrencinin not tablosu değişince sayılır | R8 | ✅ `616bac6` `onlyGradeCreditTableAndCountedChangeTheResultInputs` |
| IT-13 | **S14:** Word alınır → kayıt açılır | Alanlar, belge yükleme, Kaydet düğmeleri kapalı; üstte "Düzenlemeyi Aç". Sunucu değişikliği ve belge yüklemeyi 400 ile reddeder | R8 | ✅ `3c75e7a`, `fcfa99d` test sitesinde (PUT 400 "kayıt kilitli") · `RecordServiceTest`, `RecordDocumentServiceTest` |
| IT-14 | "Düzenlemeyi Aç" | Uyarı: "Bu kaydın Word çıktısı alınmıştır. Değişiklik yaparsanız yeni Word belgesi üretilmesi gerekecektir." Onaylanınca durum "Değiştiriliyor", alanlar açılır; açan ve zaman `intibak_unlock`'a yazılır ve Word çıktıları altında "Kilidi açanlar" listesinde görünür. Kilitli olmayan kayıtta 400 "Kayıt kilitli değil." | R8 | ✅ `3c75e7a`, `fcfa99d` test sitesinde |
| IT-06 | Kaydetme sırasında bir satır hatalı (sayıldı + not yok) | **Hiçbir şey kaydedilmez** (transaction rollback): kayıt, liste, belge | | ✅ `RecordPersistenceTest`: yeni kayıt açılmaz; değiştirmede dersler, satırlar, sürüm ve "son değiştiren" aynı kalır |
| IT-07 | Word iki kez alınır | Arşivde sürüm 1 ve 2 | | ✅ `4cf60ad` `RecordConcurrencyTest.twoWordExportsAtTheSameTimeGetDifferentVersions` (aynı anda bile 1 ve 2) |
| IT-08 | Aynı TC'li iki kayıt | `same-student` ikisini de döner, iptal edilmiş olan da görünür mü? | ❓ | ⬜ |
| IT-09 | Plan çözümü: aktif yıl 2026, 3. sınıf (2024 planı yok) | En yakın eski plan | | ✅ `2b63397` test sitesinde (planlar 2021 ve 2025): 3. sınıf → 2021 planı, "2024-2025 planı yüklenmemiş" bilgisiyle; 2. sınıf → 2025 tam eşleşme; 2020 yılı kaydında plan yok, kırmızı yazı · `placement.test.ts` (`planStartYear`) |
| IT-10 | Excel tekrar yüklenince | Ders içerikleri kod + ada göre korunur | | ✅ `CurriculumPersistenceTest` (gerçek veritabanı): küçük harfli kod ve fazla boşluklu adda içerik kalır, adı değişen derste kalmaz |
| IT-15 | `status-counts` | 0 olan durumlar da listelenir | | ✅ `RecordPersistenceTest`: 4 durumun hepsi, sayılar veritabanındakiyle aynı |

### 6.4 Concurrency testleri

| ID | Senaryo | Şu anki davranış | Beklenen | Durum |
|---|---|---|---|---|
| CC-01 | Başkan ve Üye 1 aynı kaydı açar; ikisi de değiştirip "Kaydet"e basar | ❗ Kayıtta `@Version` yok. İkinci kaydeden, birincinin değişikliğini **sessizce siler** (lost update) | İkinci kaydeden "kayıt siz açtıktan sonra değişti, sayfayı yenileyin" uyarısı alır (409) | ✅ `4cf60ad` V23 ile kayda sürüm numarası (`@Version`). İkinci kaydeden 409 ve "siz açtıktan sonra … tarafından değiştirildi, değişiklikleriniz kaydedilmedi" uyarısı alır; birincinin değişikliği kalır. Test sitesinde iki oturumla ve ekrandan denendi · `RecordServiceTest.rejectsSaveWhenSomeoneElseChangedTheRecordMeanwhile` |
| CC-02 | Şifresiz hesaba iki giriş aynı anda, farklı şifrelerle | `setPasswordIfEmpty` conditional UPDATE: sadece biri yazar | Biri giriş yapar, diğeri 401 | ✅ `PasswordRaceTest.twoSimultaneousFirstLoginsSetOnlyOnePassword` |
| CC-03 | Aynı kayda iki Word aynı anda | Sürüm numarası iki kez aynı hesaplanabilir → UNIQUE hatası → 500 | 409 ya da sürüm doğru artar | ✅ `4cf60ad` Word çıktısında kayıt satırı kilitlenir; ikinci çıktı birincinin bitmesini bekler. Test sitesinde aynı anda iki çıktı: ikisi de 200, sürümler 1 ve 2 |
| CC-04 | Aktif yıl değişirken başka biri kayıt açar | Yeni kayıt hangi yılı alır? | Değişiklik anındaki aktif yıl | ✅ Yeni kayıt, kaydedildiği andaki aktif yılı sunucuda alır (formdan yıl gönderilmez) · `RecordServiceTest` yıl testi. Formda görünen yıl 4.2'den beri en geç 30 sn'de güncellenir |

CC-01 için test şöyle yazılır: kaydı iki ayrı transaction'da okuyup ikisinde farklı alan değiştirip sırayla kaydet,
sonra veritabanından oku ve ilk değişikliğin kaybolduğunu göster. Bu test bugün "kırmızı" olur; çözüm
`IntibakRecord`'a `@Version` alanı (yeni Flyway migration) ve frontend'in bu sürümü geri göndermesi.

---

## 7. API testleri

MockMvc ile, Spring Security açık. Her uç nokta için en az şu 4 kontrol:

1. **Giriş yoksa** → 401 (sadece `/api/auth/roles`, `/api/auth/csrf`, `/api/auth/login`, `/api/health` açık).
2. **CSRF token'ı yoksa** (POST/PUT) → 403.
3. **Olmayan id** → 404, gövde `ProblemDetail` ve Türkçe `detail`. Kayıt, plan, not tablosu ve kayıt türü örnekleri: `ApiContractTest.missingResourceReturnsTurkish404`.
4. **Geçersiz gövde** → 400, Türkçe mesaj (500 değil, stack trace yok).

| ID | Uç nokta | Ek kontroller | Durum |
|---|---|---|---|
| API-01 | `POST /api/auth/login` | Yanlış şifre 401; boş gövde 400; başarılıda session id değişir | ✅ kısmen (`AuthFlowTest`) |
| API-02 | `GET /api/auth/me` | Girişte görünen ad döner (sağ üstte ad görünmeli) | ✅ SecurityTest.meReturnsRoleAndDisplayName |
| API-03 | `POST /api/auth/logout` | 204, sonra `/api/records` 401 | ✅ SecurityTest.logoutInvalidatesTheSameSession |
| API-04 | `GET /api/records` | Liste TC'yi **maskeli** döner | ✅ RecordApiTest.recordListAndStatusCountsHaveTheFieldNamesTheScreenReads |
| API-05 | `POST /api/records/evaluate` | Yarım satırlar hata vermez (lenient), hiçbir şey kaydetmez | ✅ ApiContractTest.incompleteEvaluationDoesNotPersistRecords |
| API-06 | `POST /api/records` | `confirmed=false` → 400 | ✅ ApiContractTest.unconfirmedRecordIsRejectedInTurkish |
| API-07 | `PUT /api/records/{id}` | İptal edilmiş → 400 | ✅ ApiContractTest.cancelledRecordCannotBeUpdated |
| API-08 | `POST /api/records/{id}/cancel`, `/restore` | ST tablosu | ✅ ApiContractTest.cancelHidesRecordAndRestoreReturnsPreviousStatus |
| API-09 | `POST /api/records/{id}/word` | `Content-Type` DOCX, `Content-Disposition` UTF-8 dosya adı (Türkçe harfli ad), durum WORDE_AKTARILDI | ✅ RecordApiTest.wordIsDownloadedArchivedAndDownloadedAgainFromTheArchive |
| API-10 | `GET /api/records/{id}/exports/{exportId}/file` | **Başka kaydın** exportId'si → 404 | ✅ RecordApiTest.wordIsDownloadedArchivedAndDownloadedAgainFromTheArchive |
| API-11 | `PUT /api/records/{id}/documents/{kind}` | `kind=XYZ` → 400 | ✅ ApiContractTest.unknownDocumentKindIsBadRequest |
| API-12 | `GET /api/records/{id}/documents/{kind}/file` | Dosya yüklenen baytla birebir aynı | ✅ RecordApiTest.transcriptIsUploadedAndDownloadedBackTheSame |
| API-13 | `PUT /api/settings/active-year` | `startYear` yok → 400 "Yıl girilmelidir." | ✅ |
| API-14 | `POST /api/plans/import` | Dosya yok → 400 | ✅ ApiContractTest.planImportWithoutFileIsBadRequest |
| API-15 | `GET /api/plans/resolve` | Aktif yıla göre doğru plan | ✅ ApiContractTest.resolveUsesRequestedActiveYearAndNearestOlderPlan |
| API-16 | `PUT /api/users/{role}/display-name` | `role=ADMIN` (enum'da yok) → 400 | ✅ SecurityTest.unknownRoleIsBadRequestWithoutInternalDetails |
| API-17 | `POST /api/users/{role}/reset-password` | Kendi şifresini sıfırlayabiliyor mu? | ✅ Karar (8 Aralık): evet, kullanıcı kendi rolünün şifresini sıfırlayabilir; açık oturumu kapanmaz |
| API-18 | `GET /api/health` | Girişsiz 200; DB kapalıyken ne döner? | ✅ Girişsiz 200; veritabanı hatasında 500 ve Türkçe genel mesaj, iç ayrıntı yok (HealthControllerTest.returnsUpWithDatabaseVersion, HealthControllerTest.databaseFailureReturns500WithoutInternalDetails) |
| API-19 | Bilinmeyen hata (ör. DB kapalı) | ❗ Genel `@ExceptionHandler(Exception.class)` yok; Spring'in varsayılan hata gövdesi döner. Stack trace dönmediğini test et | ✅ `733ec30` 500, Türkçe genel mesaj; iç ayrıntı ve yığın izi dönmez, sunucu günlüğüne yazılır · `ApiErrorsTest.unexpectedErrorHidesInternalDetails` |

**Bölüm 7–8 çalıştırma notu (8 Aralık 2026):** bütün backend testleri Docker açıkken çalıştırıldı: 345 test, 0 hata, 2 test `@Disabled` (aşağıdaki iki bulgu, karar bekliyor). Aynı gün kesik PDF bulgusu düzeltildi; girişsiz çıkışın 204 dönmesi kabul edildi, testi silindi. Word'de ad-soyad büyük harfe çevrildiği için SEC-08 / SEC-09 testi metni büyük harfle arar; metin bozulmadan kalır.

---

## 8. Güvenlik ve KVKK testleri

OWASP Web Security Testing Guide başlıklarına göre.

| ID | Konu | Test | Beklenen | Durum |
|---|---|---|---|---|
| SEC-01 | Authentication | Bütün `/api/**` uç noktalarını girişsiz çağıran tek bir parameterized test | 401 (açık 4 uç nokta hariç) | ✅ SecurityTest.anonymousControllerEndpointsRequireLoginExceptFourPublicRoutes, SecurityTest.endpointInventoryMatchesAllControllerMappings. Girişsiz `POST /api/auth/logout` 204 döner: kabul edildi (8 Aralık; Spring Security'nin standart davranışı, oturumu düşmüş sayfadan "Çıkış" sorunsuz çalışsın diye) |
| SEC-02 | Brute force | Aynı role 100 yanlış şifre | Aynı bilgisayardan 5 yanlıştan sonra o rol için 5 dk 429 ve Türkçe mesaj; başka bilgisayar girebilir | ✅ |
| SEC-03 | Şifre sıfırlama akışı | Sıfırlanan hesaba ilk giren kişi şifreyi belirler | Tasarım gereği; ama sıfırlandıktan sonra hesap sahibi değil başka biri girerse? | ❓ Riski raporda yaz |
| SEC-04 | Session fixation | Giriş öncesi ve sonrası JSESSIONID farklı | ✅ (kontrol et) |
| SEC-05 | Session cookie | `HttpOnly`, `SameSite=Lax`; canlıda `Secure` | ✅ SecurityTest.sessionCookieIsHttpOnlyAndSameSiteLax (`Secure` canlı ortam ayarı) |
| SEC-06 | CSRF | Token'sız POST 403; başka origin'den form POST'u 403 | ✅ kısmen |
| SEC-07 | SQL injection | Arama kutusuna `' OR 1=1 --` | Normal metin olarak aranır (JPA parametreleri) | ✅ ApiContractTest.sqlInjectionTextDoesNotMatchOtherRecords |
| SEC-08 | XSS | Ad-soyad `<img src=x onerror=alert(1)>` | Ekranda düz metin (React kaçırır); Word'de düz metin | ✅ ApiContractTest.studentNameRemainsLiteralInApiAndWord (API ve Word; tarayıcı davranışı bu backend testinin kapsamında değil) |
| SEC-09 | Word şablon etiketi enjeksiyonu | Ad-soyad `{{tcNo}}` | Word'de `{{tcNo}}` yazısı aynen çıkar, TC ile değişmez | ✅ ApiContractTest.studentNameRemainsLiteralInApiAndWord |
| SEC-10 | Dosya yükleme | UP-03, UP-04, UP-16, UP-19 | | ✅ UP-14/16: ApiContractTest.pdfThatCannotBeOpenedIsRejected (8 Aralık, bulgu düzeltildi). UP-03/04: ApiContractTest.mismatchedZipAndPdfUploadsAreRejected; düz metin: RecordApiTest.uploadWhoseContentDoesNotMatchItsExtensionIsRejected. UP-19 kapsam dışı, açık |
| SEC-11 | Path traversal | Dosya adı `../../etc/passwd.pdf` | Sadece `passwd.pdf` saklanır (dosya DB'de, diske yazılmıyor) | ✅ ApiContractTest.uploadedFileNameCannotContainDirectoryTraversal |
| SEC-12 | Hata mesajı | 500 cevabında stack trace, SQL, sınıf adı yok | ✅ SecurityTest.unknownRoleIsBadRequestWithoutInternalDetails (400), ApiContractTest.missingResourceReturnsTurkish404 (404), HealthControllerTest.databaseFailureReturns500WithoutInternalDetails (500) |
| SEC-13 | Bağımlılıklar | `mvnw dependency-check` (OWASP) ve `npm audit` | Kritik açık yok | ✅ 8 Aralık: `npm audit --omit=dev` 0 açık (sitenin paketleri). Geliştirme araçlarında (ESLint altında `cross-spawn`, `minimatch`) 1 kritik + 1 düşük açık; siteye girmez, `npm audit fix` ile düzelir. Backend için OWASP dependency-check çalıştırılmadı (NVD indirmesi gerekir) |
| KVKK-01 | Liste | TC maskeli (`100•••••146`) | ✅ RecordApiTest.recordListAndStatusCountsHaveTheFieldNamesTheScreenReads |
| KVKK-02 | Log | `show-sql=true` SQL'i yazar ama **parametre değerlerini yazmaz**; TC log'da görünmemeli. Log dosyasında TC ara | ✅ ApiContractTest.creationAndListingDoNotLogFullTc |
| KVKK-03 | Veritabanı portu | `compose.yaml`'da `127.0.0.1:5433`; dışarıdan bağlanılamaz | ✅ 8 Aralık: `compose.yaml` portu `127.0.0.1:5433:5432`; sadece bu bilgisayardan |
| KVKK-04 | Repo | `.env` ve gerçek transkript git'te yok: `git log --all -- .env` boş | ✅ 8 Aralık: `git log --all -- .env` boş; git'te transkript, PDF ya da parola dosyası yok |
| KVKK-05 | Dış servis | Hiçbir istek dışarı gitmiyor (tarayıcı Network sekmesinde sadece localhost) | ✅ 8 Aralık (kod taraması): ekran kodunda localhost dışında adres yok (font / CDN yok); backend'de dışarı istek atan istemci yok |

`KVKK-04` komutunun açıklaması:

```powershell
cd C:\projeler\intibak-sistemi
git log --all --oneline -- .env
```

- `git log`: commit geçmişini listeler.
- `--all`: sadece bulunduğun dalı değil, bütün dalları tarar.
- `--oneline`: her commit'i tek satırda gösterir.
- `-- .env`: sadece `.env` dosyasına dokunan commit'leri göster. Çıktı **boşsa** `.env` hiç commit'lenmemiş demek.
- Nereye: VS Code terminali, proje kök klasöründe.

---

## 9. Frontend testleri

Testing Library'nin ilkesi: test, kullanıcının gördüğü ve yaptığı şeyi test etmeli; component'in iç state'ini değil.
Element'ler `getByRole`, `getByLabelText` ile bulunur (`getByTestId` son çare). Tıklama ve yazma `user-event` ile.

### 9.1 Yardımcı fonksiyonlar (unit, Vitest)

| ID | Dosya | Test | Durum |
|---|---|---|---|
| FE-U-01 | `api/client.ts` | CSRF header'ı her POST/PUT'ta; 401 gelince giriş sayfasına; ProblemDetail `detail`'i hata mesajı olur | ✅ (7 test) |
| FE-U-02 | `records/sourceCourses.ts` | Otomatik eşleştirme kuralı backend'le **aynı sonucu** veriyor mu (aynı örnek adlar: NM-01…NM-13) | ✅ kısmen (13 test) |
| FE-U-03 | `grades/gradeTable.ts` | Aralık çakışması, boş satır | ✅ (5 test) |
| FE-U-04 | `records/gradeScale.ts` | Öğrenci not tablosu satır doğrulaması | ✅ (2 test, az) |

> FE-U-02 önemli: ad normalizasyonu hem backend'de (`MatchCalculator.normalizeName`) hem frontend'de varsa, iki
> kodun aynı davranması gerekir. Aynı test verisini iki tarafta kullanmak (ortak bir JSON dosyası) bu tutarsızlığı
> yakalar.

### 9.2 Component testleri (istek listesindeki davranışlar)

| ID | Ekran | Test | Beklenen | Durum |
|---|---|---|---|---|
| FE-C-01 | Giriş | Rol seçilmeden "Giriş" | Hata mesajı, istek atılmaz | ✅ `LoginPage.test.tsx` (kullanıcı veya parola boşken giriş gönderilmez, uyarı çıkar) |
| FE-C-02 | Giriş | Yanlış şifre | "Kullanıcı ya da parola hatalı" türü mesaj; şifre kutusu temizlenir mi? | ✅ `LoginPage.test.tsx` (hatalı girişte sunucu mesajı görünür, düğme yeniden açılır; şifre kutusunun temizlenmesi sınanmıyor) |
| FE-C-03 | Üst çubuk | Giriş yapan kişinin görünen adı sağ üstte | İstek 1 | ✅ `Layout.test.tsx` (FE-C-03: görünen ad ve aktif yıl) |
| FE-C-04 | Form | Geçersiz TC yazılınca alan anında **kırmızı** ve açıklama | İstek 1 | ✅ `7348395` (99999999999 → "kontrol haneleri tutmuyor"; boşluklar silinir) |
| FE-C-05 | Form | Negatif kredi yazılınca hücre kırmızı | İstek 1 | ✅ `a2025a0` kredi / AKTS; ders planı ekranında T/U/Kredi/AKTS `c98060c` (üzerine gelince açıklama); not kutusu: 101, A1, -5 gibi yazım anında kırmızı, altında neden (`courseNumber.test.ts`, `MatchBoard.test.tsx`) |
| FE-C-06 | Form | Tarih seçicide bugünden sonrası seçilemez (`max` = bugün) | DT-02 | ✅ `7348395` |
| FE-C-07 | Form | Zorunlu alan yıldızları yok | İstek 1 | ✅ `9713705`; bütün alanlar zorunlu: boş TC, ad-soyad, üniversite, fakülte / bölüm, kayıt tarihi ya da geçiş türü Kaydet'te kırmızı olur, üstte özet çıkar (`a095487`); sunucu da reddeder (`d7af6c0`) |
| FE-C-08 | Form | "Kontrol ettim / Onaylıyorum" işaretlenmeden "Kaydet" pasif ya da uyarı | | ✅ düğmeler pasif, sunucu da reddediyor |
| FE-C-09 | Form | Ders eklenip çıkarılınca toplam kredi ve sınıf **sayfa yenilemeden** güncellenir | İstek 1 ve 4 | ✅ `0ed3407` test sitesinde: BSM151 (4 kredi) satırında "Eşleşme" tiki işaretlenince üstteki panelde kredi 0 → 4 oldu, sayfa yenilenmedi. Birim testi: `PlacementPanel.test.tsx` |
| FE-C-10 | Form | Yazarken her tuşta istek atılmaz (debounce); son yazılanın sonucu görünür (eski cevap yenisini ezmez) | `a81a292` "responsive while typing" düzeltmesinin regression testi | ✅ `RecordFormPage.test.tsx` ("FE-C-10": hızlı yazmada tek istek; geç dönen eski cevap: "eski değerlendirme en son dönse de…") |
| FE-C-11 | MatchBoard | Önce kural 3/4, sonra 45 puanı geçen en iyi boş aday kutuya tiksiz yazılır. Tahmin kesik çerçevelidir; tiklenince tahmin işareti kalkar. İlk elle seçim tahminin yerine geçer; ad/kod/kredi/AKTS değişince eski tahmin silinir. Kural 1 kutuda ve önerilerde geçerlidir; kilitli/Word kaydı değişmez | `MatchBoard.test`, `RecordFormPage.test`, `sourceCourses.test`, `matchSuggest.test` |
| FE-C-12 | MatchBoard | Elle boşaltılan veya seçilen ders, ad/not değişse de yeniden doldurulmaz | `MatchBoard.test` |
| FE-C-13 | MatchBoard | Kural 5b: içeriksiz ve adı eşleşmeyen Yalova dersinin yanında kırmızı ünlem | ✅ `71cf44b` MatchBoard.test, test sitesinde listede ve seçilen dersin etiketinde |
| FE-C-14 | MatchBoard | Kural 3/4, tahmin ve elle seçimle dolan yeni satır tiksiz gelir; tiki komisyon koyar. Olumlu öneri tik koyamaz; olumsuz öneri yalnız dokunulmamış tiki kaldırır, tahmine dokunmaz. Komisyonun tik kararı ve kayıtlı karar korunur | 3.3 | `MatchBoard.test`, `RecordFormPage.test`, `records.test`, `sourceCourses.test` |
| FE-C-14a | MatchBoard | Çoğa-bir/bire-çok ders ekleme mevcut tiki korur; satır birleştirmede yalnız tüm satırlar tikliyse tik korunur, farklı kararlarda tiksiz olur | 3.3 | `matchRows.test` |
| FE-C-15 | MatchBoard | Uyarı ve eksik bilgi farklı görünür (uyarı engellemez, eksik bilgi engeller) | ✅ `00d9204` MatchBoard.test |
| FE-C-16 | Not tabloları | Kaydetmeden başka tabloya geçince "Değişiklikler kaybolacak" uyarısı | İstek 5 | ✅ (GT-17, GT-18); `f2ef1ce` menüden başka sayfaya, geri tuşu, Çıkış yap'ta da soruluyor (A9), bütün ekranlarda · `unsaved.test`, `GradeTablesPage.test`; test sitesinde: not tablosu, kayıt formu (boş formda sormuyor, kaydedince sormadan kaydın adresine geçiyor) |
| FE-C-33 | Bütün ekranlar | Hata varken Kaydet / Güncelle'ye basınca hiçbir şey gönderilmez; üstte hataların listesi çıkar, maddeye basınca o kutuya gidilir | 0.5 | ✅ `170757a` · `ErrorSummary.test`, sayfa testleri; test sitesinde: aktif yıl "2026.5", yeni formda boş alanlar + eksi kredi (7 madde, tıklayınca kredi kutusuna gidildi, kayıt oluşmadı) |
| FE-C-17 | Not tabloları | Aralık kutusuna harf yazılamaz | İstek 5 | ✅ anında kırmızı uyarı, kaydedilmez (GT-15) |
| FE-C-18 | Ders planları | `bsm` yazınca `BSM` olur | İstek 3 | ✅ (DP-03) |
| FE-C-19 | Ders planları | 1. sınıf planına ders eklerken sadece 1–2. dönem seçilebilir | İstek 3 | ✅ (DP-05, DP-06) |
| FE-C-20 | Ders planları | Aynı plan + aynı dönemde aynı kod: tablonun üstünde uyarı, Güncelle çalışır (S9 kararı) | İstek 3 | ✅ |
| FE-C-21 | Aktif yıl | 2026 girilince "2026-2027" görünür; sınıf → başlama yılı → plan tablosu doğru | Ayrıntı: AY-09…AY-19 | ✅ |
| FE-C-22 | Kayıt listesi | Başlığa tıklayınca sıralama, çift tıklayınca açma, iptal edilenler varsayılan gizli | ✅ `RecordsPage.test.tsx` (Ad-Soyad sıralama ve ters çevirme; "FE-C-22" çift tıklama ve iptal edilenler) |
| FE-C-23 | Büyük kayıt | 200 dersli kayıt açılınca sayfa donmaz | `c4ddaf8` düzeltmesinin regression testi | ✅ `RecordFormPage.test.tsx` ("FE-C-23", 200 ders, zaman sınırı 30 sn) |
| FE-C-25 | Üst çubuk | "İntibak Sistemi" yazısı ana sayfaya (İntibak Kayıtları) götürür | 4.1 | ✅ `dad528b` Layout.test; test sitesinde |
| FE-C-26 | Sol menü | ☰ geniş ekranda menüyü gizler / gösterir, tercih sayfa yenilenince de kalır | 4.1 | ✅ `dad528b` Layout.test |
| FE-C-27 | Sol menü | 900 px altında menü kapalı başlar, sayfanın üstünde açılır, sayfa seçilince kapanır (A4); Kullanıcılar tablosu 700 px'te yana kaymaz (A8) | 4.1 | ✅ `dad528b` Layout.test; test sitesinde 375 px ve 700 px (taşma 51 → 0 px) |
| FE-C-28 | Bütün listeler | Başka bir üyenin eklediği / sildiği kayıt türü, açık sayfada yenilemeden görünür (pencereye dönünce hemen, yoksa en geç 30 sn) | 4.2 | ✅ `d1c3f3e` test sitesinde: eklenen tür pencereye dönünce geldi, silinen tür 13 sn sonra kendiliğinden gitti · `autoRefresh.test.tsx` |
| FE-C-29 | Not tablosu / plan | Kaydedilmemiş değişiklik varken yenileme ekrandaki tabloyu değiştirmez, sadece listeyi yeniler | 4.2 | ✅ `d1c3f3e` `GradeTablesPage.test`; test sitesinde "91-100" yazılıyken pencereye dönüldü, yazılan kaldı, sadece liste istendi |
| FE-C-30 | Not tablosu | Kaydedilmemiş değişiklik yokken başka üyenin değiştirdiği tablo yenilemeden görünür | 4.2 | ✅ `d1c3f3e` `GradeTablesPage.test` |
| FE-C-31 | Kayıt formu | Kaydet'e hızlıca iki kez basılınca istek bir kez gider (yeni kayıt iki kez oluşmaz); Word, iptal, Ekle (kayıt türü), Oluştur (not tablosu), Yükle (plan) da aynı | 4.3 | ✅ `9f4bc02` `busy.test`; test sitesinde iki tıklamada tek istek |
| FE-C-32 | Kayıt formu | Kaydetme / iptal sonucu (başarı ya da hata) Kaydet düğmesinin hemen altında görünür; sayfanın en üstünde, görünmeyen yerde kalmaz | 4.3 | ✅ `c50b8ea` test sitesinde |
| FE-C-24 | MatchBoard | Aynı Yalova dersi ikinci bir derse seçilince iki ders tek satırda birleşir (çoğa-bir); "Satırdan ayır" ayırır; kayıt yeniden açılınca birleşik satır yerinde | 3.1 | ✅ `71cf44b` MatchBoard.test; test sitesinde Programming I + Programming Lab → BSM151, ayrılıp yeniden birleşti, kaydedildi |

**Planda numarası olmayan ek ekran testleri** (pull request ile geldi, 8 Aralık; yukarıdaki FE-C satırlarına bağlı değil):

| Dosya | Ekran |
|---|---|
| `frontend/src/curriculum/ContentImportDialog.test.tsx` | Ders içeriği içe aktarma penceresi |
| `frontend/src/pages/TransferTypesPage.test.tsx` | Kayıt Türleri sayfası |
| `frontend/src/records/ContentComparison.test.tsx` | İçerik karşılaştırma |
| `frontend/src/records/GradeTablePreview.test.tsx` | Öğrenci not tablosu önizlemesi |
| `frontend/src/records/RecordDocuments.test.tsx` | Kayıt belgeleri (transkript, içerik) |

### 9.3 API mock'u

Component testlerinde backend çağrılarını taklit etmek için iki yol var: `vi.mock('../api/client')` (bugün
kullanılan) ya da **MSW** (Mock Service Worker), ki ağ seviyesinde taklit eder ve `client.ts`'in kendisi de test
edilmiş olur. Khorikov'a göre frontend için backend **unmanaged dependency**'dir (frontend'in kontrolünde değil), yani
burada mock kullanmak doğru.

---

## 10. End-to-end (E2E) testler

Araç: **Playwright** (`frontend/e2e/` klasörü). Açık test sitesine (5176 / 8081, `intibak_sistemi_test`) karşı
çalışır; gerçek siteye (5173 / 8080) karşı çalıştırılamaz. Test hesabının parolası `E2E_PASSWORD` ortam değişkeniyle
verilir, sonra `npm run e2e`. GitHub CI'da çalışmaz (orada açık site yok). Az sayıda, en değerli akışlar:

| ID | Senaryo | Kontrol |
|---|---|---|
| E2E-01 | İlk kurulum: 4 rolün ilk girişi, şifre belirleme, görünen ad değiştirme | Her rol giriş yapabiliyor |
| E2E-02 | Ayarlar: aktif yılı 2026 yap, 3 plan Excel'ini ve içerik DOCX'lerini yükle | Plan ekranında dersler ve konular var |
| E2E-03 | **Ana akış:** yeni kayıt (geçerli sahte TC) → öğrencinin 10 dersini gir → kural 3/4 ile dolan dersleri ve kesik çerçeveli tahminleri incele → bir dersi elle içerikle eşleştir → onay → "Kaydet ve Word'e aktar" | Durum "Word'e aktarıldı", indirilen `.docx` var (içeriği Bölüm 11'deki test kontrol eder) | ✅ `main-flow.spec.ts`: bir ders, elle eşleştirme (10 ders kapsamı yok). 5 Aralık'ta test sitesinde çalıştırıldı, geçti |
| E2E-04 | E2E-03'teki kaydı aç, bir notu değiştir, kaydet | Durum "Değiştiriliyor", sınıf önerisi güncel | 🔶 9 Aralık yazıldı (`e2e/record-edit.spec.ts`); test sitesinde parolayla henüz çalıştırılmadı |
| E2E-05 | İptal → listede görünmez → "İptal edilenleri göster" → geri al | Eski durumuna döner | 🔶 `main-flow.spec.ts` iptal ve "İptal edilenleri göster"; geri al ekran testinde (`RecordFormPage.test`) · geri al: `e2e/record-edit.spec.ts` (listeden ve formdan), 9 Aralık yazıldı, henüz çalıştırılmadı |
| E2E-06 | Transkript ve içerik belgesi yükle → "Belgede bul" | Karşı dersin içeriği kutuya gelir | 🔶 9 Aralık yazıldı (`e2e/documents-session.spec.ts`); test sitesinde parolayla henüz çalıştırılmadı |
| E2E-07 | İki tarayıcı sekmesi, iki farklı rol, aynı kayıt (CC-01'in kullanıcı gözünden hali) | Kayıp değişiklik olmamalı | ✅ `4cf60ad` CC-01 ile aynı: iki oturum, aynı kayıt; ikinci kaydedene uyarı, kayıp yok. Uyarı Kaydet düğmesinin altında çıkar (`c50b8ea`) |
| E2E-08 | Oturum açıkken backend yeniden başlatılır | Sonraki işlemde giriş ekranına düşer, sessizce veri kaybı olmaz | ✅ `36089a2` Oturum düşünce giriş ekranına atılmaz: sayfanın üstünde yeniden giriş penceresi açılır, formda yazılanlar kalır; giriş yapınca kaydedilir. Sunucu kapalıyken "Sunucuya ulaşılamıyor…" uyarısı. Test sitesinde backend durdurulup yeniden başlatılarak denendi · `SessionLostDialog.test`, `AuthProvider.test`, `client.test` |
| E2E-09 | Çıkış → geri tuşu | Korumalı sayfa açılmaz | 🔶 9 Aralık yazıldı (`e2e/documents-session.spec.ts`); test sitesinde parolayla henüz çalıştırılmadı |

Tarayıcılar: Chrome ve Edge (üniversitede büyük ihtimalle bunlar), isteğe bağlı Firefox. Playwright'ın `trace` ve
ekran görüntüsü özelliği fail eden testi sunumda göstermek için de işe yarar.

---

## 11. Word çıktısı testleri

Resmi belge olduğu için (risk R3) iki katmanlı test:

**Otomatik** (`RecordWordServiceTest`, `WordFormExporterTest` genişletilir): üretilen `.docx` Apache POI ile açılır ve
hücreler okunur.

| ID | Kontrol | Durum |
|---|---|---|
| W-01 | Hiç `{{...}}` etiketi kalmamış | ✅ (kontrol et) |
| W-02 | Hiç sarı/kırmızı vurgu kalmamış | ✅ (kontrol et) |
| W-03 | Sadece **sayılan** satırlar var; sayılmayan satır yok | ✅ `RecordWordOutputTest` |
| W-04 | Çoğa-bir satırda Yalova hücreleri dikey birleştirilmiş | ✅ (kontrol et) |
| W-05 | 0 sayılan ders | Tablo boş ama belge bozulmuyor | ✅ `WordFormExporterTest` |
| W-06 | 1 sayılan ders | ✅ `WordFormExporterTest` |
| W-07 | 60 sayılan ders (şablonda 5 örnek satır var) | Satırlar çoğaltılmış, sayfa taşınca başlık tekrarı | 🔶 `WordFormExporterTest`: 60 satır sırasıyla. Bulgu: şablonda tekrarlanan başlık yok, sayfa taşınca sütun başlıkları tekrar etmiyor (A17) |
| W-08 | Ad-soyad 200 karakter | Hücre taşıyor mu (görsel, elle bak) | ⬜ |
| W-09 | Türkçe harfler (ĞÜŞİÖÇ ğüşıöç) | Bozulmadan | ✅ `WordFormExporterTest` |
| W-10 | İmza adları = Word alındığı andaki görünen adlar; sonra ad değişse eski arşiv dosyası değişmez | ✅ `RecordWordOutputTest` |
| W-11 | Eğitim yılı = kaydın kendi yılı (aktif yıl değil) | ✅ `RecordWordOutputTest` |
| W-12 | Yalova yarıyılı ve T/U plandan geliyor | ✅ `RecordWordOutputTest` (gerçek veritabanındaki plandan) |

**Golden file testi:** bilinen bir test kaydından üretilen Word'ün metin içeriği (tablo hücreleri sırayla) bir kez
elle doğrulanıp `src/test/resources/golden/` altına konur. Sonraki her çalıştırmada üretilen metin bununla
karşılaştırılır. Şablon ya da kod istemeden değişirse test fail eder.

**Elle kontrol listesi** (her sürüm öncesi, Word'de aç): sayfa düzeni, yazı tipi, imza bloğu, "KARŞILIK SAYILACAK
DERSLER" başlığı, kayıt türü satırı (❓ şablonda sabit kaldı, açık soru).

---

## 12. Non-functional testler

### 12.1 Performans

| ID | Senaryo | Ölçüt (öneri) | Araç |
|---|---|---|---|
| NF-01 | 200 dersli, 100 satırlı kayıtta `/api/records/evaluate` | < 300 ms | JUnit içinde süre ölçümü ya da k6 · ✅ `PerformanceTest`: 9 Aralık ölçümü ortanca 30 ms |
| NF-02 | Aynı kayıtta form yazarken | Tuş gecikmesi hissedilmez | Elle + Chrome Performance sekmesi |
| NF-03 | 30 MB PDF yükleme ve "Belgede bul" | < 10 sn, bellek taşmaz | Elle · ✅ `PerformanceTest`: 500 sayfalık dolu içerik PDF'i (1,7 MB) yükleme 0,1 sn + "Belgede bul" 1,7 sn. Not: sayfa başına ~100 KB yazı sıkıştırılmış 29 MB'lık yapay PDF'te okuma ~47 sn sürdü (PDFBox metin okuması); gerçek belgelerde bu yoğunluk yok, testte tutulmadı |
| NF-04 | 1000 satırlık Excel içe aktarma | < 5 sn | JUnit · ✅ `PerformanceTest`: 1,1 sn |
| NF-05 | Kayıt listesi, 1000 kayıt | Liste < 1 sn (`statusCounts` `findAll()` ile hepsini belleğe alıyor) | Testcontainers + seed · ✅ `PerformanceTest`: liste ortanca 36–52 ms, durum sayımı 3–5 ms (B12 düzeldi) |
| NF-06 | N+1 sorgu | Kayıt açılırken atılan SQL sayısı ders sayısıyla artmamalı (`show-sql` çıktısında say) | Integration test + Hibernate statistics · ✅ `PerformanceTest`: 5 dersli kayıtta 9, 100 dersli kayıtta 13 SQL; ders başına sorgu yok (artış toplu okuma partilerinden; test "en fazla 6 fazla" diye sınar) |

4 kullanıcılı bir sistemde yük (load) testi gerekmez; asıl konu tek isteğin büyük veriyle hızı.

### 12.2 Güvenilirlik

- Veritabanı kapalıyken uygulama açılışı ve `/api/health` cevabı.
- Docker yeniden başlatılınca veri kalıyor mu (volume).
- Sunum günü için: veritabanı yedeği alma ve geri yükleme (`pg_dump` / `pg_restore`) bir kez denenmiş olmalı.

### 12.3 Usability (komisyonla, Q3)

- Bir komisyon üyesinden gerçek (karartılmış) bir transkriptle formu **kendisinin** doldurması istenir; geliştirici
  sadece izler ve not alır (think-aloud). Nerede takıldı, kaç dakika sürdü, elle yapılan işe göre fark ne?
- 25 Kasım raporundaki gibi her denemeyi `raporlar/` altına yaz.

### 12.4 Accessibility ve uyumluluk

- `@axe-core/playwright` ile her sayfada otomatik tarama: etiketsiz input, düşük kontrast.
- Bütün form sadece klavyeyle (Tab, Enter, ok tuşları) doldurulabiliyor mu.
- Ekran çözünürlüğü: 1366×768 laptop ekranında iki sütunlu karşılaştırma okunuyor mu.

---

## 13. Static testing (review) ve bulunan sorunlar

CTFL Bölüm 3: kodu çalıştırmadan, belge ve kod okuyarak hata bulma. Bu plan yazılırken kod ve dokümanlar review
edildi; bulunanlar:

### 13.1 Kod review bulguları

| # | Bulgu | Nerede | Ciddiyet | Test ID |
|---|---|---|---|---|
| B1 | İki kullanıcının aynı anda düzenlemesinde lost update (`@Version` yok) | `IntibakRecord` | Yüksek | CC-01 |
| B2 | ~~Kayıt tarihi için ileri tarih kontrolü yok~~ Düzeltildi (`03ec3cf`, `7348395`) | `RecordService.validate`, `RecordFormPage` | Orta (istek listesinde) | DT-02, FE-C-06 |
| B3 | ~~Not tablosunda 0–100'ün eksiksiz kapsanması kontrol edilmiyor~~ Düzeltildi (`59ddf42`) | `GradeTableService.checkCoverage` | Orta (istek listesinde) | GT-05 |
| B4 | Giderildi (8 Aralık): öğrenci not tablosunda aralık çakışması uyarı veriyor | `RecordService.gradeScale` | Orta | SC-15 |
| B5 | ~~Bozuk JSON / geçersiz tarih için Türkçe hata mesajı yok~~ Düzeltildi (`733ec30`) | `ApiExceptionHandler` | Düşük | NUM-09, DT-05 |
| B6 | Giderildi (8 Aralık): giriş denemesi bilgisayar + rol başına sınırlı | `LoginService` | Orta (canlıya çıkınca yüksek) | SEC-02 |
| B7 | ~~Roma rakamı tablosu IV'te bitiyor (V, VI tanınmıyor)~~ Düzeltildi: I–X tanınıyor (`MatchRulesTest.namesThatAreTheSame`) | `MatchCalculator.ROMAN` | Düşük | NM-06 |
| B8 | ASCII yazılmış "Turk Dili", "Ataturk" ortak ders sayılmıyor | `COMMON_COURSE_WORDS`, `normalizeName` | Düşük-orta | NM-08, NM-09 |
| B9 | Boşluktaki puan her zaman yukarı gidiyor (89.01 → AA) | `MatchCalculator.convert` | ❓ Kural sorusu | PT1-05 |
| B10 | BL, YT, M, YZ, BZ notları sistemde yok | `YalovaGrade`, V3 CHECK | ❓ İstek listesinde | GT-09 |
| B11 | Aynı kayda aynı anda iki Word → sürüm çakışması ihtimali | `RecordWordService` | Düşük | CC-03 |
| B12 | ~~`statusCounts` bütün kayıtları belleğe alıyor~~ Düzeltildi: veritabanında `GROUP BY` ile sayılıyor (`IntibakRecordRepository.countByStatus`; IT-15 gerçek veritabanıyla sınıyor) | `RecordService.statusCounts` | Düşük (az kayıt) | NF-05 |

> Bunlar "kesin hata" değil, test yazılınca doğrulanacak şüpheler. Her biri için önce testi yaz (kırmızı görsün),
> sonra düzelt (yeşil). Bu, TDD'nin "red → green" adımıdır ve tezde "test ile bulunan hata" olarak anlatılabilir.

### 13.2 Gereksinim review'u: çelişkiler

| # | Çelişki | Kaynaklar | Durum |
|---|---|---|---|
| Ç1 | Kural 2b (hazırlık şartı) ↔ "hazırlık alanı kaldırılsın" | `eslestirme-kurallari.md` ↔ istek 2 | ✅ Kural 2b kaldırıldı (`0022f81`, `0679fce`) |
| Ç2 | Kural 6 "kredi kuralı uygulanmaz" ↔ "%60–70 karşılamıyorsa eşleşme engellensin" | ↔ istek 4 | Geçici karar: kredi yarısının altındaysa kırmızı; kesin oran açık (S1) |
| Ç3 | Kural 8 "her şey öneri, komisyon değiştirebilir" ↔ "uyumsuz dersin eşleşmesine izin verilmeyecek" | ↔ istek 4 | ✅ Karar (S2): engellenmez; satır kırmızı olur, uyarı verilir, karar komisyonda |
| Ç4 | Formda plan/yıl seçimi var ↔ "sadece sınıf seçilsin, plan otomatik" | ↔ istek 2 | ✅ 2.5: yıl ve plan seçimi kalktı, plan sınıftan gelir (`2b63397`) |
| Ç5 | "Bölümün eğitim dili" alanı ↔ "Word'de karşılığı olmayan alanlar çıkarılsın" | ↔ istek 2 | ✅ Alan formdan kalktı (`0679fce`) |
| Ç6 | Geçiş türleri sabit (enum + DB CHECK) ↔ "Ayarlar'dan dinamik eklensin" | V5 ↔ istek 2 | ✅ Karar (S11): türler Ayarlar'dan eklenir (1.5) |
| Ç7 | DGS = 5. dönem kesin değil | `eslestirme-kurallari.md` Teyit | Açık soru |
| Ç8 | Kayıt tarihi zorunlu mu? (istek: "tüm alanlar zorunlu") | DT-06 | ✅ Karar (S12): zorunlu |

Bu çelişkiler çözülmeden ilgili test case'lerin **beklenen sonucu** yazılamaz. CTFL'de buna "test basis'in test
edilebilir olmaması" denir; static testing'in en büyük faydası tam olarak bunu erken yakalamaktır.

---

## 14. Acceptance testleri

Crispin & Gregory ve CTFL 4.5 (collaboration-based test approaches, ATDD): acceptance kriterleri müşteriyle (burada
komisyon) birlikte yazılır. Biçim: **Given / When / Then**.

**AC-01: TC doğrulama**
- *Given* yeni intibak formu açık
- *When* TC kutusuna `99999999999` yazılır
- *Then* kutu anında kırmızı olur, "TC Kimlik No geçersiz" yazar ve kayıt kaydedilemez

**AC-02: İleri tarih**
- *Given* yeni intibak formu açık
- *When* kayıt tarihi olarak bugünden sonraki bir gün seçilmeye çalışılır
- *Then* tarih seçicide o gün seçilemez; elle yazılırsa kutu kırmızı olur

**AC-03: DGS varsayılan sınıf**
- *Given* yeni form
- *When* geçiş türü "DGS" seçilir
- *Then* sınıf alanı kendiliğinden "3. Sınıf / 5. Dönem" olur ve altta "Öğrenci 20XX-20XX ders planına tabi olacaktır"
  salt okunur yazısı çıkar
- ✅ `2b63397` test sitesinde ve `placement.test.ts` (`defaultChoice`). Diğer türlerde varsayılan 1. sınıf
  1. dönem. Seçilen sınıf öneriden farklıysa kutu ve Yerleşim bölümü kırmızı yazar, "Önerilen sınıfı seç" düğmesi çıkar;
  kayıt engellenmez (S3, `e8608eb`)

**AC-04: Canlı toplam**
- *Given* 3 sayılan dersli bir kayıt, toplam 28 kredi, öneri 1. sınıf
- *When* 3 kredilik bir ders daha eşleştirilip sayılır
- *Then* sayfanın **üstündeki** panelde toplam 31 olur ve öneri "2. sınıf / 3. dönem"e döner, sayfa yenilenmez
- **Sonuç:** ✅ `0ed3407`. Panel formun en üstünde ve sayfa kaydırılınca da görünüyor; değerler sunucudan geliyor ve
  her değişiklikte yenileniyor (kredi 0 → 4 denendi). Sınıf seçimi 2. sınıf yapılınca panel kırmızı oldu, "Önerilen
  sınıfı seç" 1. sınıfa döndürdü. 28 → 31 kredi geçişi (öneri 1. sınıftan 2. sınıf 3. döneme) birim testiyle sınandı
  (`00d9204`, `MatchRulesTest.addingACourseMovesToSecondClass`). Sonraki değişiklik: panel artık sayfayla birlikte
  kayar (formun üstüne binmiyor); yanında ayrı bir "Onay ve kayıt" kutusu var (onay kutusu, Kaydet, Word'e aktar).

**AC-05: Yalova dersi seçme (autocomplete)**
- *Given* eşleştirme satırı açık
- *When* Yalova dersi kutusuna `BSM3` yazılır
- *Then* kutuya tıklanınca en üstte "Önerilen" altında 20 puanı geçen en iyi üç aday numaralı görünür. Ardından tam plan, ilk öğrenci dersinin yarıyılı Nden başlayarak N, N+1 ... son, 1 ... N-1, yarıyılsız sırasıyla görünür. Aynı yarıyılda plan sırası korunur; boş/geçersiz öğrenci yarıyılında düz plan sırası kullanılır. Başlıklar "3. yarıyıl" ve "Diğer" biçimindedir. `BSM3` yazınca öneri grubu gizlenir; kod/ad araması yalnız tam planı aynı sırayı koruyarak daraltır. Türkçe öğrenci dersine İngilizce aday önerilmez; tam planda İngilizce dersler gizlenmez.
- **Kontrol:** `MatchBoard.test.tsx` yarıyıl gruplarını, tam planı ve aramada sıranın korunmasını; `matchRows.test.ts` saf sıralama fonksiyonunu ve `ata`, `ATA`, `işl`, `İŞL`, `bsm2` aramalarını doğrular. Bu değişiklikte tarayıcı testi çalıştırılmadı.

**AC-06: Not tablosu kapsama**
- *Given* Ayarlar > Not tabloları, yeni tablo
- *When* aralıklar 0–39 ve 41–100 girilip kaydedilir
- *Then* "40 puan hiçbir nota karşılık gelmiyor" uyarısı çıkar ve kaydedilmez (✅ GT-05, GT-16)

**AC-07: Kaydedilmemiş değişiklik**
- *Given* bir not tablosunda bir hücre değiştirilmiş, kaydedilmemiş
- *When* başka bir tabloya geçilmek istenir
- *Then* "Değişiklikler kaybolacak, emin misiniz?" sorulur

İstek listesindeki her madde için bir AC yazılıp isteğin sahibiyle doğrulanır ("kastedilen bu mu?"). Onaylanan AC'ler E2E
ya da component testine çevrilir.

---

## 15. Regression ve CI

CI kuruldu (`e6afc03`): `.github/workflows/ci.yml` her push'ta (`main` ve `feature/**`) ve pull request'te şunları
çalıştırır. Backend ve frontend iki ayrı iş olarak aynı anda çalışır; aynı dala art arda push edilirse eski çalışma
durdurulur. Backend testi düşerse ayrıntılı raporlar 7 gün indirilebilir kalır.

| Adım | Komut | Ne yapar |
|---|---|---|
| 1 | `./mvnw -B test` (backend klasöründe) | Backend unit + integration testleri. `-B` (batch mode): renkli/etkileşimli çıktıyı kapatır, CI log'u okunur olur. Testcontainers için GitHub'ın Ubuntu makinesinde Docker zaten var |
| 2 | `npm ci` (frontend) | `package-lock.json`'daki **birebir** sürümleri kurar (`npm install` sürümü güncelleyebilir; CI'da istenmez) |
| 3 | `npm run lint` | ESLint |
| 4 | `npx tsc -b --noEmit` | TypeScript tip kontrolü. `--noEmit`: dosya üretmez, sadece kontrol eder |
| 5 | `npm test` | Vitest |
| 6 | `npm run build` | Üretim derlemesi kırılıyor mu |
| 7 (sonra) | Playwright E2E | Sadece `main`'e merge öncesi, yavaş olduğu için |

**Regression kuralı:** bulunan her hata için önce o hatayı yeniden üreten bir test yazılır, sonra düzeltilir. Test
kalıcı kalır; hata geri gelirse CI kırmızı olur. Son commit'lerden bunun için aday testler:

- `c4ddaf8` büyük kayıt açılınca sayfa kilitleniyordu → FE-C-23
- `a81a292` yazarken form takılıyordu → FE-C-10
- `1b4495d` karşı ders sıra numarasıyla bağlıydı, kayıyordu → IT-02

**Dil ayarı:** GitHub'ın makinesinin dili İngilizce. CI'ın ilk çalışmasında Word okuma testi düştü: "büyük harf"
biçimli yazıyı okuyan kütüphane (POI) bilgisayarın diliyle büyütüyordu, "Öğrenci" → "ÖĞRENCI" oldu. Test
(`f496f0a`) ve ders içeriği okuma (`ba7ab3f`) Türkçe okuyacak şekilde düzeltildi. Yerelde aynı durumu denemek için:
`./mvnw test -DargLine="-Duser.language=en -Duser.country=US"` (222 test geçiyor).

---

## 16. Test verisi ve KVKK

| Veri | Nereden | Kural |
|---|---|---|
| TC | Algoritmayla üretilmiş sahte numaralar (`10000000146`, `11111111110`, `12345678950`) | Gerçek TC **asla** test dosyasına, fixture'a, ekran görüntüsüne girmez |
| Ad-soyad | "Deneme Öğrenci", "Test Öğrenci Ğüşiöç" | |
| Transkript | 25 Kasım'da kullanılan karartılmış transkript | Repoya konmaz; testte sadece içinden elle çıkarılmış ders listesi (JSON) kullanılır |
| Ders planları | `docs/ders-planlari/*.xlsx` | Kamuya açık bilgi, repoda kalabilir |
| Ders içerikleri | `docs/ders-icerikleri/*.docx` | Kamuya açık, repoda kalabilir |
| PT tabloları | V3 / V7 seed | |
| Bilinen ders çiftleri | Komisyonun geçmişte verdiği kararlar (eşdeğer / değil) | Hem acceptance testi hem ileride embedding eşiği kalibrasyonu için |

Test verisini her test kendi oluşturur (Khorikov: testler birbirinden bağımsız, sıraları değişince sonuç değişmez).
Integration testlerinde her test kendi kaydını açar; ortak "hazır veri" yalnızca seed tablolarıdır.

---

## 17. Defect raporu şablonu

CTFL 5.5'teki alanlarla. GitHub Issue olarak açılabilir.

```markdown
**ID:** BUG-001
**Başlık:** Kısa ve net: "İleri tarihli kayıt tarihi kabul ediliyor"
**Tarih / bulan:** 2026-11-28 / geliştirici
**Ortam:** dal feature/icerik-karsilastirma, commit c4ddaf8, Chrome 1xx, Windows 11
**İlgili test / gereksinim:** DT-02, istek 2
**Adımlar:**
1. Yeni intibak formu aç
2. Kayıt tarihine 01.01.2030 yaz
3. Onay kutusunu işaretle, Kaydet
**Beklenen:** Kayıt tarihi kutusu kırmızı, kayıt yapılmaz
**Gerçekleşen:** Kayıt 2030 tarihiyle kaydedildi
**Severity (etki):** Orta · **Priority (aciliyet):** Yüksek (istek listesinde)
**Kanıt:** ekran görüntüsü, API cevabı
**Durum:** Açık / Düzeltildi (commit) / Doğrulandı
```

Severity ile priority farklı şeyler: severity hatanın **etkisi**, priority ne kadar **acil** düzeltileceği. Örneğin
Word'deki bir yazım hatası severity düşük ama sunumdan önceki gün priority yüksek olabilir.

---

## 18. Uygulama sırası

Risk ve maliyete göre önerilen sıra. Her adım ayrı commit (`test: ...`).

| Sıra | İş | Neden önce |
|---|---|---|
| 1 | Bölüm 13.2'deki çelişkileri netleştir | Beklenen sonuçlar ancak bundan sonra yazılabilir |
| 2 | `MatchCalculator` için parameterized BVA testleri: PL-*, PT1-*, PT2-*, CB-*, DT (decision table) | En yüksek risk, en ucuz test, mock yok |
| 3 | `TcNo` ve uzunluk/sayı sınır testleri (4.1, 4.5) | İstek listesinde doğrudan "belgelensin" denen kısım |
| 4 | JaCoCo ekle, coverage raporuna bak, eksik dalları kapat | Neyin eksik olduğunu görmek için |
| 5 | Testcontainers + DB-01…DB-08, IT-01…IT-06 | Flyway ve V17/V19 hiç gerçek DB'de test edilmedi |
| 6 | CC-01 (lost update) testini yaz → kırmızı → `@Version` ile düzelt | Gerçek bir hata, tezde anlatılabilir |
| 7 | API ve güvenlik testleri (Bölüm 7, 8) | |
| 8 | GitHub Actions CI | Bundan sonra her push'ta hepsi koşar |
| 9 | İstek maddeleri geliştirilirken her biri için önce component testi (Bölüm 9.2) | TDD |
| 10 | Playwright E2E ana akış (E2E-03) + Word golden file | Sunumdan önce |
| 11 | PIT mutation testi `MatchCalculator` üzerinde | En son, testlerin kalitesini ölçmek için |

### Çalıştırma komutları (bugünkü hali)

```powershell
cd C:\projeler\intibak-sistemi\backend
.\mvnw.cmd test
```
Backend'in bütün testlerini çalıştırır. Sonuç terminalde `Tests run: 91, Failures: 0, Errors: 0` gibi bir satırla
biter. Fail eden testin ayrıntısı `backend\target\surefire-reports\` klasöründe.

```powershell
cd C:\projeler\intibak-sistemi\frontend
npm.cmd test
```
Vitest ile frontend testlerini bir kez çalıştırır (`package.json`'daki `"test": "vitest run"`). `npm.cmd` yazılıyor,
çünkü Windows PowerShell'de `npm` bazen script çalıştırma izni yüzünden açılmıyor; `.cmd` sürümü bu sorunu yaşamaz.

```powershell
npm.cmd run lint
```
ESLint ile frontend kodunu tarar: kullanılmayan değişken, React hook kuralları gibi hataları test çalıştırmadan bulur
(static testing).

---

*Bu belge her test yazıldıkça güncellenir: "⬜ Yazılacak" → "✅ Var", bulgular düzeltildikçe "❗" → commit hash.*
