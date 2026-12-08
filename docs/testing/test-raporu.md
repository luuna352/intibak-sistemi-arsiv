# Test raporu

**Tarih:** 8 Aralık 2026 (ilk sürüm 1 Aralık) · **Dal:** `feature/requirements-update` · **Plan:** [test-plan.md](test-plan.md)

Bu rapor test planındaki sonuçların özetidir: ne sınandı, ne geçti, ne bulundu ve düzeltildi, ne açık kaldı. Ayrıntı
(her testin girdisi, beklenen sonucu, hangi commit'te düzeldiği) test planındaki satırlarda.

## 1. Kısa özet

- **8 Aralık sayımı:** test planında **421 test satırı** var. **326'sı geçti (✅)**, 38'i henüz yazılmadı (⬜), 14'ü
  karar bekliyor (❓), 5'i kısmen (⚠️ / 🟡). Kalanların tablosunda durum sütunu yok. (1 Aralık: 391 satır, 249 ✅.)
- **Otomatik testler (8 Aralık):** backend 340 (bir kısmı Testcontainers ile gerçek PostgreSQL'de), frontend 333;
  Playwright ana akış (E2E-03) 1/1. Hepsi geçiyor; lint ve tip kontrolü temiz.
- **CI:** her push'ta GitHub Actions bütün testleri çalıştırıyor; son çalışmalar yeşil.
- **Denerken bulunan ve düzeltilen hata:** 20 (bölüm 4). Bunların yarısı otomatik testlerin değil, elle denemenin ve
  test sitesinin bulduğu sorunlar.
- **Elle denemeler** asıl siteye dokunmadan, ayrı bir test sitesinde ve ayrı test veritabanında yapıldı. Gerçek
  öğrenci verisi kullanılmadı.

## 2. Otomatik testler

| Katman | Sayı | Araç | Ne sınar |
|---|---|---|---|
| Backend birim testleri | 211 (1 Aralık) | JUnit 5, Mockito, AssertJ | Eşleştirme ve not hesabı, TC algoritması, sınır değerleri, Word çıktısı, belge okuma, Türkçe hata mesajları |
| Backend veritabanı testleri | 14 (1 Aralık) | Testcontainers (postgres:17) | Bütün migration'lar (8 Aralık: V1–V26) boş veritabanında, başlangıç verisi, kısıtlar, aynı anda kaydetme, aynı anda iki Word çıktısı, kaydın dersleri ve eşleştirmeleriyle yazılıp okunması ve değiştirilmesi, dolu kayıttan Word |
| Frontend testleri | 175 (1 Aralık; 8 Aralık: 333) | Vitest, Testing Library | Ekranlardaki anında uyarılar, hata özeti, Enter ile kaydetme, kaydedilmemiş değişiklik uyarısı, otomatik yenileme, çift tıklama koruması |
| Static testing | – | ESLint, TypeScript | Kullanılmayan kod, React hook kuralları, tip hataları |
| E2E | 1 | Playwright | Giriş, yeni kayıt, eşleştirme, Word indirme, iptal (`frontend/e2e/main-flow.spec.ts`, test sitesine karşı `npm run e2e`) |
| API ve güvenlik (8 Aralık) | – | Spring Boot Test, MockMvc | `ApiContractTest` (gerçek veritabanı), `SecurityTest` (48 adresin girişsiz 401'i, oturum, çıkış) |

Backend toplamı 8 Aralık'ta 340 (satır satır ayrım 1 Aralık sayımıdır).

Çalıştırma: backend klasöründe `.\mvnw.cmd test` (Docker açık olmalı), frontend klasöründe `npm.cmd test`,
`npm.cmd run lint`. CI aynı adımları GitHub'ın Linux makinesinde çalıştırır ([ci.yml](../../.github/workflows/ci.yml)).

## 3. Test planına göre sonuçlar

Aşağıdaki tablo 1 Aralık sayımıdır. Sonra API (7), güvenlik ve KVKK (8), E2E-03 ve Word testleri ✅ oldu;
güncel toplamlar bölüm 1'de.

| Alan (test planı bölümü) | Satır | ✅ | ⬜ | ❓ | ❗ / ⚠️ | Not |
|---|---|---|---|---|---|---|
| TC Kimlik No (4.1) | 14 | 13 | 1 | | | Algoritma, 11 hane, boşluk, 0 ile başlama |
| Not dönüşümü, PT1–PT3 (4.2) | 22 | 19 | 2 | 1 | | PT1-05: 89.01'in yuvarlanması karar bekliyor |
| Plan / ders kuralları, PL (4.3) | 21 | 21 | | | | |
| Öğrencinin not tablosu, SC | 15 | 6 | 8 | | 1 | SC-15: tablo içinde iki aralığın çakışması kontrol edilmiyor |
| Sayı ve uzunluk sınırları, NUM / LEN | 27 | 14 | 13 | | | LEN'in çoğu API'den uzun yazı denemesi, yazılmadı |
| Yıl, aktif yıl, YR / AY | 24 | 24 | | | | |
| Kullanıcılar, KU | 27 | 24 | | | 3 | Üçü istek dışı küçük farklar (A7, A8) |
| Ders planları, DP / Kayıt türleri, KT | 26 | 25 | | 1 | | DP-09: aynı kodun planda iki kez olması (S9) |
| Karar tablosu, ad karşılaştırma, çoğa-bir, DT / NM / CB | 27 | 21 | | 3 | 3 | Roma rakamı V ve üstü, ASCII yazılmış Türkçe adlar |
| Not tabloları ekranı, GT | 19 | 17 | | | | İkisinin durumu yazılmamış |
| Belge yükleme ve durumlar, UP / ST / LG | 41 | 13 | 25 | 1 | | Yükleme sınırlarının çoğu elle denenmedi |
| Gerçek veritabanı, DB / IT / CC | 27 | 20 | 7 | | | |
| API (7) | 19 | 3 | 15 | 1 | | API-17'nin kararı verildi (S7), testi yazılmadı |
| Güvenlik ve KVKK (8) | 18 | | 7 | 1 | 1 | SEC-02: yanlış şifre denemesi sınırsız |
| Frontend (9) | 37 | 26 | 6 | 1 | | |
| E2E (10) | 9 | | | | | 8 Aralık: ana akış (E2E-03) Playwright ile ✅; E2E-04, 06 sırada |
| Word çıktısı (11) | 12 | 3 | 5 | | | Görsel kontroller elle yapılacak (5.5) |
| Non-functional (12) | 6 | | | | | Yapılmadı |

İşaretler test planındaki gibidir: ✅ geçti, ⬜ yazılacak, ❓ karar bekliyor, ❗ bulunan risk, ⚠️ istek dışı küçük fark.

## 4. Denerken bulunan ve düzeltilen hatalar

20 hata bulundu ve düzeltildi (bir satır da hata sanılıp deneme verisinden çıktı); her biri [çalışma süreci belgesinin](../calisma-sureci.md) 6. bölümünde nasıl
bulunduğu ve nasıl düzeltildiğiyle yazılı. Türlerine göre:

| Tür | Sayı | Örnek |
|---|---|---|
| Performans | 2 | 200 dersli kayıt açılırken sayfa saniyelerce kilitleniyordu; yazarken form donuyordu |
| Ekran ve kullanım | 5 | Ders ararken yazılan metin her harfte siliniyordu; kod yazıp Enter'a basınca ders seçilmiyordu; tablo laptop ekranında sağa taşıyordu |
| Veri doğruluğu | 4 | API ile 4/7 gibi geçersiz sınıf kabul ediliyordu; TC için veritabanında biçim kısıtı yoktu; kaydedilen kaydın sürümü ekrana bir eksik dönebilirdi |
| Aynı anda çalışma ve oturum | 2 | Kaydet'e iki kez hızlı basılınca kayıt iki kez oluşabiliyordu; oturum düşünce formda yazılanlar kayboluyordu |
| Ekranda görünmeyen uyarı | 2 | Kaydetme hatası ve hata özeti sayfanın görünmeyen yerinde kalıyordu |
| Ortam farkı (Windows / Linux) | 3 | Windows dosya adında büyük-küçük harf ayırmadığı için iki dosya karıştı; Word'deki büyük harf yazı Türkçe olmayan bilgisayarda "İ" yerine "I" oldu |
| Kurulum / veri taşıma | 2 | Bir migration'da iki kısıt aynı adı aldı; test veritabanına plan kopyalama ilk denemede durdu |

Test planı da ayrıca iki önemli hatayı yakaladı ve ikisi de düzeltildi: aynı kaydı iki kişinin aynı anda
değiştirmesinde birinin değişikliği sessizce kayboluyordu (CC-01, kayda sürüm numarası eklendi); aynı anda iki Word
çıktısı aynı sürüm numarasını alabiliyordu (CC-03).

### Örnek hata kaydı (test planı bölüm 17'deki şablonla)

```markdown
**ID:** CC-01
**Başlık:** İki kişi aynı kaydı aynı anda kaydedince birinin değişikliği kayboluyor
**Ortam:** dal feature/requirements-update, test sitesi, iki ayrı tarayıcı oturumu
**İlgili test / gereksinim:** CC-01, yol haritası 4.3
**Adımlar:**
1. Aynı kayıt iki oturumda açılır
2. Birinci oturumda ad değiştirilip kaydedilir
3. İkinci oturumda kredi değiştirilip kaydedilir
**Beklenen:** İkinci kaydetme reddedilir, kimin değiştirdiği söylenir; birinci değişiklik kalır
**Gerçekleşen:** İkinci kaydetme birincinin değişikliğini sessizce eziyordu
**Severity:** Yüksek · **Priority:** Yüksek
**Durum:** Düzeltildi (4cf60ad), test sitesinde ve gerçek veritabanı testiyle doğrulandı
```

## 5. Açık kalanlar

### Karar bekleyenler (❓)

| Test | Soru |
|---|---|
| PT1-05 | 89.01 gibi küsuratlı puan bir üst harfi mi alır (şu an AA), yoksa yuvarlanır mı? |
| CB-06, CB-07 | Birleştirilen derslerden biri FF ya da DZ ise satır kabul edilir mi? |
| NM-08, NM-09, NM-10 | Türkçe harfsiz yazılmış adlar ("Turk Dili") ve sonunda numara olan / olmayan adlar aynı ders sayılır mı? |
| DP-09, FE-C-20 | Aynı plan ve yarıyılda aynı ders kodu ikinci kez olabilir mi (S9)? |
| ST-12 | İptal edilmiş kayıtta "içerikler transkriptte" kutusu değiştirilebilir mi? |
| SEC-03 | Şifre sıfırlandıktan sonra hesaba ilk giren kişinin şifreyi belirlemesinin riski kabul ediliyor mu? |

### Bilinen riskler (❗)

- **SC-15:** öğrencinin not tablosunda iki aralık çakışabiliyor (ör. BB 73-80, CB 78-85); kontrol edilmiyor.
- **NM-06:** "Fizik V" ile "Fizik 5" farklı ders sayılıyor (Roma rakamı IV'te bitiyor).
- **SEC-02:** yanlış şifre denemesinde sınır ya da bekleme yok.

### Henüz yapılmayan test türleri

- **E2E (uçtan uca) testler:** ana akış (E2E-03) yazıldı ve geçiyor; E2E-01/02/04/06/09 sırada. Word çıktısının
  görsel kontrolü (W-08) elle yapılacak.
- **Non-functional testler** (yük, uzun kayıtta süre ölçümü): planlandı, yapılmadı. 200 dersli kayıtta yaşanan
  kilitlenme elle ölçülüp düzeltildi.
- **Coverage (JaCoCo):** yapılmadı. **Mutation (PIT):** `pit` profiliyle elle çalışır (2 Aralık ölçümü %98; bkz.
  `test-kalite-analizi.md`).

## 6. Bu rapor nasıl güncellenir

Test planındaki her satırın son durumu (Durum ya da Son sütunu) sayılarak bölüm 3'teki tablo yeniden çıkarılır.
Bir test yazıldıkça ya da hata düzeldikçe önce test planındaki satır güncellenir, sonra bu rapordaki sayılar.
