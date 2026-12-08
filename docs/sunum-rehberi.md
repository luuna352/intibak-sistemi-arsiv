# Sunumda değişiklik rehberi

Sunumda "şu düğmenin rengini değiştir", "bu sorguyu göster", "şu kütüphane ne işe yarıyor" gibi isteklere hızlı
cevap vermek için kısa bir harita. Satır numaraları 1 Aralık 2026'daki koda göredir; kod değiştikçe kayabilir, dosya
içinde aranan yazı her zaman bulunur.

## 1. Bir istek uygulamada nasıl dolaşır

```
Ekran (frontend/src/pages/…Page.tsx)
  → api/client.ts: api('/api/records/5')            fetch ile JSON isteği, oturum çerezi gider
  → …Controller.java: @GetMapping("/{id}")          adresi karşılar, girdiyi alır
  → …Service.java                                   iş kuralı, kontrol, Türkçe hata mesajı
  → …Repository.java                                veritabanı sorgusu (Spring Data JPA)
  → PostgreSQL (Docker, 5433)                       tablolar Flyway migration'larıyla kurulur
```

Örnek: kayıt listesi ekranı [RecordsPage.tsx](../frontend/src/pages/RecordsPage.tsx) →
`GET /api/records?q=…` → [RecordController.java](../backend/src/main/java/tr/edu/yalova/intibak/record/RecordController.java)
→ `RecordService.list` → `IntibakRecordRepository.findByStatusNotOrderByCreatedAtDesc`.

Backend klasörleri iş alanına göre ayrılır: `record` (intibak kaydı, eşleştirme, Word), `curriculum` (ders planları),
`grade` (not tabloları), `transfer` (kayıt türleri), `user` ve `security` (giriş, roller), `setting` (aktif yıl),
`common` (hata mesajları), `content` (ders içeriği belgesi okuma), `export` (Word şablonunu doldurma).

## 2. Değişiklik nasıl görünür

| Ne değişti | Ne yapılır | Ne kadar sürer |
|---|---|---|
| Ekran kodu (`frontend/src`) | Kaydetmek yeter; Vite sayfayı kendisi yeniler | 1 saniye |
| Backend kodu (`backend/src/main/java`) | Backend durdurulup yeniden başlatılır | 20–30 saniye |
| Veritabanı şeması | Yeni migration dosyası (bölüm 6), backend yeniden başlatılır | 30 saniye |

Sunumda değişiklik **test sitesinde** yapılır, asıl site bozulmaz. Değişiklikten sonra testler:
`frontend` klasöründe `npm.cmd test`, `backend` klasöründe `.\mvnw.cmd test`.

## 3. Görünüm

| İstek | Dosya | Ne değişir |
|---|---|---|
| Uygulamanın ana rengi (üst çubuk, dolu düğmeler, seçili sekme) | [theme.ts:26](../frontend/src/theme.ts#L26) | `primary: { main: '#3a8abf' }` başka bir renk, ör. `'#2e7d32'` |
| Arka plan rengi | [theme.ts](../frontend/src/theme.ts) | `background: { default: '#eef1f5' }` |
| Köşe yuvarlaklığı | [theme.ts](../frontend/src/theme.ts) | `shape: { borderRadius: 8 }` |
| Tek bir düğmenin rengi, ör. "+ Yeni kayıt" | [RecordsPage.tsx:123](../frontend/src/pages/RecordsPage.tsx#L123) | `<Button variant="contained" color="success" …>` (MUI renkleri: primary, secondary, success, error, warning, info) ya da `sx={{ bgcolor: '#2e7d32' }}` |
| Düğmenin biçimi | aynı satır | `variant="contained"` (dolu), `"outlined"` (çerçeveli), `"text"` (yazı) |
| Menüdeki yazılar ve sıraları | [Layout.tsx:28](../frontend/src/components/Layout.tsx#L28) | Ayarlar alt menüsü listesi: `{ to: '/ayarlar/…', label: '…' }` |
| Sol menünün genişliği / rengi | [Layout.tsx](../frontend/src/components/Layout.tsx) | `width: 270`, `bgcolor: '#f8f9fb'` |
| Ekrandaki herhangi bir yazı | Yazı `frontend/src` içinde aranır | Yazı bulunduğu yerde değiştirilir |

Yazı aramak için (VS Code'da Ctrl+Shift+F de olur):

```powershell
Get-ChildItem frontend\src -Recurse -Include *.tsx, *.ts | Select-String "Yeni kayıt"
```

## 4. Sorgular

Sorguların çoğu elle SQL yazılmadan **metot adından** üretilir (Spring Data JPA). Backend konsolunda her sorgunun
SQL'i görünür (`spring.jpa.show-sql=true`,
[application.properties:15](../backend/src/main/resources/application.properties#L15)); sunumda bir ekran açılıp
konsoldaki SQL gösterilebilir.

| İstek | Dosya | Ne değişir |
|---|---|---|
| Kayıt listesinin sırası (şu an en yenisi üstte) | [IntibakRecordRepository.java](../backend/src/main/java/tr/edu/yalova/intibak/record/IntibakRecordRepository.java) | `findByStatusNotOrderByCreatedAtDesc` → `…OrderByCreatedAtAsc` (en eskisi üstte) ya da `…OrderByFullNameAsc` (ada göre). Metot adı `RecordService.list`'te de aynı değiştirilir |
| Listede arama (TC ya da ad) | [RecordService.java](../backend/src/main/java/tr/edu/yalova/intibak/record/RecordService.java), `list` metodu | `.filter(…)` satırına üniversite eklenebilir: `|| r.getUniversity().toLowerCase(TR).contains(q)` |
| Elle yazılmış sorgu örneği (JPQL) | [IntibakExportRepository.java](../backend/src/main/java/tr/edu/yalova/intibak/record/IntibakExportRepository.java) | `@Query("select coalesce(max(e.version), 0) from IntibakExport e where e.recordId = :recordId")`: kaydın son Word sürümü |
| Kilitli okuma (aynı anda iki Word çıktısı) | IntibakRecordRepository `findByIdForUpdate` | `@Lock(PESSIMISTIC_WRITE)`: SQL'de `select … for update` |
| Veritabanında doğrudan SQL | DBeaver / pgAdmin | Hazır sorgular: [veritabani-baglanti.md](veritabani-baglanti.md) bölüm 4 |

Metot adı nasıl okunur: `findBy` + `StatusNot` (`where status <> ?`) + `OrderBy` + `CreatedAt` + `Desc`
(`order by created_at desc`).

## 5. Kurallar ve sınırlar

| İstek | Dosya | Şu anki değer |
|---|---|---|
| Sınıf eşikleri (sayılan krediye göre 1., 2., 3. sınıf) | [MatchCalculator.java:43](../backend/src/main/java/tr/edu/yalova/intibak/record/MatchCalculator.java#L43) | `SECOND_CLASS_FROM = 30`, `THIRD_CLASS_ABOVE = 60` |
| Başarısız sayılan notlar | MatchCalculator.java, `FAILING` | `FD, FF, DZ` |
| Ad karşılaştırmada ortak ders sayılan kelimeler | MatchCalculator.java, `COMMON_COURSE_WORDS` | türk dili, atatürk, inkılap |
| Öğrencinin en fazla ders sayısı | [RecordService.java:50](../backend/src/main/java/tr/edu/yalova/intibak/record/RecordService.java#L50) | `MAX_SOURCE_COURSES = 200` |
| Kredi / AKTS üst sınırı | RecordService.java, `MAX_NUMBER` | `999.9` |
| Yüklenen belge boyutu | [application.properties:26](../backend/src/main/resources/application.properties#L26) ve [RecordDocumentService.java:29](../backend/src/main/java/tr/edu/yalova/intibak/record/RecordDocumentService.java#L29) | 30 MB (ikisi birlikte değişir) |
| Not dönüşüm tabloları, kayıt türleri, aktif yıl, kullanıcı adları | Kod değil: uygulamada **Ayarlar** menüsünden | |
| Eşleştirme kurallarının yazılı hali | [eslestirme-kurallari.md](eslestirme-kurallari.md) | Kod bu belgeye uyar; testleri `MatchRulesTest` |

Bir kural değişince ilgili testler kırmızıya döner; bu beklenir, test de yeni kurala göre güncellenir.

## 6. Veritabanına yeni sütun

1. `backend/src/main/resources/db/migration` altında sıradaki numarayla yeni dosya, ör. `V27__add_note_to_record.sql`:
   `ALTER TABLE intibak_record ADD COLUMN note VARCHAR(500);`
2. Entity'ye alan: [IntibakRecord.java](../backend/src/main/java/tr/edu/yalova/intibak/record/IntibakRecord.java)'ya
   `private String note;` ve getter / setter.
3. Backend yeniden başlatılır; Flyway V27'yi uygular. Hibernate tabloyla entity'nin uyumunu kontrol eder
   (`ddl-auto=validate`): biri unutulursa backend açılmaz ve hangi sütunun eksik olduğunu yazar.
4. Uygulanmış bir migration dosyası (V1–V26) **değiştirilmez**; her değişiklik yeni dosyadır.

## 7. Kütüphaneler

### Ekran (`frontend/package.json`)

| Kütüphane | Ne işe yarar |
|---|---|
| React 19 | Ekranlar bileşenlerden oluşur; veri değişince ekran kendini yeniler |
| MUI (Material UI) 9 | Hazır bileşenler: düğme, tablo, yazı kutusu, sekme, menü, tema |
| React Router 8 | Adresler (`/kayitlar`, `/ayarlar/…`) ve sayfalar arası geçiş, kaydedilmemiş değişiklik sorusu |
| Emotion | MUI'nin stil altyapısı (`sx` ile yazılan stiller) |
| Vite | Geliştirme sunucusu (anında yenileme) ve derleme |
| TypeScript | Tip kontrolü: yanlış alan adı ya da tip derlemeden önce yakalanır |
| Vitest, Testing Library | Ekran testleri: ekrana kullanıcı gibi tıklar, yazar, sonucu kontrol eder |
| ESLint | Kod denetimi (kullanılmayan değişken, React hook kuralları) |

### Sunucu (`backend/pom.xml`)

| Kütüphane | Ne işe yarar |
|---|---|
| Spring Boot 4 (Web MVC) | REST API: `@RestController`, `@GetMapping` |
| Spring Data JPA (Hibernate) | Tablo ↔ Java sınıfı eşlemesi ve metot adından sorgu |
| Spring Security | Giriş, oturum, rol kontrolü; şifreler BCrypt ile saklanır |
| Spring Validation | Girdi kontrolleri |
| Flyway | Veritabanı şemasını sürüm sürüm kurar (V1–V26) |
| PostgreSQL JDBC | Veritabanı sürücüsü |
| Apache POI | Word şablonunu doldurma, Excel ders planını okuma, DOCX ders içeriğini okuma |
| PDFBox | PDF ders içeriğini okuma |
| JUnit 5, Mockito, AssertJ | Backend testleri |
| Testcontainers | Testlerde gerçek PostgreSQL'i Docker'da açar |

Kütüphane eklemek internetten indirme ister: ekran için `frontend` klasöründe `npm.cmd install <ad>`, sunucu için
`pom.xml`'e `<dependency>` eklenip backend yeniden başlatılır. Çıkarmak için aynı satır silinir, kullanıldığı yerler
derleyicinin gösterdiği hatalardan bulunur.

## 8. Word çıktısı

- Şablon: [intibak-sablon.docx](../backend/src/main/resources/templates/intibak-sablon.docx). Sabit yazılar ve
  biçim (yazı tipi, kenar boşluğu, logo) Word'de açılıp düzeltilir; kod değişmez.
- Şablonu dolduran kod: [WordFormExporter.java](../backend/src/main/java/tr/edu/yalova/intibak/export/WordFormExporter.java);
  hangi alanın nereye yazıldığı [sablon-rehberi.md](word-cikti/sablon-rehberi.md)'de.
- Çıktının sürüm numarası ve kilit: [RecordWordService.java](../backend/src/main/java/tr/edu/yalova/intibak/record/RecordWordService.java).

## 9. Deneme (1 Aralık 2026, test sitesinde)

- `theme.ts`'deki ana renk `#3a8abf` → `#2e7d32` yapıldı: giriş ekranındaki "Giriş yap" düğmesi sayfa yenilenmeden,
  1–2 saniyede yeşile döndü. Dosya eski haline getirilince düğme yine maviye döndü.
- 3. bölümdeki arama komutu "Yeni kayıt" yazısının geçtiği dosyaları buldu.
