# Çalışma süreci ve kararlar

Bu belge iki iş görür:
1. Proje raporu için kaynak: ne yapıldı, hangi sırayla, hangi kararla, denerken neler çıktı.
2. Yeni bir sohbete (ya da projeye yeni katılan birine) devir notu: okuyan, işin tam ortasından devam edebilmeli.

Bir adım (yol haritası adımı ya da düzeltme) bitince güncellenir: "Şu anki durum" yenilenir, "Günlük"e kısa bir
kayıt eklenir; mümkünse kodla aynı commit'te. Ayrıntılı test sonuçları `docs/testing/test-plan.md`'de, kalan işler
`docs/acik-isler-rehberi.md`'de (yol haritası). `docs/durum-raporu.md` ve `docs/testing/test-raporu.md` sadece bir aşama bitince (haftada bir)
güncellenir. Belgede yazan sayılar ve durumlar hafızadan değil, dosyadan ya da komut çıktısından okunarak yazılır.

Son güncelleme: 8 Aralık 2026 (akşam).

---

## 1. Yeni sohbete başlarken

### Okuma sırası
1. Bu belge (özellikle "Şu anki durum" ve "Çalışma kuralları").
2. `docs/acik-isler-rehberi.md`: **yol haritası** (8 Aralık'tan beri). Kalan her iş burada; biten madde özet tabloda ✅ alır.
   `docs/roadmap.md` eski adımların ve cevaplanan soruların (S…) kaydı olarak durur.
3. `docs/durum-raporu.md`: biten / kalan özet.
4. `docs/change-requests-2026-11-28.md`: isteklerin kendisi.
5. `docs/eslestirme-kurallari.md`: eşleştirme kuralları (kural 1–7).
6. `git log --oneline -20` (dal: `feature/requirements-update`).

### Şu anki durum (8 Aralık 2026, akşam)
Bu bölüm her adımda baştan yazılır; geçmiş "Günlük"te (bölüm 8) ve "Zaman çizelgesi"nde (bölüm 4) durur.

**Ortam**
- **Dal:** `feature/requirements-update` (test sitesi klasörü). 8 Aralık akşamı origin'e gönderildi
  (`b2a0e6c`'ye kadar); sonraki push ve asıl siteyle birleştirme kullanıcı isteyince.
- **Test sitesi:** ekran 5176, sunucu 8081, veritabanı `intibak_sistemi_test` (Flyway V28). Sunucu bir terminal
  sekmesinde `& .\.claude\test-backend.cmd` ile başlatılır; Docker Desktop açık olmalı.
- **Asıl site:** 5173 / 8080 / `intibak_sistemi` (Flyway V19). Dokunulmaz; V20–V28 birleştirmeden sonra eklenir.
- **Testler (8 Aralık, akşam):** backend 423 (gerçek PostgreSQL testleri Docker ister), frontend 394; lint ve tip kontrolü
  temiz. Playwright ana akış (E2E) 1/1 geçti: test sitesi açıkken `npm run e2e` (`E2E_PASSWORD` ile). GitHub Actions
  her push'ta hepsini çalıştırır.
- **Test planı** (`docs/testing/test-plan.md`, 8 Aralık sayımı): 421 satır; 326 ✅, 38 ⬜ yapılmadı, 14 ❓ karar
  bekliyor, 5 ⚠️/🟡 kısmen.

**Son yapılanlar (8 Aralık)**
- Açık PR'ın (inceleme PR'ı) kararı verilmiş kısımları dala alındı (`659b2aa`): V27 (Yalova dersinin yarıyılı ve T/U+L
  saatleri kayıt anında saklanır), Word çıktısını silme, aynı öğrenci sorgusu POST gövdesiyle (TC adreste değil),
  PDF'lerin korumalı açılması, girişsiz istekte 401 (A5), görünen ad boşlukları ve 200 sınırı (A7'nin çoğu), Excel'e
  aktarma adresinin silinmesi (A12), I–X Roma rakamları, DEVAMSIZ = DZ, çift tıklama korumaları. PR'daki giriş kilidi,
  aralık ve kod engelleri alınmadı; yerlerine aşağıdaki kararlar yazıldı. Kayıt açılınca önerileri kapatma S20 ile
  reddedildi. PR'ın belge değişiklikleri alınmadı.
- S20 ve S21 yazıldı (`1ca6583`): kendiliğinden yazılan öneriler formu "değişti" yapmaz; "elle boşaltıldı / elle
  seçildi" işareti V28 ile kaydedilir ve kayıt açılınca geri okunur.
- PR'da açık kalan üç maddenin kararı verildi ve yazıldı (`4c48fd8`):
  - SEC-02: bir bilgisayardan bir role 5 dakikada 5 yanlış şifre girilirse o bilgisayar o rol için 5 dakika bekler
    (doğru şifre de kabul edilmez, Türkçe mesaj). Başka bilgisayardaki kullanıcı girebilir. Şifre sıfırlanınca rolün
    bütün bekleme sayaçları silinir. Rolün tamamını kilitlemek reddedildi: biri bilerek gerçek kullanıcıyı dışarıda
    bırakabilirdi.
  - SC-15: öğrencinin not tablosunda üst üste binen ve uçları değen aralıklar (73-80 / 80-89) sarı uyarı verir, kayıt
    engellenmez. Hesap her harfin üst puanını kullandığı için sonuç bozulmaz.
  - S9: ders planında aynı yarıyıl ve grupta tekrar eden kod, dil uyarısı gibi tablonun üstünde uyarı verir; kayıt ve
    Excel yüklemesi engellenmez. Boş kodlar ve XX'li yer tutucular sayılmaz. Test sitesindeki üç planda böyle kod yok.
- CI'da kalan Word adı testi düzeldi (`4cdf393`): test, şablondaki büyük harf biçimini bilgisayarın diliyle okuyordu
  (İngilizce makinede i → I). Kodda hata yoktu.
- API ve güvenlik testleri (`ApiContractTest`, `SecurityTest`), KVKK ve `npm audit` kontrolleri; gereksiz 6 test silindi.
- PDF yüklenirken açılıp en az bir sayfası olduğu kontrol edilir; yarım inmiş, bozuk ya da açılış şifreli PDF
  kaydedilmez. Taranmış (resim) PDF kabul edilir.
- Girişsiz "çıkış" isteği 204 döner (standart davranış, kabul edildi). Kullanıcı kendi rolünün şifresini
  sıfırlayabilir (API-17, değişiklik yok). TC kutusu 11 hanede durur.
- Eşleştirme ekranı: kayıt yüklenince plan sorgusu yeniden yapılır (yanlış "plan yok" yazısı düzeldi), sorgu
  başarısızsa "Ders planı alınamadı … Tekrar dene" çıkar. Kural 1 ile boş kalan kutunun altında neden yazar ("FZK151
  Physics 1 İngilizce olduğu için önerilmedi."). Dar ekranda (lg altı) her satır ikiye iner: üstte öğrencinin dersi,
  altta Yalova dersi, not ve tik. Biçimi yanlış öğrenci notu (101, A1, -5) anında kırmızı olur ve nedeni yazar.
- Ders planı ekranı: adı ile Dil sütunu uyuşmayan dersler tablonun üstünde uyarı olarak listelenir (kayıt engellenmez).
  Test sitesindeki üç planda (465 ders) böyle ders yok.
- 2025-2026 planı resmi müfredatla karşılaştırıldı: BSM800 test veritabanından silinince bütün yarıyıl toplamları tuttu.
  Kodsuz "Mobil Uygulama Geliştirme"ye BSM332'nin içeriği kopyalandı (test veritabanı).
- İki transkriptle uçtan uca deneme yapıldı (test sitesi). İki kayıt kullanıldı: kayıt 13 "Deniz Örnek" (27 ders, beklenen
  sonuçlar `.claude/test-belgeleri/beklenen.md`) ve kayıt 15 "Ece Yılmaz" (14 ders, ekrandan elle girildi).
  - **Çalışanlar:**
    - Öneriler, kural 1 notları, FF/FD ve BL uyarıları beklenenle uyuştu.
    - Çoğa-bir (FIZ101 + FIZ103 → FZK151) kredi ağırlıklı ortalamayla AA verdi.
    - FF alınan Calculus satırı boşaltılınca MAT151 kendiliğinden CB alınan satıra geçti.
    - Kredi 33 → 2/3 doğru hesaplandı. Kayıt sayfa yenilenince korunuyor.
    - Transkript yüklendi. Bozuk PDF ve PDF olmayan dosya Türkçe mesajla reddedildi.
    - Word'e sadece tikli satırlar girdi; kayıt Word'den sonra kilitlendi ve kilitli kayda belge yüklenemiyor.
    - Ayarlar sayfaları ve tablet/telefon görünümü düzgün.
  - **Bulunanlar:**
    - Word satırları yarıyıl sırasında değil, eşleşmelerin oluşturulma sırasında.
    - Bir değişiklikten sonra eşleştirmedeki Not sütunu yaklaşık 1 saniye eski sonucu yanlış satırlarda gösteriyor.
    - "+ Ders ekle"ye basınca imleç yeni satıra geçmiyor.
    - Kayıt listesi 1440 piksel genişlikte sığmıyor; Durum sütunu ve düğmeler için yana kaydırmak gerekiyor.
    - 8 karakterlik kodlar (TBMAT112) Kod sütununa sığmıyor.
    - Ekli Türkçe kelimeler ve eksik eş anlamlılar yüzünden öneri gelmeyen dersler var: "İstatistiğe", "Electronic"
      (S19'a eklenecek).
    - Seçmeli havuzdaki dersin (Mobil Uygulama Geliştirme) Word'de Yalova yarıyılı boş kalıyor.
  - **Denenmeyenler:**
    - Ekrandaki "Yükle" düğmesi (dosya seçme penceresi otomatik açılamadı; yükleme API ile yapıldı).
    - Word'ün gözle kontrolü (W-08).
    - "Düzenlemeyi Aç".

**Sıradaki işler (öncelik sırasıyla, 8 Aralık taramasına göre)**
1. Uçtan uca denemede bulunanlar: Word satır sırası, Not sütunundaki gecikme, yeni satıra imleç, kayıt listesi
   genişliği, uzun kodlar. Düzeltmek için kullanıcı onayı gerekiyor.
2. Eşleştirme ekranının eksik testleri: FE-C-10, FE-C-23, E2E-04, E2E-06; sonra ST-*, UP-*, NF-01…06.
3. Asıl siteye geçiş için tek kontrol listesi: önce yedek, sonra birleştirme (V20–V28), BSM800'ü silmek, "Mobil
   Uygulama Geliştirme"ye BSM332 içeriğini kopyalamak.

**Karar bekleyenler (kullanıcıyla birlikte verilir; kod yazılmaz)**
- Hesap: S15 (sınıf hesabı; şimdilik 30/60 kredi), S1 (kredi oranı; şimdilik "yarısından az" uyarısı), öğrencinin not
  tablosu boşken harf notları (kayıt 12'de kredi 0), S8 (YT, M, YZ, BZ), CB-06/07 (birleştirilen derslerde FF / DZ),
  PT1-05 (küsuratlı puan), tekrarlanan ders (Calculus I).
- Eşleştirme: NM-06, NM-08…10 (ad karşılaştırma örnekleri).
- Word: kaydın planı eşleşmelerin geldiği plandan farklıysa yarıyıl boş kalıyor (kayıt 11); A17 (sayfa taşınca başlık
  tekrarı).
- Diğer: ST-12 (iptal edilen kayıt), SEC-03 (sıfırlanan hesaba ilk giren şifreyi belirler), küçük işler A7 (kalan
  kısmı), A15. Açık PR'ın
  kapatılması da kullanıcının kararı (kararlı kısımları dala alındı).
- Mevzuattan gelen, henüz konuşulmamış konular (8 Aralık taraması):
  - S16 Yabancı Dil dersleri: Senato Esasları 5/b'ye göre Türk Dili ve Atatürk İlkeleri gibi kredisine bakılmadan eşdeğer;
    kodda doğrudan kabul sadece "türk dili / atatürk / inkılap" adlarında.
  - S17 DC/DD "şartlı" mı: konuşuldu ama mevzuat özetinde şart yok; sistem şartsız sayıyor.
  - S18 Af ile gelenlerin planı: Af esasları "güncel müfredat" diyor; sistem plan yılını kayıt yılından hesaplıyor.
  - S19 Eş anlamlı sözlükte eksik çiftler (tasarım–design, devre–circuits, mobil–mobile).

**Kullanıcının yapacakları**
- Word çıktısına gözle bakmak (W-08; bu bilgisayarda Word / LibreOffice yok).
- Karar listesini danışmana götürmek; push ve birleştirme onayı.
- Lisans: MIT önerildi, danışman onayından sonra karar verilecek; dosya henüz yok.

**Kapsam notları**
- Teslim 28–30 Aralık 2026 civarı. Ürün işi, ek test ve belge çoğaltmanın önünde.
- Bu dönem yapay zekâ olacaksa sadece yerel model (Ollama/Qwen; KVKK); önce elle giriş kusursuz olmalı.
- Çok fakülte desteği en son iş. Tezde "yapay zekâ nerede kullanıldı" bölümü (5.3) yok. Üniversite listesi sadece
  YÖK'ten gelir, elle ekleme ekranı yok.
- Tez dönemi (Ocak–Nisan 2027) için aday fikirler `docs/roadmap.md` bölüm 7'de: emsal hafızası, yerel modelle okuma,
  anlam benzerliğiyle eşleştirme, güven skoru. Hiçbiri karar değil, teslimden önce başlanmaz.
- Bitti: 0.1–0.5, 1.1, 1.2, 1.5, 1.6, 1.7, 2.1–2.6, 3.1–3.6, 4.1–4.3, 5.1, 5.2, 5.4. Yarım: 1.3 (S8 bekliyor), 1.4
  (S9 bekliyor), 5.5 (Word testleri ve E2E bitti; W-08 elle bakılacak). Kaldırıldı: 5.3.

### 3.x için önceden onaylanmış kararlar
- **3.1 çoğa-bir:** Aynı Yalova dersi ikinci bir derse seçilince satırlar birleşir; birleşik satırdaki bütün Yalova
  dersleri kaldırılınca dersler ayrı satırlara döner. (Yapıldı.)
- **3.2 otomatik tamamlama:** (Yapıldı.) Kutu boşken bütün liste dökülmez. Kod başından arama (`BSM3` yazınca BSM3… dersleri) ve
  adla arama. Test planında AC-05.
- **3.3 onay tiki:** (Yapıldı.) "Sayıldı mı?" yerine küçük bir tik. 5 Aralık'ta değişti: tik hiçbir zaman kendiliğinden
  işaretlenmez, hoca koyar; sistem sadece kaldırabilir (FE-C-14).
- **3.4 üstte sabit panel:** (Yapıldı.) Toplam kredi, önerilen sınıf ve gerekçesi; değerler sunucudan gelir, 30/60 ekranda yazılı
  olmaz.
- **3.5 kredi kontrolü:** (Yapıldı.) Gelen derslerin toplam kredisi, eşleştiği Yalova derslerinin toplam kredisinin yarısından
  azsa satır kırmızı olur (S1'in geçici kuralı). Bir tarafta kredi yoksa AKTS'ye bakılır; ikisi de yoksa kontrol
  yapılmaz. Kırmızı satır kaydı engellemez ve "sayılır / sayılmaz" önerisini değiştirmez (S2). Hesap sunucuda yapılır;
  `eslestirme-kurallari.md`'de kural 6 güncellenir.

---

## 2. Proje ve ortamlar

### Proje
Yalova Üniversitesi Bilgisayar Mühendisliği için intibak (ders denklik) sistemi. Başka üniversiteden gelen öğrencinin
aldığı dersler Yalova ders planıyla eşleştirilir, notlar dönüştürülür, öğrencinin yerleşeceği sınıf önerilir ve resmi
intibak formu Word olarak üretilir.

- **Backend:** Spring Boot 4.1.1, Java 21, PostgreSQL 17 (Docker), Flyway, Hibernate (`ddl-auto=validate`).
- **Frontend:** React, Vite, TypeScript, MUI; testler Vitest.
- **Mevzuat:** YÖK yatay geçiş yönetmeliği, Yalova Üniversitesi Yatay Geçiş Yönergesi (Senato 08.03.2011/39) ve
  Yalova Üniversitesi intibak esasları (Senato 22.06.2023/261). PDF'ler ve özetleri depoda değil, yerel
  bilgisayardadır.

### İki ayrı site
Asıl site istekler bitene kadar olduğu gibi kalır. Bütün değişiklikler ayrı bir kopyada yapılır ve denenir.

| | Asıl site | Test sitesi |
|---|---|---|
| Klasör | `C:\projeler\intibak-sistemi` | `C:\projeler\intibak-sistemi\.claude\worktrees\completed-planned-tasks-f32172` |
| Dal | `feature/icerik-karsilastirma` | `feature/requirements-update` |
| Ekran | `localhost:5173` | `localhost:5176` |
| Sunucu | `localhost:8080` | `localhost:8081` |
| Veritabanı | `intibak_sistemi` | `intibak_sistemi_test` |

- İki klasör, git'in "worktree" özelliğiyle aynı deponun iki ayrı kopyasıdır; her biri kendi dalındadır.
- İki veritabanı aynı Docker PostgreSQL sunucusunun (`intibak-sistemi-postgres-1`, port 5433) içindedir ama
  birbirinden ayrıdır.
- Test veritabanındaki ders planları asıl siteden kopyalandı (1 Aralık 2026). Asıl veritabanı salt okunur bir
  oturumla okundu (`set default_transaction_read_only = on` ve `\copy (select ...) to`); test veritabanına tek
  işlemde yazıldı (hata olursa hiçbir şey değişmez). V22'nin `elective_type` sütunu asılda olmadığı için V22'deki
  kuralla dolduruldu.
- Test sunucusunu `.claude\test-backend.cmd` başlatır: `SERVER_PORT=8081` ve test veritabanının adresini verir,
  veritabanı şifresini asıl klasördeki `.env`'den okur. Test ekranı `API_TARGET=http://localhost:8081` ile
  çalışır (`vite.config.ts` bu değişkene bakar). İkisinin tanımı `.claude\launch.json`'da. `.claude` klasörü git'e
  girmez.
- Test veritabanı 28 Kasım'da kuruldu ve `docs/ders-planlari/` altındaki Excel'lerle dolduruldu (2021-2022 ve
  2025-2026). Bu yüzden içinde ders içerikleri yoktur.

### Bir değişikliği denerken izlenen yol
1. Kod test klasöründe değiştirilir.
2. Otomatik testler: backend `.\mvnw.cmd -B test` (veritabanına dokunmaz), frontend `npm run lint`,
   `npx tsc -b --noEmit`, `npx vitest run`.
3. Sunucu tarafı değiştiyse test sunucusu yeniden başlatılır (Flyway yeni migration'ı test veritabanına uygular).
   Sağlık kontrolü: `curl http://localhost:8081/api/health`.
4. Test sitesinde elle deneme:
   - "Üye 2" rolüyle giriş: şifresi boş olan rolde ilk giriş şifreyi belirler. Tarayıcıda `/api/auth/csrf`, sonra
     `/api/auth/login`'e `{role: 'UYE_2', password: <rastgele UUID>}` ve çerezdeki XSRF değeri gönderilir. Şifre hiçbir
     yere yazılmaz.
   - Gerekirse deneme kaydı açılır, ekran denenir, kaydedilir.
   - Değiştirilen ayar (plan, tür vb.) eski haline getirilir.
5. Temizlik:
   - Deneme kaydı silinir: önce `intibak_document`, `intibak_export`, `intibak_unlock`, sonra `intibak_record`
     (eşleştirmeler ve dersler kendiliğinden silinir).
   - `update app_user set password_hash = null where role = 'UYE_2'`, çıkış (`/api/auth/logout`).
   - Veritabanı komutları: `docker exec intibak-sistemi-postgres-1 psql -U <kullanıcı> -d intibak_sistemi_test`;
     kullanıcı adı konteynerin `POSTGRES_USER` değişkeninden okunur.
6. Commit (bir düzeltme = bir commit), ardından belgeler (`docs:` commit'i), sonra `git push origin`.

Asıl veritabanında sadece okuma yapılır (karşılaştırma için `select`). Yazma, silme ya da migration yapılmaz.

---

## 3. Çalışma kuralları

- **Önce plan, sonra onay, sonra tek değişiklik, ayrı commit.** Plan sade Türkçeyle anlatılır; onay gelmeden kod
  değişmez. Soru olarak sorulan şeye cevap verilir, iş başlatılmaz.
- **Asıl site bozulmaz.** 5173, 8080 ve `intibak_sistemi` olduğu gibi kalır. Dal birleştirme (merge) sadece açık onayla.
- **Sadece bu projede kararlaştırılan kurallar** uygulanır. Başka projelerden ya da genel bilgiden kural eklenecekse
  önce sorulur.
- **Önce kaynağa bakılır, sonra sorulur.** Verilen belgeler, mevzuat ve önceki kararlar okunmadan soru listesi
  çıkarılmaz; cevaplanmış soru yeniden sorulmaz.
- **Belgelerde kişi adı ve kişisel bilgi olmaz.** "Şu kişi dedi" yerine gereksinim yazılır. Kod yorumları için de
  aynı.
- **Gerçek öğrenci verisi dış servislere gitmez** (KVKK). Test verisi uydurmadır.
- **Test şifresi ve kimlik bilgisi yazılmaz**, ekrana basılmaz.
- **Push sadece `origin`'e** yapılır. Commit mesajları İngilizce, Conventional Commit; yapay zekâ ortak yazar satırı
  eklenmez.
- **Dosya indirmeden önce sorulur.** Güvenlik ayarları değiştirilmez.
- **Belge yükü hafif tutulur (1 Aralık).** Teslim 28–30 Aralık; belgeler adım bitince, kısa ve mümkünse kodla aynı
  commit'te güncellenir. Durum raporu ve test raporu haftada bir. Aynı sayı birden çok belgeye kopyalanmaz.
- **Adım numarası tek başına yazılmaz.** Kullanıcıya bir adım, soru ya da açık kalan anlatılırken numaranın yanına ne
  olduğu yazılır: "5.5" değil, "5.5 (Word çıktısı testleri ve ana akışın uçtan uca testi)".
- **Uzun vadeli sıra:** önce elle giriş kusursuz olur (adım 1–5), sonra yerel yapay zekâ ile transkript okuma
  (Qwen / Ollama), en son başka fakülte ve bölümlerin de kullanabilmesi. Son ikisi sorulmadan planlanmaz.

---

## 4. Zaman çizelgesi

### 23–25 Kasım: içerik karşılaştırma ve ilk sürüm (`feature/icerik-karsilastirma`, asıl site)
- Eşleştirme kuralları belgelendi; kural sonuçları komisyonun değiştirebileceği öneri oldu (`422518d`), sınıf önerisi
  de (`841dafd`).
- Yalova ders içerikleri planlara eklendi (UBYS'den alınan içerikler, `eb081e4`); içerik belgesi (PDF/DOCX) derslere
  bölünüyor (`5b892f3`).
- Not tabloları EK-1 düzeninde (`1e11ee0`); öğrencinin kendi not sistemiyle dönüştürme (`227e764`).
- Kayıt başına transkript ve içerik belgesi saklama (`dfd9b04`), Word çıktısı (`e306d7b`), Word arşivi (`cd456a2`).
- Hız: yazarken donma (`a81a292`) ve 200 dersli kaydın açılışta kilitlenmesi (`c4ddaf8`) düzeltildi.

### 28 Kasım: değerlendirme ve hazırlık (adım 0)
- 28 Kasım değerlendirmesinden çıkan istekler gereksinim olarak yazıldı (`docs/change-requests-2026-11-28.md`).
- Yol haritası ve test planı yazıldı (`a09c2cb`); test ortamı kuruldu (0.2, `2bfaf92`).

### 29 Kasım: Ayarlar ekranları ve öğrenci formu (adım 1 ve 2)
- 1.1 Aktif yıl: üç sütunlu tablo, anında yıl uyarısı, sunucuda tam sayı kontrolü, Enter ile kaydetme.
- 1.2 Kullanıcılar: iki rol aynı görünen adı alamaz (`e2bef15`), üst çubuktaki ad yenilemeden değişir.
- 1.3 Not tabloları: 100'lük tabloda 0–100 boşluksuz ve çakışmasız tam sayı aralıkları (`59ddf42`), "Değişiklikler
  kaybolacak" uyarısı (`e52ab5e`).
- 1.4 Ders planları: kod büyük harf, sınıfa göre dönem, sabit başlık, salt okunur içerik, düğme adları.
- 1.7 Ayarlarda Enter ile kaydetme, düğme adı "Güncelle".
- 2.1–2.3 Öğrenci formu: TC algoritması yazarken çalışır, bütün alanlar zorunlu, kayıt tarihi 2010–bugün arası;
  İngilizce hazırlık ve bölüm dili alanları kaldırıldı.
- 2.6 Kayıt yeniden kaydedilince notlar korunuyor (`616bac6`), "Yeniden hesapla" düğmesi (`73add22`), Word'ü alınmış
  kayıt kilitleniyor ve kilidi açan kaydediliyor (`3c75e7a`, `fcfa99d`, V20).
- 1.5 Kayıt Türleri: türler tabloda, her türün sınıf kuralı var (`42e37f5`, V21), Ayarlar sayfası (`11195ff`), Word'de
  kaydın kendi türü (`3505af5`).

### 30 Kasım: sınıf seçimi, eşleştirme ekranı ve ders planı düzeni (adım 2.5, 3.1, 1.4)
- 2.5 Formda yıl ve plan seçimi kalktı; kullanıcı sınıfı seçer (1/1, 2/3, 3/5), plan kendiliğinden gelir
  (`2b63397`); seçilen sınıf önerilenden farklıysa kırmızı uyarı (`e8608eb`).
- 4. sınıfa intibak yapılmaz: sunucu da sadece bu üç seçeneği kabul ediyor (`282b4d1`).
- S15 büyük açık soru olarak yazıldı (`b132b1f`).
- 3.1 Eşleştirme ekranı Word formu düzeninde (`71cf44b`).
- Ders planı tablosu ekrana sığıyor, boş Grup sütunu gizleniyor, başlıklar belirgin (`7f3bee1`).
- Seçmeliler Teknik / Sosyal diye ayrıldı: veritabanında tür (`1e69b33`, V22), ekranda iki sekme (`d5e54cc`).
- Rapor ve devir için bu belge yazıldı (`4d00b67`).

### 1 Aralık: Yalova dersi arama (adım 3.2)
- Kutu boşken liste açılmıyor; kodun başı ya da ad yazılınca uyan dersler çıkıyor, Enter ilk dersi seçiyor
  (`7015be4`).

### 1 Aralık: "Sayılır" onay tiki (adım 3.3)
- "Sayıldı" kutusu yerine "Sayılır" sütununda küçük yeşil tik. Kutunun "öneriyi izleme" davranışı zaten vardı; bu
  adımda görünüş değişti, yazılar "Sayılır tiki" diye düzeltildi ve davranış testlerle sabitlendi (`66e8428`).

### 1 Aralık: Kredi ve sınıf paneli (adım 3.4)
- Formun en üstünde panel (2 Aralık'tan beri sayfayla birlikte kayıyor, yanında ayrı "Onay ve kayıt" kutusu): sayılan kredi, önerilen sınıf ve gerekçesi, seçilen sınıf
  (`0ed3407`). Alttaki "Yerleşim" bölümü panele taşındı; ekranda sabit yazılı "<30 / 30-60 / >60" metni
  kaldırıldı, gerekçe sunucudan geliyor.

### 1 Aralık: Test veritabanına asıl planlar, kredi uyumu (adım 3.5)
- Asıl sitedeki üç ders planı içerikleriyle test veritabanına kopyalandı (kod değişmedi).
- Kredi uyumu: gelen kredi Yalova kredisinin yarısından azsa satır kırmızı, "Kredi uyumsuz" yazıyor; hesap sunucuda,
  öneriyi ve kaydı etkilemiyor (`371996e`). Kural belgesinde kural 6 güncellendi.

### 1 Aralık: Eşleştirme ve not çevirme testleri (adım 3.6)
- Test planındaki boş satırlar için 79 backend testi (`MatchRulesTest`) ve 2 ekran testi (`00d9204`). Hepsi ilk
  çalıştırmada geçti: bu kuralların kodunda yeni hata bulunmadı.

### 1 Aralık: Sol üst menü (adım 4.1)
- "İntibak Sistemi" ana sayfaya götürüyor; ☰ menüyü gizleyip gösteriyor ve ne yaptığını söylüyor; dar ekranda menü
  sayfanın üstünde açılıyor (`dad528b`). Telefonda sayfanın daralması (A4) ve Kullanıcılar tablosunun 700 px'te
  kayması (A8) kapandı.

### 1 Aralık: Sayfa yenilemeden güncelleme (adım 4.2)
- Başka bir üyenin değişikliği açık sayfalara yenilemeden geliyor (`d1c3f3e`): kayıt listesi, kayıt türleri, not
  tabloları, ders planları, formdaki açılır listeler. Kaydedilmemiş değişiklik varken ekrandaki tablo bozulmuyor.

### 1 Aralık: Aynı anda çalışma, oturum, sunucu kapalı, çift tıklama (adım 4.3)
- Kayda sürüm numarası (V23): iki kişi aynı kaydı değiştirirse ikincisi uyarı alır, değişiklik kaybolmaz (`4cf60ad`).
  Word çıktısında kayıt kilitlenir; aynı anda iki çıktı çakışmaz. Sonuç mesajı Kaydet'in altında (`c50b8ea`). Çift tıklama
  korunuyor (`9f4bc02`). Oturum düşünce yeniden giriş penceresi, sunucu kapalıyken Türkçe uyarı (`36089a2`).

### 1 Aralık: Türkçe hata mesajları, sunucu tarafı (adım 0.5'in yarısı)
- Bozuk istek, yanlış değer, olmayan tarih ve beklenmeyen hata için Türkçe, alan adını söyleyen mesaj (`733ec30`).

### 1 Aralık: Gerçek veritabanıyla testler (adım 0.3)
- Testcontainers ile 11 test (`ed732d5`): migration'lar, başlangıç verisi, kısıtlar, aynı anda kaydetme ve Word çıktısı.
  TC için eksik veritabanı kısıtı V24 ile eklendi.

### 1 Aralık: GitHub'da otomatik testler (adım 0.4)
- `.github/workflows/ci.yml` (`e6afc03`): her push'ta backend ve frontend testleri GitHub'da çalışıyor.
- İlk çalışma Word'deki "büyük harf" yazının Türkçe olmayan bilgisayarda yanlış okunmasını yakaladı (`f496f0a`, `ba7ab3f`).

### 1 Aralık: Kaydın tamamı gerçek veritabanında (analiz önerisi 1)
- `RecordPersistenceTest` (`345e4d4`): dersler, eşleştirmeler, konular, not tablosu kaydedilip okunuyor ve
  değiştiriliyor; dolu kayıttan Word. Test planında IT-01, IT-02 (ve zaten sınanan IT-07) kapandı.

### 2 Aralık: Üniversite / fakülte / bölüm listesi (adım 1.6)
- YÖK Atlas'tan (2026 YKS kılavuzu) alınan liste V25 ile yüklendi. Ayarlar'da sekmesi yok; liste sadece okunur ve
  formdaki açılır kutuda kullanılır (2.4). Kayıtlar listeye bağlı değil.

### 1 Aralık: Test kalite analizi
- `docs/testing/test-kalite-analizi.md`: testlerin türleri, kapsam (backend satır %90,8 / dal %80,4; frontend satır
  %58,2 / dal %53,5), mock'ların gizleyebileceği hatalar, eşleştirme kurallarında mutation denemesi (%96), sınanmayan
  kurallar, tekrar eden testler, süreler. Kod ve test değiştirilmedi.

### 1 Aralık: Sunum rehberi (adım 5.4)
- `docs/sunum-rehberi.md` (`96353cd`): renk, sorgu, kural, kütüphane ve Word şablonunun yerleri; test sitesinde renk
  değiştirme denendi.

### 1 Aralık: Veritabanına bağlanma belgesi (adım 5.2, yarım)
- `docs/veritabani-baglanti.md` (`787b2df`): DBeaver / pgAdmin adımları, salt okunur bağlantı, sunum sorguları,
  yedek alma ve geri yükleme. Test veritabanında denendi; araçlar kurulu olmadığı için ekranlı deneme kaldı.

### 1 Aralık: Test raporu (adım 5.1)
- `docs/testing/test-raporu.md` (`cddf384`): 391 test satırının durumu bölüm bölüm sayıldı; bulunan 20 hata türlerine
  göre ayrıldı, karar bekleyen testler ve bilinen riskler listelendi.

### 1 Aralık: Ortak uyarı yapısı ve kaydedilmemiş değişiklik uyarısı (adım 0.5 bitti)
- Bütün ekranlarda aynı hata özeti; Kaydet / Güncelle hata varken kapanmıyor, maddeye basınca kutuya gidiliyor (`170757a`).
- Kaydedilmemiş değişiklik varken başka sayfaya geçerken, çıkışta ve sayfa kapatılırken soruluyor (`f2ef1ce`; A2, A9).

### 2 Aralık: Form üst kutuları ve görünüm
- Onay kutusu ve Kaydet / Word düğmeleri formun en üstüne, kredi kutusunun yanındaki ayrı kutuya taşındı; öğrencinin
  not tablosu ile seçilen PT tablosu yan yana (`02123ae`, `00e000d`). Sistem yazı tipi, düğmelerde büyük harf yok,
  başlık ve boşluklar eşitlendi (`04b9e2c`, `43ba7fe`).

### 3–4 Aralık: Eşzamanlı düzenleme ve eski cevaplar
- Ders planı ve not tablosunda sürüm koruması (V26): başkası değiştirdiyse eski ekrandan kaydetme reddedilir, yazılanlar
  ekranda kalır. Kayıt güncellemede sürüm artık zorunlu. Satır silmede "Geri al". Ayar ekranlarında ve formda geç gelen
  eski cevap yeni sonucu ezmiyor; üniversite önerileri yüklenemezse "Tekrar dene" uyarısı (`636061f`, `ed318ef`).

### 4–5 Aralık: Eşleştirme önerileri, tik kuralı, DZ / BL
- Ders adından dil önerisi (`a4ba79d`); düğmesiz eşleştirme önerisi ve "Eşleşme" sütunu (`89c1a22`); sayılan kredi
  tablo başlığında sabit (`bc3c949`); DZ her tabloda DZ, DZ ve BL "tabloda yok" uyarısı vermez (`5effba8`).
- Tik hiçbir zaman kendiliğinden konmaz, isme göre öneri kesik çerçeveli, liste yarıyıl sırasıyla (`6de9502`).
  Önce isme göre tahmin bu dönem için kaldırılmış, sonra kullanıcının kararıyla "kutuya yazılan ama tiksiz öneri"
  olarak geri getirilmiştir.
- İçerik karşılaştırma paneli kapalı başlar, adı farklı satırda simge turuncu. Plandan silinen dersin Word'de
  yarıyıl ve T / U+L'si boş kalır (test eklendi). 27 derslik kurgusal örnek transkript (test sitesinde kayıt 13) ile
  ekranda denendi; örnek PDF iki sayfaya düzeltildi (`.claude/test-belgeleri`, git'e girmez).
- Word içeriği kontrol edildi (kayıt 11): sınıfı sonradan 3'e çevrilen kayıtta eşleşmeler 2025-2026 planından, Word'ün
  yarıyıl / saat bilgisi kaydın planından (2022-2023) okunduğu için BSM227, KRY102, BSM228 satırlarında yarıyıl boş.
  Karar bekliyor. Word'ün görsel kontrolü (W-08) bilgisayarda Word / LibreOffice olmadığı için elle yapılacak.
- BSM800 (2025-2026 planında 3. yarıyıl, "Mobil Uygulama Geliştirme", EN, içeriksiz) asıl sitedeki plandan geliyordu;
  nereden geldiği bilinmiyor, eski planlarda yok. Kullanıcının kararıyla test veritabanındaki plandan silindi
  (159 → 158 ders, diğer satırlar aynı, hiçbir kayıt kullanmıyordu). **Asıl sitedeki planda hâlâ var; birleştirmeden
  sonra Ayarlar > Ders Plan ve İçerikleri'nden silinecek.** Gerçek ders, 2025-2026'da kodsuz ve içeriksiz duran teknik
  seçmeli "Mobil Uygulama Geliştirme"dir (2021 / 2022 planlarında BSM404 / BSM332, içerikli).
- 2025-2026 planı resmi öğretim planıyla (PDF) karşılaştırıldı: BSM800 silindikten sonra 1-7. yarıyıl kredi / AKTS
  toplamları aynı (18/28, 21/32, 23/31, 23/29, 21/29, 20/31, 17/30); 8. yarıyıl ekranda 60 AKTS görünür çünkü iki İME
  grubu (gidenler / gitmeyenler, her biri 13 kr / 30 AKTS) birlikte listelenir. Toplam 240 AKTS.
- Kullanıcının kararıyla 2025-2026'daki kodsuz "Mobil Uygulama Geliştirme"ye BSM332'nin (eski planlarda aynı) içeriği
  test veritabanında kopyalandı. **Asıl sitede de birleştirmeden sonra aynısı yapılacak.**
- Uçtan uca test: `.claude\e2e-calistir.ps1` (git'e girmez) parolayı yerel dosyadan alıp Playwright'ı çalıştırır.
  5 Aralık'ta çalıştırıldı: ana akış testi geçti (1/1).

---

## 5. Kararlar ve gerekçeleri

Kararların tam listesi `docs/roadmap.md` "Cevaplanan sorular"dadır. Burada gerekçesi önemli olanlar:

- **4. sınıf yok (2.5, `282b4d1`).** Yatay Geçiş Yönergesi Madde 6/1 ilk iki ve son iki yarıyıla geçişe izin vermez;
  intibak esasları Madde 6/a intibakın 1, 2 ve 3. yıllara yapıldığını, 7. yarıyıldan itibaren yapılmadığını söyler.
  Bu yüzden formdaki seçenekler 1. sınıf 1. dönem, 2. sınıf 3. dönem, 3. sınıf 5. dönem. Not: öğrencinin başvurduğu
  yarıyıl ile intibakla yerleştiği sınıf farklı şeylerdir; az ders sayılırsa öğrenci 1. sınıfa da yerleşebilir.
- **S15 (açık).** Sistemin kural 7'si toplam Yalova kredisine bakar (30'dan az 1. sınıf, 30–60 2. sınıf, 60'tan fazla
  3. sınıf). İntibak esasları 6/b ise sadece eşdeğer sayılan zorunlu derslerin AKTS toplamını, planın zorunlu AKTS
  toplamının yarısının bir fazlasıyla karşılaştırır. Kodda bu hesap tek yerde (sunucu) tutulduğu için cevaba göre
  değiştirmek ekranı etkilemez.
- **S2: uymayan eşleşme engellenmez.** Satır kırmızı olur, uyarı verilir; karar komisyondadır.
- **S10: Teknik / Sosyal seçmeli.** Grup adında "teknik" geçen havuz teknik, diğerleri sosyal. 2025-2026 planındaki
  "üniversite seçmeli" sosyal sayıldı, çünkü asıl veritabanında karşılaştırınca eski planlardaki "sosyal seçmeli" ile
  aynı 48 ders çıktı (SSD101…SSD150). Tür veritabanında tutulur ki ileride bir kural gerekirse tahmine dayanmasın.
  Grup sütunu sadece dolu olduğu sekmede görünür; 8. yarıyıldaki "İME'ye gidenler / gitmeyenler" grupları kalır,
  çünkü o yarıyılın toplamları bu gruplarla hesaplanır.
- **S13 ve S14: kayıt koruması.** Sadece ad düzeltilip kaydedilince notlar değişmemeli; Word'ü alınmış kayıt
  kilitlenmeli, çünkü resmi belgeyle sistemdeki kayıt ayrışmamalı.
- **4.3 Aynı anda değiştirme: son kaydeden kazanmaz, ikinci kaydeden uyarılır.** Kayda sürüm numarası eklendi
  (V23, JPA `@Version`); ekran açtığı sürümü gönderir. Kilitleyip başkasını bekletmek yerine bu yol seçildi, çünkü
  kayıt açık bırakılıp unutulabilir. Uyarı kimin değiştirdiğini söyler; kullanıcı yenileyip değişikliğini yeniden
  yapar. Word çıktısında ise kısa süreli satır kilidi kullanıldı (çıktı numarası sırayla verilsin).
- **4.3 Oturum düşünce giriş ekranına atmak yerine pencere.** Test planı "giriş ekranına düşer, sessizce veri kaybı
  olmaz" diyordu. Giriş sayfasına gidilince formda yazılanlar silinirdi; bu yüzden sayfa yerinde kalıp üstünde
  aynı rolle yeniden giriş penceresi açılıyor. "Giriş ekranına dön" düğmesiyle giriş sayfasına da gidilebilir.
- **3.1 Word düzeni.** Komisyon resmi formu satır satır okur; ekran aynı düzende olunca karşılaştırma kolaylaşır.
  Veri yapısı değişmedi (öğrenci dersleri ve eşleştirmeler ayrı listeler), sadece ekran yeniden yazıldı.

---

## 6. Denerken bulunan hatalar ve çözümleri

| Ne oldu | Nasıl bulundu | Çözüm |
|---|---|---|
| Yazarken form donuyordu | Elle deneme | `a81a292`: hesap isteği yazma bitince gidiyor, eski cevap yenisini ezmiyor |
| 200 dersli kayıt açılırken sayfa saniyelerce kilitleniyordu | Büyük kayıtla deneme | `c4ddaf8`: MUI her yazı kutusu için ayrı `<style>` ekliyordu (400'ü aşkın kutu); animasyon tanımı bir kez ekleniyor |
| Komisyonun sınıf kararında API ile 4/7 gibi geçersiz sınıf kabul ediliyordu | API ile deneme | `282b4d1`: sunucu sadece üç seçeneği kabul ediyor |
| Yeni eşleştirme ekranında Yalova listesi açılınca 3 test çöktü ("MenuListContext is missing") | Otomatik testler | Listede MUI `MenuItem` yerine `<Box component="li">` |
| Windows'ta `matchBoard.ts` ve `MatchBoard.tsx` aynı dosya sayıldı, sayfa açılmadı | Test sitesi | Mantık dosyasının adı `matchRows.ts` oldu, Vite önbelleği için sunucu yeniden başlatıldı |
| Ders listesinde BSM492 ve STJ-401 iki kez çıkıyordu (eski ekranda da vardı) | Test sitesinde konsol uyarısı | Planda bu dersler iki İME grubunda duruyor; listede her ders bir kez gösteriliyor (`71cf44b`) |
| Ders planı tablosu laptop ekranında sağa kayıyordu | Ekran görüntüsü | `7f3bee1`: küçük sütunlar içerikleri kadar, kalan yer Ders adına |
| V22 ilk denemede açılmadı: iki kısıt aynı adı aldı | Test sunucusu açılırken Flyway hatası | PostgreSQL kolon CHECK'ine kendiliğinden `plan_course_elective_type_check` adını veriyor; ikinci kısıtın adı değişti. Migration tek işlem olarak geri alındığı için veritabanı bozulmadı |
| Test kaydı kaydedilemedi (400, "notu seçilen tabloda yok") | Test sitesi | Hata değil: deneme notları harfti, seçili tablo 100'lüktü; notlar sayıya çevrilerek denendi |
| 3.2'de yazılan metin her harfte siliniyor, liste hiç açılmıyordu | Otomatik testler (5 test düştü) | Eşleşmemiş satırın seçili dersleri her çizimde yeni boş dizi (`[]`) olarak veriliyordu; MUI bunu "değer değişti" sayıp metni siliyordu. Sabit bir boş dizi kullanıldı (`7015be4`) |
| Kodu yazıp Enter'a basınca ders seçilmiyordu | Test sitesinde elle deneme | Listede hiçbir satır işaretli gelmiyordu; ilk uyan ders işaretli geliyor (`autoHighlight`) |
| Planları test veritabanına kopyalama ilk denemede durdu ("identity column") | Kopyalama komutu | Plan numaraları veritabanınca verilen sütunlar; numaraları aynen almak için `OVERRIDING SYSTEM VALUE` eklendi. İlk deneme tek işlem olduğu için geri alındı, test veritabanı değişmedi |
| İçerikler dolunca seçmeli sekmelerinde tablo 4 px taşıyor | Kopyadan sonra 1366 px'te ölçüm | Ders adı kutusunun en küçük genişliği 172 → 164 px (`54c8710`); üç planın altı sekmesinde de taşma 0 |
| Kaydetme hatası sayfanın en üstünde çıkıyordu; Kaydet en altta olduğu için görünmüyordu | 4.3 çakışma denemesi | Sonuç mesajı Kaydet düğmesinin altında (`c50b8ea`) |
| Sunucu yeniden başlayınca 30 sn içinde giriş ekranına atılıyor, formda yazılanlar kayboluyordu | 4.3 incelemesi | Yeniden giriş penceresi (`36089a2`) |
| Kaydet'e iki kez hızlı basılınca yeni kayıt iki kez oluşabiliyordu | 4.3 incelemesi | Çift tıklama koruması (`9f4bc02`) |
| Word'deki "büyük harf" biçimli yazı, dili Türkçe olmayan bilgisayarda "İ" yerine "I" ile okunuyordu ("ÖĞRENCI", "GIRIŞ"). Yerelde Windows Türkçe olduğu için görünmüyordu | 0.4, CI'ın ilk çalışması | Okuyucu kütüphane (POI) büyütürken bilgisayarın dilini kullanıyor. Okuma süresince Türkçe veriliyor: Word formu testi (`f496f0a`) ve ders içeriği yükleme (`ba7ab3f`, yeni test İngilizce dille deniyor). Bütün backend testleri İngilizce dille de geçiyor |
| Hata özeti çıkıyor ama sayfa özete kaymıyordu (uzun kayıt formunda Kaydet en altta) | 0.5, test sitesi | Kaydet'e basınca düğme çift tıklama koruması için bir an kapanıp açılıyor; React odağı düğmeye geri verince tarayıcı sayfayı düğmeye geri çekiyordu. Özet açılınca odak özete taşınıyor (ekran okuyucu da özeti okur) (`170757a`) |
| `ErrorSummary.tsx` ile `errorSummary.ts` aynı klasörde karıştı ("Element type is invalid") | 0.5 | Windows dosya adında büyük-küçük harf ayırmıyor; yardımcı dosyanın adı `problems.ts` yapıldı |
| `tc_no` sütununda biçim kısıtı yoktu; 10 haneli TC doğrudan SQL ile girilebiliyordu | 0.3, DB-03 | V24: `chk_intibak_record_tc_no` (11 hane, 0 ile başlamaz). Asıl veritabanındaki tek kayıt kurala uyuyor (salt okuma sorgusu); birleştirmede migration sorun çıkarmaz (`ed732d5`) |
| Kaydedilen kaydın sürümü ekrana bir eksik dönebilirdi (sonraki kaydetmede yanlış uyarı) | Kod okurken | Kaydetme sonunda veritabanına yazılıp sürüm öyle okunuyor; test sitesinde art arda iki kaydetme sorunsuz |

---

## 7. Açık kalanlar ve sonraki işler

- **Sıradaki işler ve karar bekleyenlerin tam listesi:** bu belgenin başındaki "Şu anki durum" (8 Aralık akşam).
- **Karar bekleyen testler:** `docs/testing/test-raporu.md` bölüm 5 (PT1-05, CB-06/07, NM-08…10, DP-09, ST-12, SEC-03).
- **Cevap bekleyen sorular:** S1 (kredi oranı), S8 (BL, YT, M, YZ, BZ notları), S9 (aynı planda aynı kod), S15 (sınıf
  hesabı), S5 (kitap atıfları).
- **Küçük işler:** `docs/roadmap.md` "Açık kalanlar" (A1–A17).
- **Bilinen sınır:** Ekranda değiştirilen seçmeli türü, aynı planın Excel'i yeniden yüklenince grup adından yeniden
  hesaplanır.

---

## 8. Günlük

Her iş bitince en alta bir kayıt eklenir: tarih, ne yapıldı, commit'ler, nasıl denendi, ne kaldı.

- **30 Kasım 2026:** 3.1 eşleştirme ekranı (`71cf44b`); test sitesinde Programming I + Programming Lab → BSM151
  birleştirildi, ayrıldı, kaydedildi; deneme kaydı silindi.
- **30 Kasım 2026:** Ders planı tablosu ekrana sığıyor, boş Grup sütunu gizli, başlıklar belirgin (`7f3bee1`); 1366
  px'te bütün sekmelerde kayma yok.
- **30 Kasım 2026:** Test veritabanında içeriklerin ve bir dersin eksik olduğu görüldü; sebebi test veritabanının
  sadece Excel'den kurulması. Asıl veritabanı okunarak karşılaştırıldı, bir şey silinmemiş. Kopyalama önerisi onay
  bekliyor.
- **30 Kasım 2026:** Seçmeliler Teknik / Sosyal (`1e69b33` V22, `d5e54cc`); test veritabanında 2025 planı 48 / 48,
  SSD101'in türü değiştirilip kaydedildi ve geri alındı. Belgeler `cbff56b`, S10 cevaplandı.
- **30 Kasım 2026:** Bu belge yazıldı (`4d00b67`); yeni sohbette önce okunması ve her işten sonra güncellenmesi
  kararlaştırıldı.
- **1 Aralık 2026:** 3.2 Yalova dersi arama (`7015be4`). Test sitesinde yeni formda boş bir ders satırıyla denendi,
  kayıt açılmadı: kutu boşken liste kapalı, `BSM3` → 18 BSM3 dersi, `turk dili` → TDB101/TDB102, `bsm 151` +
  Enter → BSM151. Frontend testleri 135. Sırada 3.3.
- **1 Aralık 2026:** 3.3 "Sayılır" onay tiki (`66e8428`). Önce mevcut kod okundu: yeni satırın işaretli gelmesi ve
  komisyon dokunana kadar önerinin izlenmesi zaten vardı, eksik olan görünüştü. Tik küçük yeşil işarete çevrildi,
  "Sayıldı" geçen yazılar düzeltildi, iki test eklendi. Test sitesinde yeni formda denendi, kayıt açılmadı: Türk
  Dili 1 → TDB101, not 40 (FD) → tik boşaldı; 85 → tik geri geldi; tike tıklayıp not 90 yapılınca tik boş kaldı
  (komisyonun kararı korundu). Frontend testleri 137. Sırada 3.4.
- **1 Aralık 2026:** 3.4 kredi ve sınıf paneli (`0ed3407`). Sınıf önerisinin zaten sunucuda hesaplandığı ve gerekçe
  metniyle geldiği görüldü; panel sadece bunu gösteriyor. Sayfanın altında ekrana sabit yazılmış "<30 / 30-60 / >60"
  metni vardı; kayıt türü kuralları Ayarlar'dan geldiği (1.5) ve S15 cevabıyla sınırlar değişebileceği için
  kaldırıldı. Test sitesinde yeni formda denendi, kayıt açılmadı: panel kaydırınca üstte kaldı; Algoritmalar →
  BSM151 (4 kredi, İngilizce olduğu için sistem "sayılmaz" dedi), tik işaretlenince kredi 0 → 4 oldu, sayfa
  yenilenmedi; sınıf 2. sınıf seçilince panel kırmızı oldu, "Önerilen sınıfı seç" 1. sınıfa döndürdü. Telefon
  genişliğinde sol menü açık kaldığı için sayfa daralıyor; bu bilinen A4 (4.1'de). 28 → 31 kredi sınırı (AC-04
  tam hali) 3.6'daki sınır testlerine kaldı. Frontend testleri 141. Sırada 3.5.
- **1 Aralık 2026:** Asıl sitedeki üç ders planı test veritabanına kopyalandı (kod değişmedi). Önce iki
  veritabanının tabloları karşılaştırıldı: tek fark V22'nin `elective_type` sütunu; test veritabanında kayıt yoktu.
  Kopyadan önce bütün test veritabanı yedeklendi (`pg_dump`, oturumun geçici klasöründe
  `test-db-before-plan-copy.dump`). Asıl veritabanı salt okunur okundu. Sonuç: iki veritabanında üç planın ders
  sayıları (152 / 155 / 159), içerikli ders sayıları (85 / 87 / 80) ve bütün satırların özeti (md5) aynı; BSM800
  geldi; seçmeli türleri 2021 44 teknik / 48 sosyal, 2022 47 / 48, 2025 48 / 48. Test sitesinde Ders Planları'nda
  2025-2026 (159 ders) içerikleriyle görünüyor; 3. ve 4. sınıf için 2022-2023 planı kullanılıyor. 1366 px'te seçmeli
  sekmelerinde 4 px taşma görüldü (onay bekliyor). Sırada 3.5.
- **1 Aralık 2026:** 3.5 kredi uyumu (`371996e`). Kontrol "sayılmaz" uyarılarından ayrı bir alan
  (`creditWarning`) olarak sunucuda hesaplanıyor; böylece "Sayılır" önerisi değişmiyor (S2). Bir tarafta kredisi
  girilmemiş ders varsa AKTS'ye bakılıyor, o da eksikse kontrol yok. Test sitesinde yeni formda denendi, kayıt
  açılmadı: Algoritmalar → BSM151 (4 kredi, 7 AKTS); kredi 1 → satır kırmızı ve uyarı; kredi 2 (tam yarısı) → normal;
  kredi boş, AKTS 2 → "AKTS uyumsuz". Test sunucusu yeni kodla yeniden başlatıldı (terminal sekmesi artık c15).
  Testler: backend 125, frontend 142. Sırada 3.6.
- **1 Aralık 2026:** Kullanıcı "sorun çıkmadığı sürece tüm adımları devam ettir" dedi. 3.6 testleri (`00d9204`):
  yeni `MatchRulesTest` (79 test). Not tabloları test veritabanındaki gerçek PT1, PT2, PT3 satırlarından alındı.
  Kapsam: PT1'in bütün sınırları, virgül, boşluk, "devamsız"; PT2 katsayı aralığı ve küçük harf; PT3'ün bütün
  harfleri; öğrenci not tablosuyla iki adım (SC-03…06); karar tablosu D1…D10 ve DT-E1…E5; ad karşılaştırma
  (NM-03…13); çoğa-bir not (CB-01…08); sınıf sınırları PL-01…08; sayılan kredi PL-17…21; AC-04'ün 28 → 31 kredi
  geçişi. Ekranda: kaldırılan eşleştirme geri gelmiyor (FE-C-12), eksik bilgi kırmızı / kural uyarısı sarı (FE-C-15).
  Hepsi ilk seferde geçti. ❓ olanlar (PT1-05 89.01 → AA mı, PT1-14/15 "1e2" / "85.", NM-06 "Fizik V", NM-08/09
  ASCII Türkçe, NM-10, CB-06/07) karar beklediği için yazılmadı. Testler: backend 204, frontend 144. Sırada 4.x.
- **1 Aralık 2026:** Ders planı tablosundaki 4 px taşma düzeldi (`54c8710`): ders adı kutusunun en küçük genişliği
  172 → 164 px. Test sitesinde 1366 px'te üç planın altı sekmesinin hepsinde yana kayma 0; adlar okunuyor.
- **1 Aralık 2026:** 4.1 sol üst menü (`dad528b`). İstek "ne yaptığı netleşsin" diyordu; karar gerektirmeyen yaygın
  çözüm seçildi: başlık ana sayfaya bağlantı, ☰ düğmesinde "Menüyü gizle / göster" yazısı, geniş ekranda tercih
  tarayıcıda hatırlanıyor, 900 px altında menü sayfanın üstünde açılan panel. İstekteki "sitedeki test ve geçici
  yazılar" arandı, ekranda görünen bir tane kalmamıştı. Test sitesinde: geniş ekran aynı; 375 px'te menü kapalı
  başladı, açıldı, "Ders Planları" seçilince kapandı; 700 px'te Kullanıcılar tablosundaki 51 px taşma, ad kutusunun
  en küçük genişliği dar ekranda küçültülerek 0'a indi. 3 yeni ekran testi (`Layout.test.tsx`). Frontend testleri 147.
  Sırada 4.2.
- **1 Aralık 2026:** 4.2 yenilemeden güncelleme (`d1c3f3e`). Aynı sekmede yapılan değişiklikler zaten anında görünüyordu;
  eksik olan, başka bir üyenin (ya da başka sekmenin) değişikliğiydi. Kullanıcı adı ve aktif yıldaki yöntem (30 sn'de
  bir ve sekmeye dönünce yeniden okuma) ortak bir kancaya (`useAutoRefresh`) alındı ve kayıt listesine, kayıt
  türlerine, not tablolarına, ders planlarına ve formdaki açılır listelere eklendi. Karar: not tablosunda ve planda
  kaydedilmemiş değişiklik varken sadece liste yenilenir, ekrandaki tablo değişmez (cevap gelince de yeniden bakılır).
  Veri aynıysa ekran yeniden çizilmez. Test sitesinde: API ile eklenen "Deneme 4.2" türü pencereye dönünce listede
  çıktı, silinince 13 sn sonra kendiliğinden gitti (tür silindi, iz kalmadı); not tablosunda "91-100" yazılıyken
  pencereye dönülünce yazılan kaldı, sadece liste istendi, değişiklik kaydedilmedi. 5 yeni test; frontend 152.
  Not: tarayıcı panelindeki oturum kapatıldı; ama test veritabanında Üye 2'nin şifresi sonradan yeniden konmuş ve
  sunucu kayıt listesini okumaya devam ediyordu (başka bir pencerede test sitesi açık görünüyor). O şifreye
  dokunulmadı. Commit mesajına otomatik eklenen ortak yazar satırı kurala aykırı olduğu için reddedildi; satırsız
  commit atıldı. Sırada 4.3.
- **1 Aralık 2026:** 4.3 aynı anda çalışma, oturum, sunucu kapalı, çift tıklama. Dört kod commit'i:
  `4cf60ad` kayda sürüm numarası (V23) ve Word çıktısında satır kilidi; `c50b8ea` kaydetme sonucu Kaydet'in altında; `9f4bc02`
  çift tıklama koruması (`useBusy`: kayıt formu, kayıt türü ekleme, not tablosu oluşturma, plan yükleme);
  `36089a2` oturum düşünce yeniden giriş penceresi ve sunucu kapalıyken Türkçe uyarı. Test sitesinde: test backend'i
  V23 için yeniden başlatıldı; iki ayrı oturumla aynı kayıt değiştirildi (ikinci kaydeden 409, birincinin değişikliği
  kaldı); aynı anda iki Word çıktısı (ikisi de 200, sürümler 1 ve 2); ekranda çakışma uyarısı Kaydet'in altında
  göründü; iki hızlı tıklamada tek istek gitti; art arda iki kaydetme yanlış uyarı vermedi; formda ad değiştirilip
  backend durduruldu, Kaydet "Sunucuya ulaşılamıyor" dedi, backend yeniden başlayınca yeniden giriş penceresi açıldı,
  ad yerinde kaldı, giriş yapılıp kaydedildi. CC-04: yeni kayıt kaydedildiği andaki aktif yılı alıyor (var olan test).
  Deneme kaydı (no 7) ve çıktıları test veritabanından silindi, girişler temizlendi; test veritabanında yine 0 kayıt.
  Backend 205, frontend 161 test. Sırada 0.3.
- **1 Aralık 2026:** 0.3 ve 0.4 atlandı: ikisi de internetten indirme gerektiriyor (Testcontainers kütüphaneleri ve
  Docker imajı; GitHub Actions'ın GitHub'da çalışması). Kural gereği kullanıcıya soruldu. 0.5'in sunucu tarafı
  yapıldı (`733ec30`): `ApiExceptionHandler`'a bozuk istek (`HttpMessageNotReadableException`), adreste yanlış değer ve
  genel hata yakalayıcıları. Mesaj alan adını Türkçe söylüyor (Yıl, Kayıt tarihi, Kredi…). Genel yakalayıcı Spring'in
  kendi 4xx hatalarını (404, 405) kendi kodlarıyla bırakıyor, yetki hatalarını güvenlik katmanına geri atıyor.
  Test sitesinde (backend yeniden başlatıldı) curl ile: "abc", 99999999999, yarım JSON, boş gövde, 2026-02-30,
  "iki" kredi, /api/records/abc denendi; hepsi Türkçe 400, hiçbiri kaydedilmedi (aktif yıl 2026'da kaldı, kayıt 0).
  İlk denemede giriş 401 verdi: Başkan şifresi temizlikten sonra yeniden konmuştu (test sitesi başka pencerede
  kullanılıyor olabilir); şifre yeniden boşaltıldı. 5 yeni backend testi (`ApiErrorsTest`), backend 210.
  Sırada 0.5'in ekran tarafı.
- **1 Aralık 2026:** Kullanıcı 0.3 için indirme izni verdi ("Yes, start 0.3"). Gerekenlerin hepsi bilgisayarda
  hazırdı (Testcontainers 2.0.5, Spring Boot 4.1.1'in beklediği sürüm; postgres:17 ve Ryuk imajları); testler
  çevrimdışı modda (`mvnw -o test`) çalıştırıldı, internetten bir şey inmedi. `ed732d5`: `pom.xml`'e üç test
  bağımlılığı, `PostgresTestConfig`, `SchemaMigrationTest` (DB-01…07) ve `RecordConcurrencyTest` (CC-01, CC-03,
  DB-08). DB-03'te eksik bulundu: `tc_no`'da kısıt yoktu; asıl veritabanına salt okuma sorgusuyla bakıldı (1 kayıt,
  kurala uyuyor) ve V24 ile kısıt eklendi. CC-03 gerçek veritabanında iki iş parçacığıyla denendi: iki çıktı da
  başarılı, sürümler 1 ve 2. Test container'ı test sonunda silindi. Test backend'i yeniden başlatıldı, V24 test
  veritabanına uygulandı, site çalışıyor. Backend 221 test. Not: `mvnw test` artık Docker açık olmadan geçmez.
  Sırada 0.5'in ekran tarafı; 0.4 için kullanıcıya sorulacak.
- **1 Aralık 2026:** Kullanıcı 0.4'ü onayladı ("Yes, set up 0.4"). `e6afc03`: `.github/workflows/ci.yml` (backend:
  Java 21, `./mvnw -B test`, Testcontainers; frontend: Node 24, npm ci, lint, tsc, test, build) ve `mvnw`'ye
  çalıştırma izni. Önce adımlar yerelde denendi (`npm ci` hariç; çalışan test sitesi bozulmasın diye). İlk CI
  çalışmasında frontend geçti, backend'de 221 testten 1'i düştü: `WordFormExporterTest` "DENEME ÖĞRENCİ" yerine
  "DENEME ÖĞRENCI" buldu. Neden: POI "büyük harf" biçimli yazıyı bilgisayarın diliyle büyütüyor; GitHub'ın makinesi
  İngilizce. Testte okuma Türkçe yapıldı (`f496f0a`). Aynı okuma ders içeriği yüklemede (`ContentDocument`) de var;
  önce sorunu gösteren test yazıldı (yerelde "GIRIŞ" çıktı), sonra okuma süresince Türkçe verildi (`ba7ab3f`). Bütün
  backend testleri İngilizce dille çalıştırıldı: 222 geçti. İkinci CI çalışması yeşil. Asıl siteye dokunulmadı.
  Sırada 0.5'in ekran tarafı.
- **1 Aralık 2026 (devam):** 0.5 ekran tarafı: ortak hata özeti (`170757a`). Kaydet/Güncelle düğmeleri artık hatada kapanmıyor; basınca hiçbir şey gönderilmiyor, üstte tıklanabilir hata listesi çıkıyor, maddeye basınca o kutuya gidiliyor (planlarda önce dersin sekmesi açılıyor). Aktif yıl, Kullanıcılar, Kayıt türleri, Not tabloları, Ders planları ve Kayıt formunda (öğrencinin ders listesindeki kredi/AKTS dahil). Test sitesinde denendi; bulunan sorun: özete kaydırma, çift tıklama korumasından sonra odak düğmeye döndüğü için yarıda kalıyordu, odak özete taşınarak düzeltildi. A9 (`git log -1`'deki commit): değişiklik varken menüden geçiş, geri tuşu, Çıkış yap ve sayfa kapatma soruyor; router data router'a (createBrowserRouter) çevrildi. Frontend 175 test, lint, tip, build temiz. Kullanım sınırı geldiği için A9 o gün elle denenmeden bırakıldı.
- **1 Aralık 2026 (sonra):** Kullanıcı "her şeyi ayağa kaldır ve devam et" dedi. Bilgisayar yeniden başlamıştı: Docker
  Desktop, veritabanı container'ı, test backend'i (8081) ve test frontend'i (5176) açıldı; asıl siteye dokunulmadı.
  CI son iki push'ta yeşil. A9 test sitesinde denendi (onay penceresi sayfada kaydedilen bir sürümle değiştirildi):
  not tablosunda hücre değişince menü ve Çıkış yap "İptal"de sayfada kaldı, "Tamam"da geçti; boş yeni formda
  "Listeye dön" sormadı; doldurulmuş formda sordu; kaydedince sormadan `/kayitlar/8`'e geçti; kayıtlı kayıttan
  menüye sormadan geçildi; değişiklik yokken çıkış sormadı. Deneme kaydı 8 test veritabanından silindi, Başkan
  şifresi yeniden boşaltıldı (kayıt 0). 0.5 bitti (A2 ve A9 de kapandı); belgeler güncellendi. Sırada 5.1.
- **1 Aralık 2026 (5.1):** Test raporu yazıldı (`docs/testing/test-raporu.md`, `cddf384`). Test planındaki bütün
  tablolar betikle sayıldı: 391 satır; 246 ✅, 92 ⬜, 9 ❓, 5 ❗, 3 ⚠️, 21'inin durumu yazılmamış, 15'i durum sütunu
  olmayan E2E / non-functional senaryo. Bu sırada test planında iki tekrar eden numara (IT-11 → IT-15, FE-C-31 →
  FE-C-33) ve eski kalmış durumlar (AY-07, AY-17, KU-07, KU-09) düzeltildi. Hata tablosundaki 21 satırdan biri hata
  değildi (deneme verisi), rapora 20 hata olarak geçti. 5.1 bitti; sırada 5.2.
- **1 Aralık 2026 (5.2):** Veritabanına bağlanma belgesi yazıldı (`docs/veritabani-baglanti.md`, `787b2df`; README'den
  bağlantı verildi). Deneme sadece test veritabanında yapıldı: ayrı bir PostgreSQL istemcisiyle bilgisayarın
  `127.0.0.1:5433` portundan bağlanıldı (DBeaver / pgAdmin'in kullandığı yol), salt okunurken `UPDATE` reddedildi;
  belgedeki sorguların hepsi çalıştı; test veritabanının yedeği geçici bir veritabanına yüklendi, satır sayıları
  birebir tuttu (3 plan, 466 ders, 33 not satırı, 4 kullanıcı, 5 kayıt türü, 24 migration), geçici veritabanı ve
  yedek silindi. Asıl veritabanına dokunulmadı. DBeaver ve pgAdmin kurulu değil (kurulum indirme ister); ekranlı
  deneme kaldığı için 5.2 yarım. Sırada 5.4 (sunum rehberi).
- **1 Aralık 2026 (5.4):** Sunum rehberi yazıldı (`docs/sunum-rehberi.md`, `96353cd`; README'den bağlantı verildi).
  Rehberdeki satır numaraları ve adlar kodla karşılaştırıldı. Test sitesinde denendi: `theme.ts`'deki ana renk geçici
  olarak yeşil yapıldı, giriş düğmesi sayfa yenilenmeden yeşile döndü (rgb 46,125,50); dosya geri alındı, düğme yine
  mavi (rgb 58,138,191). Asıl siteye dokunulmadı. Kalan adımlar kullanıcıya soruluyor: 5.3 (tez bölümünün içeriği),
  5.5 (Playwright indirmesi), 5.2'nin ekranlı denemesi (DBeaver / pgAdmin kurulumu), 1.6 / 2.4 (S4).
- **1 Aralık 2026 (kural):** Kullanıcı 5.5'in ne olduğunu sordu ve bundan sonra her adım numarasının yanına işin ne
  olduğunun yazılmasını istedi. "Çalışma kuralları"na eklendi.
- **1 Aralık 2026 (test kalite analizi):** Kullanıcı mevcut testlerin güvenilirliğinin incelenmesini istedi; kod ve
  test değiştirilmeden önce rapor istendi. Kullanıcının onayıyla JaCoCo 0.8.16, @vitest/coverage-v8 5.1.1 (`--no-save`,
  package.json değişmedi) ve PIT 1.30.2 indirildi; PIT geçici bir pom kopyasıyla çalıştırıldı, kopya silindi.
  Sonuçlar: backend 222 / frontend 175 test geçiyor, assert'siz test yok; backend satır %90,8 dal %80,4; frontend
  satır %58,2 dal %53,5; `RecordFormPage` ve `RecordsPage` %0; controller'lar %11–33; `MatchCalculator` mutation %96
  (124'ten 119), kalan 5'in 3'ü gerçek açık (çoğa-bir ortalamanın tam nota denk gelmesi, kredisiz ders). En büyük
  risk: kayıt dersleri ve eşleştirmeleriyle gerçek veritabanında hiç sınanmıyor (servis testleri `save`'i taklit
  ediyor) ve ekran testleri sunucu cevabını elle yazılmış JSON'la taklit ediyor. Rapor `docs/testing/test-kalite-analizi.md`;
  öneriler onay bekliyor.
- **1 Aralık 2026 (analiz önerisi 1):** Kullanıcı "Kaydın DB testi (1)" dedi. `RecordPersistenceTest` yazıldı
  (`345e4d4`, 3 test, gerçek PostgreSQL / Testcontainers): (1) 3 ders, biri çoğa-bir olan 2 satır, Yalova dersinin
  konuları ve öğrencinin not tablosu kaydedilip yeni bir işlemde okunuyor; satırların `source_course_id` bağlantıları,
  konu ve not tablosu satırları doğrudan SQL ile kontrol ediliyor, yeniden hesap aynı çıkıyor; (2) bir ders silinip
  ikisinin yeri değişince kalanlar kimliğini koruyor, satır aynı derse bağlı kalıyor, silinen satırın dersleri ve
  konuları veritabanından da siliniyor, sürüm artıyor; (3) dolu kayıttan Word alınıyor, satırlar Word'de, kayıt
  kilitleniyor. İlk çalıştırmada kaydetme testleri geçti, uygulamada hata çıkmadı; Word testindeki "Deneme
  Üniversitesi" beklentisi yanlıştı (şablonda öğrenci bilgileri büyük harf biçimli), test ders satırlarını kontrol
  edecek şekilde düzeltildi. Backend 225 test geçiyor. Test planında IT-01, IT-02 ✅; IT-07 zaten
  `RecordConcurrencyTest`'te sınanıyordu, işaretlendi. IT-03 (silinen dersin satırdan da çıkması) açık kaldı.
- **1 Aralık 2026 (teslim tarihi):** Kullanıcı projenin uzun sürüp sürmediğini sordu. Değerlendirme: proje 11 günlük
  (ilk commit 21 Kasım, 172 commit); 28 Kasım'dan beri 25 adım bitti, ama 108 commit'in 48'i sadece belge
  güncellemesi. Kullanıcı teslimin 28–30 Aralık civarı olduğunu söyledi; "Şu anki durum"a yazıldı. Kalan iş için
  4 haftalık plan önerildi (onay bekliyor); belge güncellemelerini sadeleştirme sorusu da cevap bekliyor.
- **1 Aralık 2026 (belge yükü):** Kullanıcı belge yükünün azaltılmasını onayladı. Yeni kural: belgeler adım bitince
  ve kısa güncellenir, durum raporu ve test raporu haftada bir; sayılar dosyadan okunur. Danışmanla görüşülecek karar
  soruları kullanıcıya listelendi. Düzeltme: 1.6 / 2.4 S4'ü beklemiyor (S4 cevaplı); sadece liste indirmesi için izin
  gerekir.
- **1 Aralık 2026 (analiz önerileri 3 ve 4):** Sınır testleri (28 Kasım isteğindeki "sınır değer testleri") ve çoğa-bir
  ağırlıklı ortalama testi yazıldı; backend 238 test geçiyor, uygulamada hata çıkmadı. Mutation yeniden ölçüldü: %96 →
  %98. Analizdeki bir tespit yanlıştı (354. satır "tam ortalama" açığı değil, davranışı değiştirmeyen bir değişiklik);
  raporda düzeltildi. Test planında CB-03'ün önceki ✅'i de yanlıştı (eşit kredili test), düzeltildi. Kapanan satırlar:
  LEN-01…09, LEN-16…18, SC-07…14, CB-03.
- **2 Aralık 2026 (1.6):** Üniversite listesi (`df37405`). Kullanıcının izniyle YÖK Atlas 2026 kılavuzu indirildi, V25
  ile yüklendi; ön lisans dahil, çeşitler tek bölüm, kayıtlar listeye bağlı değil (onaylı kararlar). Ayarlar >
  Üniversiteler sayfası ve testleri eklendi. Test sitesinde henüz denenmedi (test sunucusu V25 için yeniden başlamalı).
- **2 Aralık 2026 (1.6 düzeltme):** Kullanıcı kararı: Ayarlar'da "Üniversiteler" bölümü ve elle ekleme olmayacak; liste
  YÖK'ten geldiği gibi kalır, sadece formdaki açılır kutuda çıkar. Sayfa ve ekleme / değiştirme / silme kaldırıldı;
  sunucuda sadece okuma (`GET /api/universities`, `/api/universities/{id}/faculties`) kaldı. V25 test veritabanına
  uygulandı. (V25'in başındaki yorum "Ayarlar > Üniversiteler" diyor; uygulanmış migration değiştirilmediği için kaldı.)
- **2 Aralık 2026 (2.4, üniversite kutusu):** Formdaki "Geldiği üniversite" yazarken öneriyor: "o" → O ile başlayanlar,
  "on" → ONDOKUZ MAYIS; listede olmayan ad yazıldığı gibi kabul ediliyor. Test sitesinde yeni formda denendi, kayıt
  açılmadı.
- **2 Aralık 2026 (2.4 bitti):** "Fakülte / Bölüm" de aynı şekilde: üniversite listedeyse onun fakülte / bölümleri
  ("MÜHENDİSLİK FAKÜLTESİ / Bilgisayar Mühendisliği", altında Lisans / Ön lisans) fakülte ya da bölüm adının baş
  harflerine göre öneriliyor; üniversite listede yoksa öneri yok, yazılan kabul. Test sitesinde denendi, kayıt açılmadı.
- **2 Aralık 2026 (2.4 ek):** Üniversite değişince "Fakülte / Bölüm" kutusu boşalıyor (eski üniversitenin bölümü
  kalmasın); sadece harf / boşluk farkında boşalmıyor. Test sitesinde Ordu → Beslenme ve Diyetetik seçilip üniversite
  Yalova yapılınca kutu boşaldı, Yalova'da öneri çıkmadı.
- **2 Aralık 2026 (karar gerektirmeyen işler):** 5.5'in Word kısmı: Word çıktısı testleri (W-03, W-05…W-07,
  W-09…W-12) ve gerçek veritabanıyla IT-05, IT-06, IT-10, IT-15 yazıldı; IT-03 var olan testlerle işaretlendi. A6
  (2000–2100 yıl sınırı plan ve kayıtta) testleri yazıldı. A13 düzeltildi: ders planında kodun ortasına harf yazınca
  imleç yerinde kalıyor (test sitesinde denendi, plan kaydedilmedi). Uygulamada hata çıkmadı. Bulgu: Word'de sayfa
  taşınca sütun başlıkları tekrar etmiyor (A17, karar bekliyor).
- **2 Aralık 2026 (testler):** Test kalite analizinin 2, 5 ve 6. önerileri: `RecordApiTest` (ekranın okuduğu JSON alan
  adları, Word indirme ve arşiv, belge yükleme; gerçek veritabanıyla), kayıt formu ve kayıt listesi ekran testleri.
  Playwright 1.65.1 kuruldu; ana akış (giriş, yeni kayıt, eşleştirme, Word, iptal) test sitesinde geçiyor. Uygulamada
  hata çıkmadı. 5.5'te kalan: W-08 elle bakma.
- **2 Aralık 2026 (test kalite önerileri 7 ve 8):** Eşleştirme kurallarının iki dosyada tekrar eden testleri
  birleştirildi: kural başına tek yer `MatchRulesTest`; `MatchCalculatorTest`'te sadece orada olmayanlar kaldı. Silinen
  testlerin `MatchRulesTest`'te eksik olan durumları önce oraya taşındı. Mutation testi `pom.xml`'de `pit` profili
  oldu (elle çalışır, CI'da çalışmaz). Ölçüm önceki gibi 124'ten 121 (%98): birleştirmede hiçbir kural testsiz
  kalmadı. Backend 259 test geçiyor (262 − 6 tekrar + 3 taşınan durum). Uygulama kodu değişmedi.
- **2 Aralık 2026 (5.2 ve 5.3):** Kullanıcı DBeaver'ı kurup veritabanına bağlandı; 5.2 bitti. 5.3 (tezde "AI nerede,
  ne amaçla kullanıldı" bölümü) kullanıcının kararıyla kaldırıldı.
- **8 Aralık 2026 (API ve güvenlik testleri):** Test planı bölüm 7 ve 8 için testler yazıldı (`9573593`); 2 bulgu
  ve API-17 karar bekliyor ("Şu anki durum"). Bütün bekleyen kararlar ve yapılacaklar "Şu anki durum"da tek listede.
- **8 Aralık 2026 (düzeltmeler ve eşleştirme ekranı):** Açılamayan PDF reddi (`2b952e0`), girişsiz çıkışta 204 ve
  `npm audit fix` (`8cd1d5d`), TC kutusu 11 hane (`6c6c926`), tekrar eden 6 test silindi (`0c1fbb5`), yanlış "plan yok"
  yazısı ve kural 1 neden yazısı (`d52cad3`), dar ekranda alt alta satırlar (`9cc4673`), yanlış not anında kırmızı
  (`aa77c11`), planda ad/dil uyuşmazlığı uyarısı (`f4b6d1e`). Hepsi test sitesinde denendi, deneme sırasında hiçbir şey
  kaydedilmedi. Backend 340, frontend 333 test geçiyor.
- **8 Aralık 2026 (eksikler taraması ve belgeler):** Sohbetler, bütün belgeler ve mevzuat özeti kodla karşılaştırıldı;
  sonuç "Şu anki durum"da (sıradaki işler, mevzuattan gelen yeni konular). Eskimiş belgeler (README, roadmap,
  durum raporu, eşleştirme kuralları, sunum rehberi, test raporu) bugünkü hale getirildi.
