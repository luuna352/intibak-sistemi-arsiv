# Test kalite analizi

**Tarih:** 1 Aralık 2026 · **Dal:** `feature/requirements-update` · **Kod:** `6631b1f`

Amaç test sayısını artırmak değil, mevcut testlerin gerçekten güvenilir olup olmadığını görmek: neyi sınıyorlar, neyi
sınar gibi görünüp sınamıyorlar, hangi önemli kural hiç sınanmıyor. Bu analiz sırasında hiçbir kod ya da test
değiştirilmedi. Ölçüm araçları (JaCoCo, Vitest coverage, PIT) proje dosyalarına eklenmeden, bir kez çalıştırıldı.

## 1. Özet

- **Bütün testler geçiyor:** backend 222, frontend 175. Hiçbir test atlanmıyor; assert'siz (hiçbir şeyi kontrol
  etmeyen) test yok.
- **Kapsam:**
  - Backend: satır %90,8, dal (branch) %80,4.
  - Frontend: satır %58,2, dal %53,5.
- **Eşleştirme kuralları çok iyi sınanıyor.** `MatchCalculator`'da satır %100, dal %96. Mutation testinde
  yapılan 124 değişikliğin 119'u yakalandı (%96).
- **Büyük açıklar**, yani testlerin olduğu ama gerçek hatayı göremeyeceği yerler:
  1. **Kaydı dersleri ve eşleştirmeleriyle gerçek veritabanına yazan test yok.** Bu yol sadece mock'larla
     sınanıyor: kaydetme "verdiğini geri döndüren" sahte bir veritabanıyla yapılıyor.
  2. **Ekran testleri sunucunun cevabını elle yazılmış JSON'la taklit ediyor.** Sunucuda bir alanın adı
     değişirse iki taraftaki testler de geçer, uygulama ise bozulur.
  3. **En önemli ekran test edilmiyor:** intibak formu (`RecordFormPage`) ve kayıt listesi (`RecordsPage`) %0. İçlerindeki
     hesaplar ayrı dosyalarda %100'e yakın sınanıyor; ekranın bunları doğru bağladığı sınanmıyor.
  4. **API katmanı zayıf:** kayıt, plan, belge ve içerik controller'ları %11–33.
- **Tekrar:** eşleştirme kurallarında 6 test, başka bir dosyadaki testle aynı kuralı sınıyor. Zararsız
  (milisaniyeler) ama kural değişince iki yerde güncellemek gerekiyor.

## 2. Testlerin sınıflandırması

### Backend (222 çalıştırma, 22 dosya, 165 test metodu; parametreli testler açılınca 222)

| Tür | Sayı | Dosyalar | Gerçek olan | Sahte (mock) olan |
|---|---|---|---|---|
| Unit, saf | 109 | `MatchRulesTest` (79), `MatchCalculatorTest` (15), `PlanExcelTest` (7), `ContentDocumentTest` (5), `WordFormExporterTest` (3) | Her şey; dosyalar gerçek Excel / Word / PDF | Yok |
| Unit, mock'lu servis | 82 | `RecordServiceTest` (23), `CurriculumServiceTest` (11), `GradeTableServiceTest` (11), `RecordDocumentServiceTest` (10), `TransferTypeServiceTest` (7), `LoginServiceTest` (6), `RecordWordServiceTest` (5), `ActiveYearServiceTest` (5), `UserServiceTest` (4) | Servisteki kurallar | Repository'ler, diğer servisler |
| Web katmanı (`@WebMvcTest`) | 20 | `ActiveYearControllerTest` (8), `AuthFlowTest` (6), `ApiErrorsTest` (5), `HealthControllerTest` (1) | HTTP, JSON, güvenlik, hata mesajı | Servisler |
| Integration (gerçek PostgreSQL) | 11 | `SchemaMigrationTest` (8), `RecordConcurrencyTest` (3) | Spring, veritabanı, migration'lar, kısıtlar | Yok |

### Frontend (175 test, 30 dosya)

| Tür | Sayı | Dosyalar |
|---|---|---|
| Unit (saf fonksiyon) | 97 | `matchRows` (16), `sourceCourses` (14), `gradeTable` (12), `records` (11), `client` (9), `studentInfo` (7), `displayName`, `documents`, `placement`, `transferTypes` (5'er), `activeYear` (4), `courseNumber`, `gradeScale` (2'şer) |
| Component (ekran parçası jsdom'da çizilir, tıklanır) | 78 | `MatchBoard` (15), `GradeTablesPage`, `PlansPage`, `unsaved` (7'şer), `PlanCourseRow` (6), `AuthProvider` (5), `autoRefresh`, `PlacementPanel` (4'er), `ActiveYearPage`, `UsersPage`, `ErrorSummary`, `Layout`, `SessionLostDialog` (3'er), `busy`, `RecordExports`, `SameStudentRecords`, `ActiveYearProvider` (2'şer) |
| Gerçek sunucuyla (E2E) | 0 | Yok (yol haritası 5.5) |

**Piramit:** altta çok sayıda hızlı unit test, ortada component ve web katmanı testleri, üstte az sayıda
integration testi var. Biçim doğru. Eksik olan en üst katman: gerçek tarayıcı ve gerçek sunucuyla uçtan uca test.
Bir de orta katmanda, sunucu ile ekran arasındaki sözleşmeyi (JSON alan adları) sınayan test yok.

## 3. Kapsam (coverage)

### Backend: satır %90,8 (2227 satır), dal %80,4 (1135 dal)

| Sınıf | Satır | Dal | Not |
|---|---|---|---|
| `MatchCalculator` (eşleştirme, not çevirme, sınıf) | %100 | %96 | |
| `TransferTypeService`, `ActiveYearService`, `LoginService`, `TcNo` | %100 | %75–100 | |
| `RecordService` (kayıt kuralları) | %95 | **%76** | 79 dal çalışmıyor; ayrıntı bölüm 6'da |
| `GradeTableService`, `WordFormExporter`, `PlanExcel`, `RecordWordService` | %91–97 | %73–89 | |
| `CurriculumService` (plan, Excel, içerik) | %82 | %67 | |
| `ApiExceptionHandler` (Türkçe hata mesajları) | %77 | **%47** | Dosya çok büyük, istek boyutu gibi hatalar sınanmıyor |
| `TransferTypeController` | %44 | – | |
| `GradeTableController` | %33 | – | |
| `RecordDocumentController` | **%25** | %0 | Belge yükleme / indirme |
| `RecordController` | **%23** | – | Kayıt API'si, Word indirme |
| `PlanController` | **%21** | %0 | Excel yükleme |
| `ContentDocumentController` | **%11** | %0 | İçerik belgesi yükleme |

Controller'ların düşük olması, servislerin çoğunun doğrudan Java'dan çağrılarak sınanmasından. Adres eşlemesi,
parametre adları, dosya indirme başlıkları ve durum kodları bu yüzden sınanmıyor.

### Frontend: satır %58,2, dal %53,5

| Dosya | Satır | Dal |
|---|---|---|
| `gradeTable.ts`, `sourceCourses.ts`, `records.ts`, `studentInfo.ts`, `placement.ts`, `unsaved.ts`, `ErrorSummary.tsx` | %100 | %74–100 |
| `matchRows.ts` | %97 | %84 |
| `MatchBoard.tsx` (eşleştirme tablosu) | %89 | %71 |
| `ActiveYearPage.tsx` | %90 | %81 |
| `GradeTablesPage.tsx`, `UsersPage.tsx`, `AuthProvider.tsx`, `client.ts` | %72–77 | %60–82 |
| `PlansPage.tsx` | %65 | %56 |
| `ContentImportDialog.tsx` | %22 | %21 |
| **`RecordFormPage.tsx` (intibak formu)** | **%0** | **%0** |
| **`RecordsPage.tsx` (kayıt listesi)** | **%0** | **%0** |
| `TransferTypesPage.tsx`, `LoginPage.tsx`, `RecordDocuments.tsx`, `ContentComparison.tsx`, `GradeTablePreview.tsx`, `GradeScaleTable.tsx` | %0 | %0 |

Kapsam oranı tek başına güvenilirlik değildir: %100 kapsanan bir satır hiçbir şeyi kontrol etmeden de
çalıştırılabilir. Bu yüzden 5. bölümde mutation testi ve 4. bölümde mock'ların neyi gizlediği ayrıca incelendi.

## 4. Mock'ların gizleyebileceği hatalar

| # | Nerede | Ne taklit ediliyor | Gizleyebileceği gerçek hata | Risk |
|---|---|---|---|---|
| M1 | `RecordServiceTest` (23 test) | `repository.save(...)` verilen nesneyi aynen döndürüyor | Veritabanı kısıtı ihlali (CHECK, NOT NULL), eşleştirme satırının öğrencinin dersine bağlanması (yabancı anahtar), dersler silinip yeniden sıralanınca bağlı satırların durumu, sürüm numarası artışı | **Yüksek** |
| M2 | `RecordServiceTest.sourceCoursesKeepTheirIdentityAndMatchesLinkToThem` | `verify(repository, times(2)).flush()` | Kodun iç adımını kontrol ediyor, sonucunu değil. Kod doğru biçimde yeniden düzenlense test kırılır; veritabanında gerçekten doğru sırayla yazıldığını ise kanıtlamaz | Orta |
| M3 | Bütün frontend ekran testleri (`vi.stubGlobal('fetch', …)`) | Sunucunun cevabı elle yazılmış JSON | Sunucuda bir alan adı ya da biçim değişirse (ör. `countedCredit`), ekran testi eski biçimle geçmeye devam eder | **Yüksek** |
| M4 | `RecordWordServiceTest` | `RecordService`, repository'ler, kullanıcılar | Gerçek, dolu bir kayıttan Word üretimi. `RecordConcurrencyTest` gerçek veritabanında Word alıyor ama kayıt boş | Orta |
| M5 | `@WebMvcTest` testleri | Servisler | Kabul edilebilir: bu testler sadece HTTP ve hata biçimini sınıyor | Düşük |

Gerçek veritabanı testleri (`SchemaMigrationTest`, `RecordConcurrencyTest`) kayıtları hep **ders ve eşleştirme
olmadan** yazıyor. Uygulamanın asıl işi olan "dersleriyle, eşleştirmeleriyle, öğrencinin not tablosuyla kaydet,
sonra değiştir" yolu gerçek veritabanında hiç sınanmıyor. Bugüne kadar bu yolda hata çıkmadıysa, bunu elle
denemeler ve test sitesi sağladı.

## 5. Mutation testi (PIT, deneme)

Mutation testi kodda küçük değişiklikler yapar (`>=` yerine `>`, bir koşulu tersine çevirme) ve testlerin bunu
fark edip etmediğine bakar. Fark edilmeyen değişiklik, testlerin o satırı çalıştırıp sonucunu kontrol etmediğini
gösterir.

**Deneme:** `MatchCalculator`, `MatchCalculatorTest` + `MatchRulesTest` ile. 124 değişiklik yapıldı, 119'u
yakalandı (%96). Sadece 8 saniye sürdü.

| Satır | Değişiklik | Sonuç | Anlamı |
|---|---|---|---|
| `MatchCalculator.java:354` | En iyi notu seçerken `<` → `<=` | Yakalanmadı | Davranışı değiştirmiyor: iki farklı notun puanı hiç eşit olmadığı için `<` ile `<=` aynı sonucu verir. Yakalanması gerekmez. *(İlk yazımda bu satır "ortalama tam bir nota denk gelme" açığı diye yazılmıştı; yanlıştı. O kural `singleCourseAndExactAverage`'da AA + BB → 3,50 → BA ile zaten sınanıyor.)* |
| `MatchCalculator.java:341` (2 değişiklik) | "Bütün derslerin kredisi var" koşulu tersine | Yakalanmadı | **Gerçek açık.** Kredi ağırlıklı ortalama, kredileri **farklı** derslerle hiç sınanmıyordu. "Kredi ağırlıklı" adlı test eşit kredili örnek kullandığı için ağırlıklı ve düz ortalama aynı sonucu veriyordu (test planında CB-03 bu yüzden yanlışlıkla ✅ idi) |
| `MatchCalculator.java:302–303` (2 değişiklik) | Boşluk kuralında `>` → `>=`, `>= 0` → `> 0` | Yakalanmadı | Davranışı değiştirmiyor: puan bir aralığın alt sınırına eşitse zaten bir önceki adımda o aralığa giriyor. Yakalanması gerekmez |

**Uygulanabilirlik:**

- **Backend (PIT):** kolay ve hızlı. En çok saf kural sınıflarında anlamlı: `MatchCalculator`, `TcNo`,
  `GradeTableService`, `PlanExcel`, `RecordService` doğrulamaları. Controller ve entity'lerde anlamı az.
- **Ne zaman:** her push'ta değil. Ayda bir ya da `main`'e birleştirmeden önce elle çalıştırılır. Kalıcı olması
  için `pom.xml`'e bir eklenti satırı gerekir; şu an eklenmedi.
- **Frontend (Stryker):** saf yardımcı dosyalarda (`matchRows`, `sourceCourses`, `gradeTable`) uygulanabilir. Ayrı
  bir indirme gerektirir; öncelik düşük.

## 6. Hiç çalıştırılmayan önemli kurallar

Kapsam raporunda hiç çalışmayan satırlar, iş kuralı olarak:

| # | Kural | Yer | Test planında |
|---|---|---|---|
| K1 | Kaydı dersleri, eşleştirmeleri, not tablosu ve konularıyla gerçek veritabanına kaydetme, okuma, değiştirme (ders silme ve sırasını değiştirme dahil) | `RecordService` + veritabanı | IT satırları ⬜ |
| K2 | ~~Çoğa-bir: ortalama tam bir nota denk gelince o not~~ Yanlış tespit; kural zaten sınanıyor (bölüm 5) | | |
| K3 | Çoğa-bir: kredileri farklı derslerde ağırlıklı ortalama (ayırt edici veriyle) | `MatchCalculator.java:341` | CB-03 |
| K4 | Öğrencinin en fazla 200 dersi | `RecordService.java:461` | LEN ⬜ |
| K5 | En fazla 100 konu, konu en fazla 500 karakter | `RecordService.java:759–764` | LEN ⬜ |
| K6 | Metin alanlarında uzunluk sınırı (ad, üniversite, ders adı) | `RecordService.java:878` | LEN ⬜ |
| K7 | Öğrencinin not tablosunda en fazla satır | `RecordService.java:545` | SC ⬜ |
| K8 | Olmayan bir not tablosu numarası gönderilirse | `RecordService.java:444` | API ⬜ |
| K9 | Word dosyasını indirme: dosya adı, içerik türü, Türkçe karakterli ad | `RecordController` | W, API ⬜ |
| K10 | Excel ve belge yükleme uç noktaları (dosya türü, boyut sınırı, Türkçe hata) | `PlanController`, `RecordDocumentController`, `ApiExceptionHandler` | UP ⬜ |
| K11 | İntibak formu ekranı: TC yazınca aynı öğrencinin kayıtları, kayıt türü seçimi, kaydedip kayıt adresine geçme, Word düğmesinin kilitli kayıtta durumu | `RecordFormPage.tsx` | FE-C kısmen |
| K12 | Kayıt listesi: arama, durum filtresi, sıralama, iptal edilenleri gösterme | `RecordsPage.tsx` | FE-C kısmen |
| K13 | Kayıt türleri ekranı, giriş ekranı | `TransferTypesPage.tsx`, `LoginPage.tsx` | KT, FE-U |

## 7. Negatif senaryolar ve sınır değerler

- **Backend iyi:** 16 test dosyasında toplam 125 "reddedilmeli" kontrolü var (hata fırlatma, 400 / 403 / 409, veritabanı
  kısıtı).
  - En çok: `RecordServiceTest` 26, `GradeTableServiceTest` 18, `SchemaMigrationTest` 14.
  - Sınır değerler: not çevirme (PT1'in her aralığının iki ucu, -1, -0,1, 100,1, 101, boşluklu yazı, "devamsız")
    ve sınıf eşikleri (29,9 / 30 / 60 / 60,1) parametreli testlerle tek tek sınanıyor.
- **Eksik olan sınır değerler:**
  - Uzunluk ve adet sınırları (K4–K7). Test planında LEN satırlarının 13'ü bu yüzden ⬜.
  - Yükleme sınırları (K10).
- **Frontend:** ekranlarda hatalı girişte "gönderilmedi" kontrolü 11 dosyada var (not tabloları, aktif yıl,
  kullanıcılar, planlar). İntibak formunda yok, çünkü form ekranının testi yok.

## 8. Tekrar eden testler

| `MatchCalculatorTest` | `MatchRulesTest` | Aynı kural |
|---|---|---|
| `convertsScoresAndLetters` | PT1 / PT2 / PT3 tabloları | Not çevirme |
| `scoreInGapGetsTheHigherGradeForTheStudent` | `gapRuleAppliesAfterStudentScale` | Boşluk kuralı |
| `sameNameAndCommonCoursesAreDirectAcceptOthersGoToContent` | `sameNameIsDirectAccept`, `commonCourseIsDirectAccept`, `differentNameWithContentGoesToContentComparison` | Doğrudan kabul |
| `differentNameWithoutYalovaContentIsNotSuggested` | `noYalovaContentAndFailingGradeAreNotSuggested` | İçeriksiz ders önerilmez |
| `placementThresholds` | `placementBoundaries` (8 değer) | Sınıf eşikleri |
| `manyToOneUsesCreditWeightedAverageRoundedUp` | `singleCourseAndExactAverage`, `missingOrZeroCreditUsesPlainAverage` | Çoğa-bir ortalama (kısmen) |

`MatchCalculatorTest` ilk yazılan dosya (21 Kasım), `MatchRulesTest` sonra kural tablosu olarak yazıldı (1 Aralık). Öneri: kural başına
tek yer `MatchRulesTest` olsun; `MatchCalculatorTest`'te sadece orada olmayanlar kalsın (kredi uyarısı, içerik
yüzdesi, sabit sınıflı kayıt türü, öğrencinin not tablosu). Frontend'de `gradeTable.test.ts` ile
`GradeTablesPage.test.tsx` aynı uyarıyı iki katmanda sınıyor; bu tekrar değil, katman farkı.

## 9. Çalışma süreleri

| Grup | Test | Süre |
|---|---|---|
| Backend, hepsi (Maven, derleme dahil) | 222 | 40 sn |
| ↳ Gerçek veritabanı (`RecordConcurrencyTest`, `SchemaMigrationTest`; container açılışı dahil) | 11 | 12,7 sn |
| ↳ Web katmanı (`ApiErrorsTest` vb.; Spring açılışı dahil) | 20 | 6,9 sn |
| ↳ Dosya okuyan unit testler (Excel, Word, PDF/DOCX) | 15 | 4,8 sn |
| ↳ Mock'lu servis testleri | 82 | 2,6 sn |
| ↳ Eşleştirme kuralları (`MatchRulesTest` + `MatchCalculatorTest`) | 94 | 0,4 sn |
| Frontend, hepsi | 175 | 23 sn (dosyaların toplamı; paralel çalışır) |
| ↳ En yavaş: `MatchBoard`, `GradeTablesPage`, `PlansPage` | 29 | 12,3 sn |
| ↳ Saf fonksiyon testleri | 97 | < 1 sn |
| GitHub Actions (backend + frontend, kurulum dahil) | | 1–1,7 dk |
| Mutation (`MatchCalculator`) | 124 değişiklik | 8 sn |

Süre sorun değil. Testlerin hepsi her push'ta çalışabilir.

## 10. Öneriler (öncelik sırasıyla)

Hiçbiri yapılmadı; her biri onaydan sonra ayrı commit olur.

1. **Kaydın tamamını gerçek veritabanında sınayan integration testi (K1, M1, M2):** dersleri, eşleştirmeleri, not
   tablosu ve konularıyla kaydet → oku → bir dersi sil, sırayı değiştir → kaydet → oku. En büyük açığı kapatır.
2. **Sunucu–ekran sözleşmesi (M3):** kayıt detayının JSON alan adlarını sınayan bir backend testi. Ya da yol haritası
   5.5'teki E2E testleri.
3. **Eksik çoğa-bir kuralı (K3):** kredileri farklı derslerle ağırlıklı ortalama. Mutation testi doğrudan gösterdi.
4. **Sınırlar (K4–K8):** 200 ders, 100 konu, 500 karakter, metin uzunlukları, olmayan not tablosu. Test planındaki
   LEN satırları kapanır.
5. **API katmanı (K9, K10):** Word indirme ve dosya yükleme uç noktaları için `@WebMvcTest`.
6. **İntibak formu ve kayıt listesi ekran testleri (K11, K12).**
7. **Tekrarları birleştirme (bölüm 8).**
8. **PIT'i kalıcı ekleme:** sadece kural sınıfları için, elle çalıştırılan bir komut olarak.

## 11. Rapordan sonra yapılanlar

| Öneri | Durum |
|---|---|
| 1. Kaydın tamamı gerçek veritabanında (K1, M1, M2) | ✅ `345e4d4` `RecordPersistenceTest` (3 test): dersleri, çoğa-bir dahil eşleştirmeleri, konuları ve öğrencinin not tablosuyla kaydet → yeni işlemde oku; bir dersi sil, sırayı değiştir, notu değiştir → kaydet → oku; dolu kayıttan Word. Satırların derslere bağlantısı, silinen satırlar, konular ve sürüm numarası doğrudan veritabanından kontrol ediliyor. İlk çalıştırmada uygulamada hata çıkmadı; testteki bir beklenti yanlıştı (Word şablonunda öğrenci bilgileri büyük harf biçimli) ve düzeltildi. M2'deki `flush` kontrolü yerinde duruyor; artık asıl sonucu bu test sınıyor |
| 3. Çoğa-bir ağırlıklı ortalama (K3) | ✅ `MatchRulesTest.unequalCreditsWeighTheAverage`. Mutation yeniden ölçüldü: 124 değişiklikten 121'i yakalanıyor (%98); kalan 3'ü davranışı değiştirmeyen değişiklikler (302, 303, 354) |
| 2. Sunucu–ekran sözleşmesi (M3) | ✅ `RecordApiTest`: kayıt detayı, liste ve durum sayılarının JSON alan adları gerçek veritabanıyla, ekranın okuduğu adlarla |
| 5. API katmanı (K9, K10) | ✅ `RecordApiTest`: Word indirme (dosya türü, Türkçe dosya adı, CSRF'siz 403, iptal edilmiş kayıtta 400), arşivden aynı dosya, başka kaydın adresinden 404; transkript yükleme ve aynı baytlarla geri indirme, içeriği uzantısına uymayan dosya reddi. `@WebMvcTest` yerine gerçek veritabanıyla |
| 6. Form ve liste ekran testleri (K11, K12) | ✅ `RecordFormPage.test` (5), `RecordsPage.test` (5). Ayrıca Playwright ile ana akış (`frontend/e2e/main-flow.spec.ts`) |
| 4. Sınırlar (K4–K8) | ✅ `RecordServiceTest`: ad / üniversite / bölüm uzunluğu, ders adı / kodu / notu, 100 konu ve 500 karakter, 200 ders, not tablosunda 40 satır ve satır sınırları, olmayan not tablosu; `LoginServiceTest`: yeni şifre 7 / 8 karakter. Test planında LEN-01…09, LEN-16…18, SC-07…14 kapandı. İlk çalıştırmada uygulamada hata çıkmadı |
| 7. Tekrarları birleştirme (bölüm 8) | ✅ Not çevirme, eşleştirme kuralları, ad karşılaştırma, çoğa-bir not ve kredi sınırları artık tek yerde, `MatchRulesTest`'te. `MatchCalculatorTest`'ten 6 tekrar test çıktı; orada olup `MatchRulesTest`'te olmayan durumlar önce oraya taşındı (89.5 boşluğu, fazla boşluklu ad, Atatürk İlkeleri ortak ders, çoğa-birde hepsi aynı adlı, satırdan birleşik not, içeriksiz derste eksik bilgi olmaması). `MatchCalculatorTest`'te sadece öğrencinin not tablosu, içerik yüzdesi, kredi uyumu ve kayıt türüyle yerleşim kaldı (9 test). Mutation aynı: 124'ten 121 (%98), kalan 3 yine davranışı değiştirmeyen değişiklik; yani hiçbir kural testsiz kalmadı |
| 8. PIT kalıcı | ✅ `pom.xml`'de `pit` profili: normal derlemede ve CI'da çalışmaz, elle tek komutla çalışır (bölüm 12) |

## 12. Nasıl tekrar ölçülür

```powershell
cd backend
.\mvnw.cmd org.jacoco:jacoco-maven-plugin:0.8.16:prepare-agent test org.jacoco:jacoco-maven-plugin:0.8.16:report
```

Backend raporu `backend/target/site/jacoco/index.html` dosyasına yazılır.

```powershell
cd frontend
npm.cmd install --no-save @vitest/coverage-v8@5.1.1
npx.cmd vitest run --coverage --coverage.include='src/**/*.{ts,tsx}' --coverage.exclude='src/**/*.test.*'
```

Frontend raporu `frontend/coverage/` klasörüne yazılır.

PIT (`pom.xml`'deki `pit` profili; `pitest-maven` 1.30.2, `pitest-junit5-plugin` 1.2.3; sadece `MatchCalculator`):

```powershell
cd backend
.\mvnw.cmd -P pit test-compile org.pitest:pitest-maven:mutationCoverage
```

Rapor `backend/target/pit-reports/index.html` dosyasına yazılır. İlk ölçümde (1 Aralık) eklenti geçici bir pom
kopyasıyla çalıştırılmıştı; öneri 8 ile profil kalıcı oldu.
