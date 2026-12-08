# Yol haritası (eski)

**8 Aralık 2026'dan itibaren kalan işler ve yol haritası [acik-isler-rehberi.md](acik-isler-rehberi.md)'dedir.**
Bu belge biten adımların ve cevaplanan soruların kaydı olarak durur; yeni iş buraya eklenmez.

- **İstekler:** [change-requests-2026-11-28.md](change-requests-2026-11-28.md)
- **Test durumları:** [testing/test-plan.md](testing/test-plan.md)
- **Dal:** `feature/requirements-update`

Çalışan site (5173, `feature/icerik-karsilastirma`) bu işler bitene kadar olduğu gibi kalır. Her adım bu dalda,
ayrı bir test sitesinde ve ayrı bir test veritabanında yapılır.

## Çalışma yöntemi (her ekran için aynı)

Bir ekran bitmeden sonrakine geçilmez. Her ekran şu 5 adımdan geçer:

1. **Test tablosu:** Ekrandaki her alan ve her düğme için test planındaki ilgili test durumları alınır. Eksik kalan
   durumlar aşağıdaki "Durum kataloğu"ndan tamamlanır ve test planına eklenir. Her satırda girilen değer, beklenen
   davranış ve dayandığı kural yazılır.
2. **Şu anki davranış:** Tablo test sitesinde baştan sona denenir. Her satır için şu an ne olduğu yazılır:
   - anında uyarı veriyor,
   - Kaydet'e basınca uyarı veriyor,
   - sunucu reddediyor,
   - sessizce kabul ediyor,
   - sayfa bozuluyor.
3. **Onay:** Hangi satırların düzeltileceğine ve sırasına birlikte karar verilir.
4. **Düzeltme:** Sorunlar tek tek düzeltilir. Önce hatayı gösteren test yazılır (kırmızı), sonra düzeltilir (yeşil).
   Her düzeltme ayrı commit olur ve tarayıcıda denenir.
5. **Tekrar test ve belge:** Tablonun tamamı yeniden denenir. Test planındaki durumlar güncellenir (⬜ → ✅, ❗ →
   commit).

### Durum kataloğu

| Alan türü | Denenecek durumlar |
|---|---|
| Metin | Boş, sadece boşluk, baştaki/sondaki boşluk, 1 karakter, sınır uzunluk, sınır+1, çok uzun (10.000), Türkçe karakter (ğüşıöçİ), özel karakter, HTML/script (`<b>`, `<script>`), SQL benzeri (`' OR 1=1 --`), emoji |
| Tam sayı | Boş, harf, negatif, 0, alt sınır -1/0/+1, üst sınır -1/0/+1, ondalık (nokta ve virgül), bilimsel yazım (`1e3`), çok büyük sayı, başta sıfır (`007`) |
| Tarih | Boş, bugün, yarın, çok ileri (2030), çok eski (1900), geçersiz (31.02), elle yazım |
| Seçim listesi | Seçilmemiş, her seçenek, listede olmayan değer (API ile) |
| Kod (ders kodu vb.) | Küçük harf, boşluklu, tekrar eden (aynı yerde / farklı yerde), Türkçe harf |
| Ekran düzeyi | Kaydetmeden çıkma, çift tıklama, sayfa yenileme, iki kullanıcı aynı anda, oturum süresi dolmuş, sunucu kapalı |

Uyarılar her ekranda aynı biçimde gösterilir:
- Hatalı alan anında kırmızı olur, altında ne yanlış olduğu yazar.
- Kaydet'e basılırsa üstte hataların özeti çıkar.
- Tarayıcıdaki kontrol sadece kolaylık sağlar. Aynı kontrol sunucuda da yapılır; böylece API'ye doğrudan gönderilen
  hatalı veri de reddedilir.

## Adımlar

Durum: ⬜ başlanmadı · 🔶 sürüyor · ✅ bitti ve doğrulandı

### 0. Hazırlık

| # | İş | Test planı | Durum |
|---|---|---|---|
| 0.1 | Hız düzeltmesi karşılaştırma dalına alındı, `feature/requirements-update` açıldı, istekler kaydedildi | | ✅ |
| 0.2 | Test ortamı: ayrı test veritabanı `intibak_sistemi_test` (aynı Docker PostgreSQL içinde), bu dalın backend'i 8081'de (`SERVER_PORT`, `SPRING_DATASOURCE_URL`), frontend'i 5176'da (`API_TARGET=http://localhost:8081`) | | ✅ |
| 0.3 | Backend integration testleri için Testcontainers; şema ve migration testleri | 6.1, 6.2 (DB-01…08) | ✅ `ed732d5` gerçek PostgreSQL (postgres:17 container) ile 11 test: bütün migration'lar boş veritabanında, başlangıç verisi, kısıtlar (DB-01…08), aynı anda kaydetme ve aynı anda iki Word çıktısı (CC-01, CC-03). Bulunan eksik: TC için veritabanı kısıtı yoktu, V24 ile eklendi. Kütüphaneler ve imajlar bilgisayarda hazırdı, indirme olmadı. A14 ve A16 (dosya yükleme ve uzunluk sınırlarının elle denenmesi) ayrı kaldı |
| 0.4 | GitHub Actions CI | 15 | ✅ `e6afc03` `.github/workflows/ci.yml`: her push'ta (main ve feature/** dalları) ve pull request'te iki iş aynı anda çalışır. Backend: Java 21 ile bütün testler, gerçek veritabanı testleri dahil (GitHub'ın Linux makinesinde Docker hazır). Frontend: npm ci, lint, tip kontrolü, testler, build. Gizli bilgi gerekmez, gerçek veri kullanılmaz. İlk çalışmada bulunan hata: Word'deki "büyük harf" biçimli yazı, Türkçe olmayan bilgisayarda "İ" yerine "I" ile okunuyordu (test `f496f0a`, ders içeriği okuma `ba7ab3f`). Playwright (adım 7) sonraya |
| 0.5 | Ortak uyarı yapısı: alan kırmızısı, açıklama ve üstte hata özeti. Bütün ekranlar bunu kullanır. Bozuk JSON ve tarih için Türkçe hata mesajı | NUM-09, DT-05, API-19, AY-07 | ✅ `733ec30` sunucu tarafı bitti: bozuk JSON, boş gövde, sayı yerine yazı, çok büyük sayı, olmayan tarih, adreste yanlış değer için hangi alanın neden geçersiz olduğunu söyleyen Türkçe 400; beklenmeyen hatada iç ayrıntı vermeyen Türkçe 500 (A1 kapandı). Ekran tarafı ✅ `170757a`: bütün ekranlarda aynı hata özeti. Kaydet / Güncelle hata varken kapanmaz; basınca hiçbir şey gönderilmez, üstte "Kaydedilmedi. Şunları düzeltin:" listesi çıkar, maddeye basınca o kutuya gidilir (planlarda önce dersin sekmesi açılır). Aktif yıl, Kullanıcılar, Kayıt türleri, Not tabloları, Ders planları, Kayıt formu (öğrencinin ders listesindeki kredi / AKTS dahil). `f2ef1ce`: kaydedilmemiş değişiklik varken menüden ya da geri tuşuyla başka sayfaya geçerken, Çıkış yap'ta ve sayfa kapatılırken "Değişiklikler kaybolacak, emin misiniz?" (A2, A9 kapandı) |

### 1. Ayarlar ekranları

| # | Ekran | Bu ekrandaki istekler | Test planı | Durum |
|---|---|---|---|---|
| 1.1 | Aktif Eğitim Yılı | 3 sütunlu tablo (Sınıf / Başlama yılı / Kullanılacak plan), dönem yazıları kalkar; yıl kutusunda anında uyarı; sunucuda tam sayı kontrolü; Enter ile kaydetme, düğme "Güncelle" | AY-01…19, YR-01…05, API-13, FE-C-21 | ✅ (AY-07 → 0.5; CC-04 → 4.3) |
| 1.2 | Kullanıcılar | Görünen ad alanı; sağ üstte adın her zaman doğru görünmesi | KU-01…27, LEN-10, LEN-16, API-02, API-16, API-17, FE-C-03 | ✅ (KU-07, KU-09 → 0.5) |
| 1.3 | Not Tabloları | BL, YT, M, YZ, BZ, DZ; 0-100 boşluksuz kapsama, çakışma yok, sadece tam sayı; "Değişiklikler kaybolacak" uyarısı | 4.9 (GT-01…10), LEN-11, LEN-12, FE-C-16, FE-C-17, AC-06, AC-07 | 🔶 Aralık kontrolleri ve "Değişiklikler kaybolacak" uyarısı bitti (GT-01…18). BL, YT, M, YZ, BZ S8'i bekliyor |
| 1.4 | Ders Planları | "Excel'den İçeri Aktar", "Excel'e aktar" kalkar; sabit başlık; kod büyük harf; sınıfa göre dönem; aynı plan ve dönemde aynı kod yok; "Grup" sadece seçmelide; içerik salt okunur; Teknik / Sosyal seçmeli | NUM-01…08, LEN-13…15, UP-20, UP-21, IT-10, FE-C-18…20 | ✅ Düğme adları, sabit başlık, büyük harf kod, sınıfa göre dönem, salt okunur içerik bitti (DP-01…08). `7f3bee1` tablo sağa kaymıyor, Grup sütunu sadece dolu olduğu sekmede (DP-10, DP-13); `1e69b33` seçmeli türü veritabanında (V22 `elective_type`), `d5e54cc` Teknik seçmeliler / Sosyal seçmeliler sekmeleri (DP-11). Aynı kod uyarısı S9 kararıyla yapıldı (`4c48fd8`, DP-09, FE-C-20) |
| 1.5 | Kayıt Türleri (yeni sekme) | Yatay geçiş, DGS, YÖS gibi türler Ayarlar'dan eklenir ve düzenlenir; koddaki sabit liste kalkar (S11). Her türün sınıf kuralı var: krediye göre ya da sabit sınıf/dönem (DGS: 3. sınıf, 5. dönem). Kullanılan tür silinmez, pasif yapılır. Formdaki liste ve Word'deki "Kayıt türü" bu tablodan gelir | PL-09…11, KT-01…12, Ç6 | ✅ `42e37f5` tablo ve kurallar (V21 `transfer_type`), `11195ff` Ayarlar sayfası, `3505af5` Word |
| 1.6 | Üniversite / Fakülte (yeni sekme) | Üniversite, fakülte, bölüm listesi; ekleme ve düzenleme. Liste en uygun açık kaynaktan (ör. YÖK Atlas) alınır (S4) | `InstitutionServiceTest` (gerçek veritabanı), `institutions.test.ts` | ✅ V25 (YÖK Atlas 2026 kılavuzu, lisans ve ön lisans). Karar: Ayarlar'da sekme yok, liste ekrandan değiştirilmez; sadece formdaki açılır kutuda kullanılır (2.4). Kayıtlar listeye bağlı değil |
| 1.7 | Ayarlar genelinde kaydetme | Enter ile kaydetme; düğme kalan yerlerde adı "Güncelle" | KU-16, KU-17, AY-15, GT-19, DP-12 | ✅ Kullanıcılar, Aktif yıl, Not tabloları ve Ders planlarında Enter kaydediyor, düğme "Güncelle" |

### 2. Öğrenci bilgileri formu

| # | İş | Test planı | Durum |
|---|---|---|---|
| 2.1 | Form alanlarının anında uyarıları: TC algoritması yazarken çalışır, kayıt tarihi bugünden ileri olamaz | 4.1 (TC-01…14), LEN-01…03, LEN-17, LEN-18, DT-01…06, FE-C-04…08, AC-01, AC-02, SEC-08, SEC-09 | ✅ TC algoritması yazarken çalışıyor; bütün alanlar zorunlu (`d7af6c0`, `a095487`); kayıt tarihi 2010'dan eski ve bugünden ileri olamıyor (ekran ve sunucu); negatif / hatalı kredi ve AKTS anında kırmızı. LEN-01…03 test sitesinde denenmedi (A16) |
| 2.2 | Yıldızlar ve test yazıları kalkar | FE-C-07 | ✅ `9713705` |
| 2.3 | "İngilizce hazırlık" ve "bölümün eğitim dili" alanları kalkar; kural 2b kaldırılır, kurallar belgesi güncellenir | 5.4 ve 4.6'daki hazırlık testleri güncellenir | ✅ `0022f81` hesaptan, `0679fce` formdan kalktı; veritabanı kolonları duruyor (A15) |
| 2.4 | Üniversite / fakülte / bölüm yazarak aranır (1.6'ya bağlı) | `SuggestField.test.tsx`, `institutions.test.ts` | ✅ Yazılan harflerle başlayanlar önerilir, listede olmayan ad yazıldığı gibi kabul edilir. Fakülte / Bölüm: üniversite listedeyse onun "FAKÜLTE / Bölüm"leri (fakülte ya da bölüm adının başı) |
| 2.5 | Yıl ve plan seçimi kalkar: kullanıcı sınıfı seçer, plan otomatik gelir ve salt okunur etiketle gösterilir; DGS → 3. sınıf. Seçilen sınıf krediye göre önerilenden farklıysa kırmızı yazıyla uyarılır (S3) | PL-09, PL-10, IT-09, AC-03, KT-13 | ✅ `2b63397` sınıf seçimi ve otomatik plan, `e8608eb` kırmızı uyarı, `6be73c6` Kayıt Türleri'nde sabit sınıf aynı üç seçenek |
| 2.6 | Bilinen hata: sadece ad düzeltilip kaydedilince notun değişmesi. Karar (S13): notu etkileyen bir şey değişmediyse saklanan notlar ve sınıf kalır; yeni tabloyla hesap ayrı "Yeniden hesapla" düğmesiyle yapılır. Word'ü alınmış kayıt kilitlenir, "Düzenlemeyi Aç" ile uyarı verilerek açılır, açan kişi ve zaman kaydedilir (S14) | IT-04, IT-11…14 | ✅ `616bac6`, `73add22` notlar korunuyor; `3c75e7a`, `fcfa99d` Word kilidi (V20 `intibak_unlock`) |

### 3. Ders eşleştirme

| # | İş | Test planı | Durum |
|---|---|---|---|
| 3.1 | Word formu gibi karşılıklı satırlar: solda gelen ders, tam karşısında Yalova dersi; iki sütunlu ekran ve alttaki liste kalkar | FE-C-11…15 yeni ekrana göre yeniden yazılır | ✅ `71cf44b` her öğrenci dersi bir satır, karşısında Yalova dersi; aynı Yalova dersi seçilince satırlar birleşir (çoğa-bir), "Satırdan ayır" ayırır; seçilen sınıfın planında olmayan ders turuncu uyarıyla gösterilir (A18). FE-C-11, FE-C-13, FE-C-24 |
| 3.2 | Yalova dersi otomatik tamamlamayla seçilir | AC-05 | ✅ `7015be4` kutu boşken liste açılmaz; kodun başı (`BSM3`) ya da ad yazılınca uyan dersler çıkar, önce kodu uyanlar; boşluk, tire, büyük-küçük ve Türkçe harf farkı sayılmaz; ilk uyan ders işaretli gelir, Enter seçer |
| 3.3 | "Sayıldı mı?" yerine onay tiki; yeni satır tiksiz gelir | FE-C-14 | ✅ `66e8428` onay tiki. 5 Aralık: tik hiçbir zaman kendiliğinden işaretlenmez; hoca koyar. Sistem yalnız dokunulmamış tiki kaldırabilir; komisyonun ve kayıtlı satırın kararı korunur |
| 3.4 | Toplam kredi ve sınıf en üstte sabit panelde, anında güncellenir | PL-01…08, PL-17…21, FE-C-09, AC-04 | ✅ `0ed3407` formun en üstünde, kaydırınca da görünen panel: sayılan kredi, önerilen sınıf ve gerekçesi, seçilen sınıf; öneriden farklıysa kırmızı ve "Önerilen sınıfı seç". Değerler ve gerekçe sunucudan gelir; ekrandaki sabit "<30 / 30-60 / >60" yazısı kaldırıldı. Alttaki "Yerleşim" bölümü panele taşındı. PL-01…08 ve PL-17…21 sınırları 3.6'da test edilecek |
| 3.5 | AKTS / kredi kontrolü: karşı dersin kredisi Yalova dersininkinin yarısından azsa satır kırmızı olur (S1, geçici kural). Kırmızı satır engellenmez, uyarı verilir, karar komisyonda (S2) | DT-E7 | ✅ `371996e` hesap sunucuda (kural 6); çoğa-bir satırda krediler toplanır; bir tarafta kredi eksikse AKTS, o da eksikse kontrol yok; öneriyi ve kaydı etkilemez |
| 3.6 | Eşleştirme kuralları ve not çevirme testleri | 4.3, 4.4, 4.6, 4.7, 4.8, 5.3 | ✅ `00d9204` `MatchRulesTest` (79 test): PT1 bütün sınırlar, PT2, PT3, iki adımlı çeviri, karar tablosu D1…D10 ve DT-E1…E5, ad karşılaştırma, çoğa-bir not, PL-01…08 ve PL-17…21, AC-04 (28 → 31 kredi); ekranda FE-C-12, FE-C-15. Komisyona sorulan ❓ durumlar (PT1-05, PT1-14/15, NM-06/08/09/10, CB-06/07) cevap bekliyor |

### 4. Genel arayüz

| # | İş | Test planı | Durum |
|---|---|---|---|
| 4.1 | Sol üstteki "İntibak Sistemi" yazısının ve menü düğmesinin ne yaptığı netleşir | FE-C-25…27 | ✅ `dad528b` "İntibak Sistemi" ana sayfaya (İntibak Kayıtları) götürür; ☰ düğmesinin üzerinde "Menüyü gizle / göster" yazar, geniş ekranda tercih hatırlanır; 900 px altında menü kapalı başlar, sayfanın üstünde açılır ve sayfa seçilince kapanır (A4 kapandı); Kullanıcılar tablosu 700 px'te sığıyor (A8 kapandı). Sitede görünen geçici / test yazısı kalmamıştı |
| 4.2 | Sayfa yenilemeden güncelleme: bir yerde yapılan değişiklik başka yerde yenilemeden görünür | FE-C-09, FE-C-28…30 | ✅ `d1c3f3e` Ortak kanca (`useAutoRefresh`): 30 saniyede bir ve sekmeye / pencereye dönünce yeniden okur. Kayıt listesi ve durum sayıları, Kayıt Türleri, Not Tabloları, Ders Planları ve formdaki açılır listeler (tür, not tablosu, plan). Not tablosunda ve planda kaydedilmemiş değişiklik varken sadece liste yenilenir, ekrandaki tablo değişmez. Aynı sekmede yapılan değişiklikler zaten anında görünüyordu (FE-C-09, kullanıcı adı, aktif yıl). Açık bir kaydın başka biri tarafından değiştirilmesi 4.3'te |
| 4.3 | İki kullanıcının aynı kaydı aynı anda değiştirmesi (değişiklik kaybı), aynı anda iki Word çıktısı, oturum süresinin dolması, sunucunun kapalı olması, çift tıklama | CC-01, CC-03, CC-04, E2E-07, E2E-08, FE-C-31, FE-C-32 | ✅ `4cf60ad` kayda sürüm numarası (V23): başkası bu arada kaydetmişse ikinci kaydeden 409 ve kimin değiştirdiğini söyleyen uyarı alır, değişiklik kaybolmaz; Word çıktısında kayıt kilitlenir, iki çıktı aynı sürüm numarasını almaz. `c50b8ea` sonuç mesajı Kaydet düğmesinin altında. `9f4bc02` çift tıklama ikinci isteği göndermez. `36089a2` oturum düşünce sayfa yerinde kalır, yeniden giriş penceresi açılır; sunucu kapalıyken Türkçe uyarı. CC-04: yeni kayıt kaydedildiği andaki aktif yılı alır (A3 kapandı) |

### 5. Sunum ve tez

| # | İş | Test planı | Durum |
|---|---|---|---|
| 5.1 | Test raporu: test planındaki sonuçların özeti (`docs/testing/`) | 17, 18 | ✅ `cddf384` `docs/testing/test-raporu.md`: 391 test satırının durumu, otomatik testler, bulunan 20 hata, açık kararlar |
| 5.2 | DBeaver / pgAdmin ile Docker veritabanına bağlanma belgesi ve deneme | 12.2 | ✅ `787b2df` `docs/veritabani-baglanti.md`: bağlantı bilgileri, DBeaver ve pgAdmin adımları (salt okunur bağlantı), sunum sorguları, yedek alma / geri yükleme. Bağlantı 127.0.0.1:5433'ten, sorgular ve yedek / geri yükleme test veritabanında denendi. ✅ 2 Aralık: DBeaver kuruldu ve veritabanına bağlanıldı |
| 5.3 | ~~Tez için "AI nerede, ne amaçla kullanıldı" bölümü taslağı~~ | | Kaldırıldı (2 Aralık, kullanıcının kararı): tezde böyle bir bölüm olmayacak |
| 5.4 | Sunumda istenebilecek değişiklikler için kısa rehber (düğme rengi, sorgu, kütüphane nerede) | | ✅ `96353cd` `docs/sunum-rehberi.md`: isteğin ekrandan veritabanına yolu, tema ve düğme rengi, metot adından sorgular, kural sabitleri, yeni sütun adımları, kütüphaneler, Word şablonu. Renk değiştirme test sitesinde denendi |
| 5.5 | Word çıktısı testleri ve ana akışın E2E testi | 10, 11 | 🔶 Word çıktısı testleri bitti (W-03, W-05…W-07, W-09…W-12, IT-05). Playwright ile ana akış (E2E-03): giriş, yeni kayıt, eşleştirme, Word indirme, iptal (`frontend/e2e/`, test sitesine karşı, `npm run e2e`). Kalan: W-08 elle bakılacak |

### 6. Sonra

- PDF / AI ile transkript okuma. Elle giriş kusursuz olmadan, yani 1-5 bitmeden başlanmaz.
- Test planında "sonra" olarak ayrılan işler: mutation testi, property-based test, erişilebilirlik taraması.
- Listede olmayan ama bilinen hata: Word arşivinden silme yok.

### 7. Tez dönemi (Ocak–Nisan 2027, aday fikirler)

28–30 Aralık teslimine kadar bunların hiçbirine başlanmaz. Önce elle giriş ve eşleştirme kusursuz olmalı. Buradakiler henüz karar değil; danışmanla netleştirilecek adaylar. Hepsinde KVKK geçerli: sadece yerel model kullanılır, öğrenci verisi dışarı gitmez.

**Genel yapı (üç aşama).** Yapay zekâ sadece okur ve önerir. Hesabı mevcut kurallar yapar, kararı komisyon verir.

1. **Okuma:** Yerel görsel dil modeli ya da OCR ile yerel LLM, transkriptten ders satırlarını çıkarır: kod, ad, yarıyıl, kredi, AKTS, dil, not. Öğrencinin üniversite bilgilerini ve o üniversitenin not tablosunu da çıkarır. Satırlar doğrudan kaydedilmez; mevcut forma taslak olarak dolar. Emin olunmayan alanlar işaretlenir.
2. **Anlam benzerliğiyle eşleştirme:** Ders adları ve varsa içerikleri, çok dilli yerel bir gömme modeliyle vektöre çevrilir ve Yalova planıyla karşılaştırılır. Mevcut ad/kod benzerliğine ek olarak ilk birkaç aday önerilir. Konu karşılaştırmasında konular önceden işaretlenir ve her öneri için gerekçe cümlesi yazılır.
3. **Kurallar ve onay:** Not dönüşümü, kredi toplamı, kredi uyumu, sınıf önerisi ve Word çıktısı yine mevcut hesap katmanından geçer. Bu katmanın mutation skoru 2 Aralık ölçümünde %98.

| # | Aday | Ne yapılır | Tezdeki yeri | Notlar |
|---|---|---|---|---|
| T1 | Emsal hafızası (en güçlü aday) | Komisyonun onayladığı her eşleşme emsal olarak saklanır: "X üniversitesinin Y dersi → Yalova'nın Z dersi, sayıldı / sayılmadı". Aynı üniversiteden yeni öğrenci gelince öneri, benzerlik ile geçmiş emsallerin birleşimidir, örneğin "bu ders daha önce 4 kez Z dersine sayıldı" | Sistem kullanıldıkça önerinin nasıl iyileştiği | Üniversite/bölüm bazında, yıllara göre 4–5 yıl saklanan içerik arşivi zaten zorunlu (mevzuat). Emsal hafızası bunun üstüne kurulur. Gerçek emsal azsa ölçüm için örnek veri gerekir |
| T2 | Yerel modelle transkript okuma | Yukarıdaki 1. aşama. Okunan satırlar elle girişle aynı forma dolar; Ollama kapalıyken elle giriş çalışmaya devam eder | Uygulamanın bir parçası. Tek başına tezin katkısı sayılmaz | Makinedeki modeller: qwen2.5vl:7b, deepseek-ocr, bge-m3 (8 GB VRAM) |
| T3 | Anlam benzerliğiyle eşleştirme | Yukarıdaki 2. aşama | Kural tabanlı öneriyle karşılaştırma yapılabilir | Veritabanında şu an vektör kolonu yok. pgvector ve yeni bir migration (V29 ya da sonrası) gerekir. Eş anlamlı sözlüğün (S19) yerini kısmen alabilir |
| T4 | Güven skoru ve seçici inceleme | Okunan alanlar (özellikle not ve kredi) ve eşleşme önerileri için güven skoru. Düşük güvenli satırlar ekranda vurgulanır | İncelemenin hangi satıra yoğunlaşacağı | Yüksek güvenli satır da kendiliğinden onaylanmaz; eşleşme tiki hiçbir zaman otomatik konmaz. Skor sadece sırayı ve vurguyu belirler. İnceleme süresi ya da kaçırılan hata ölçümü gerçek kullanıcıyla deneme ister |

**Olası araştırma sorusu:** Okuma aşamasındaki hatalar eşleştirme önerilerini ne kadar bozuyor, ve aradaki insan onayı bu hatayı ne kadar düzeltiyor?

**Dikkat:** Tez çalışan uygulamayı anlatır; "%70 doğruluk" gibi bir iddia beklenmiyor. Doğruluk ölçümü isteğe bağlı bir ek. Bu soru seçilecekse önce danışmana sorulmalı.

**Danışmana sorulacaklar:**
- Ana katkı T1 olabilir mi?
- Doğruluk veya süre ölçümü teze eklensin mi?
- Ölçüm için gerçek geçmiş komisyon kararlarına erişilebilir mi?

## Açık kalanlar

Bir adım biterken yapılmadan bırakılan ya da başka adıma taşınan işler. Taşındığı adım bitince buradan silinir.

| # | Konu | Nerede bulundu | Ne olacak |
|---|---|---|---|
| A7 | Görünen adda kalan sunucu ayrıntısı: ad yerine sayı gönderilirse metin olarak kaydediliyor (içteki çift boşluk ve 200 sınırı 8 Aralık'ta düzeldi) | KU-02, KU-05, KU-08 (1.2) | İstek listesinde yok; gerekip gerekmediğine karar verilir |
| A10 | 100'lük tabloda "100'lü not" kutusu hem aralık hem özel not (DEVAMSIZ) için kullanılıyor. Rakam içeren yazı tam sayı aralığı olmalı (`85.5-89`, `8a` reddedilir); rakamsız yazı özel not sayılıyor | GT-15 (1.3) | "Aralığa harf girilemez" isteği aralıklara uygulandı. Özel not için ayrı kutu istenirse ayrıca yapılır |
| A11 | Ders planında "Excel ve PDF tek düğmeden" isteği yapılmadı: planı PDF'ten okuyan bir okuyucu yok, sadece Excel okunuyor. Düğme ve pencere Excel için | 1.4 | PDF ders planı örneği gelince okuyucu yazılıp aynı pencereye eklenir |
| A14 | UP-21 (Excel'de kredi hücresinde yazı) ve LEN-15 (1000 satır) test sitesinde dosya yüklenerek denenmedi; birim testleri var (`80a7df0`). IT-10 gerçek veritabanında sınandı | 1.4 | Test planında birim testleriyle ✅ (8 Aralık sayımı); test sitesinde elle deneme isteğe bağlı |
| A15 | "İngilizce hazırlık" ve "bölümün eğitim dili" formdan ve hesaptan kalktı ama veritabanı kolonları (`prep_status`, `department_language`) ve API alanları duruyor; eski kayıtların değeri korunuyor | 2.3 | Sonra bir migration ile kaldırılır |
| A16 | LEN-01…03 (ad-soyad 200, üniversite 200, fakülte / bölüm 300 karakter sınırı) test sitesinde denenmedi; birim testlerinde ve ekrandaki uyarıda var | 2.1 | Test planında birim testleriyle ✅ (8 Aralık sayımı); test sitesinde elle deneme isteğe bağlı |
| A17 | Word'de sayfa taşınca ders tablosunun sütun başlıkları yeni sayfada tekrar etmiyor. Word sadece tablonun ilk satırlarından başlayarak tekrar ettirebiliyor; şablonda ilk satır öğrenci bilgileri, yani tekrar edilirse o da her sayfada çıkar | W-07 (5.5) | Karar verilir: öğrenci bilgileri de tekrar etsin mi, tekrar olmasın mı, şablon mu değişsin |

## Açık sorular

| # | Soru | Beklettiği adım |
|---|---|---|
| S1 | Kredi oranı kesin olarak ne olsun: Senato Esasları 5/g'deki %65 mi? Yıllık derste kredi ×2 mi sayılır? Kredi yoksa 5/h'ye göre AKTS %75 mi aranır? Şimdilik geçici kural: yarısının altı kırmızı | 3.5 |
| S5 | Test planındaki kaynak kitapların bölüm ve sayfa atıfları kitaplardan doğrulanacak. Sonraya bırakıldı | 5.1 |
| S8 | BL (Başarılı), YT (Yeterli), M (Muaf), YZ (Yetersiz), BZ (Başarısız) Yalova notu olarak eklenince hesapta nasıl davranacak? Hangisi geçer, hangisi kalır sayılır; ortalamaya (4'lük sayı) girer mi; çoğa-bir birleştirmede ne olur; Word çıktısında nasıl yazılır? Cevaba göre `YalovaGrade` ve yeni migration (V27 Word anlık görüntüsü ve V28 S21 için kullanıldı; S8 V29 ya da sonrası) ile DB CHECK'leri genişletilir (GT-09, B10). Sonraya bırakıldı | 1.3 |
| S15 | **Büyük açık soru.** Sınıf hesabı Senato Esasları'na (22.06.2023/261, Madde 6/b) uymuyor olabilir. Sistemdeki kural 7: sayılan bütün derslerin Yalova kredisi toplamı 30'dan az 1. sınıf, 30-60 2. sınıf, 60'tan fazla 3. sınıf. Senato 6/b: sadece eşdeğer sayılan **zorunlu** derslerin **AKTS** toplamına bakılır; 1. yılın bütün zorunlu derslerinin AKTS toplamının yarısından bir fazlaysa 3. yarıyıl (2. sınıf), 1. ve 2. yılın zorunlu derslerinin AKTS toplamının yarısından bir fazlaysa 5. yarıyıl (3. sınıf). Sınırlar öğrencinin planından hesaplanır, sabit sayı değildir. Hangisi uygulanacak? Ayrıca kesin: Madde 6/a'ya göre intibak 1, 2 ve 3. yıllara yapılır, 7. yarıyıldan itibaren yapılmaz (4. sınıf yok, `282b4d1`); 1. sınıf geçerli bir sonuçtur | Kural 7, PL-01…08, 4.2 |
| S16 | Yabancı Dil dersleri Senato Esasları 5/b'ye göre Türk Dili ve Atatürk İlkeleri gibi kredisine bakılmadan eşdeğer mi sayılsın (kural 3'e eklensin mi)? Şimdi kural 3 sadece "türk dili / atatürk / inkılap" adlarına bakıyor | 3.6 |
| S17 | DC / DD "şartlı" sayılır mı? Konuşuldu ama mevzuat özetinde şart geçmiyor; sistem şu an şartsız sayıyor | 3.6 |
| S18 | Af ile gelen öğrenci hangi plana tabi? Af esasları "güncel müfredat" diyor; sistem plan yılını her türde kayıt yılından hesaplıyor | 2.5 |
| S19 | Eş anlamlı sözlüğe eklenecek çiftler (tasarım–design, devre–circuits, mobil–mobile ...) hangileri olsun? | 3.x |

### Cevaplanan sorular

| # | Soru | Karar |
|---|---|---|
| S20 | Kaydedilmiş kayıt açılınca sistemin boş kutulara yazdığı öneriler formu "değişti" yapıyor; bu nasıl çözülsün? (8 Aralık) | Öneriler "değişiklik" sayılmaz. Kesik çerçeveli öneri (`guessed`) henüz bir karar değil, geçici bir gösterimdir. Kayıt açılınca boş kutulara öneri yazılmaya devam eder, ama kullanıcı bir şeye dokunmadıkça (tik, ders seçme, kutuyu boşaltma, not/kredi düzenleme) form "değişti" sayılmaz. Reddedilen çözüm: kayıt açılınca bütün derslere "elle boşaltıldı" işareti koymak, çünkü sekreterin girip bıraktığı taslak kayıtlarda önerileri tamamen kapatıyordu. Yapıldı (`1ca6583`) |
| S21 | Komisyonun bilerek boşalttığı kutu kayıt yeniden açılınca hatırlansın mı? (8 Aralık) | Evet. "Elle boşaltıldı" işareti (`matchDismissed`) veritabanına kaydedilir: `intibak_source_course` tablosuna `match_dismissed` sütunu eklenir (V28). Kaydedilince sunucuya gider, kayıt açılınca geri okunur; o derse bir daha öneri gelmez. Reddedilen seçenek: işareti sadece ekranın hafızasında tutmak. Yapıldı (`1ca6583`) |
| S9 | Ders planında aynı yarıyıl ve grupta aynı ders kodu iki kez yazılırsa ne olsun? (DP-09, FE-C-20; 8 Aralık) | Uyarı verilir, kayıt ve Excel yüklemesi engellenmez (dil uyarısı gibi tablonun üstünde). Boş kodlar ve XX'li yer tutucular (BSM3XX, BSM4XX, ÜSDXXX) sayılmaz; farklı gruptaki aynı kod (İME gruplarındaki BSM492) tekrar değildir. Reddedilen: kaydı engellemek, çünkü Excel'de tek satır bütün dosyayı reddettirirdi. Yapıldı (`4c48fd8`) |
| SEC-02 | Yanlış şifre denemesine sınır olsun mu, kim bekletilsin? (8 Aralık) | Bir bilgisayardan bir role 5 dakikada 5 yanlış şifre girilirse o bilgisayar o rol için 5 dakika bekler; başka bilgisayar etkilenmez, şifre sıfırlanınca bekleme kalkar. Reddedilen: rolün tamamını kilitlemek (hesaplar role ait; biri bilerek gerçek kullanıcıyı dışarıda bırakabilirdi). Yapıldı (`4c48fd8`) |
| SC-15 | Öğrencinin not tablosunda üst üste binen aralıklar engellensin mi? (8 Aralık) | Engellenmez, uyarı verilir; uçların değmesi (73-80 / 80-89) de uyarılır. Hesap harften puana gider (harfin üst puanı), puandan harfe gitmez; sonuç bozulmaz, uyarı yanlış aktarımı yakalamak içindir. Yapıldı (`4c48fd8`) |
| S10 | "Grup" sütunu ve Teknik / Sosyal seçmeli ayrımı (DP-10, DP-11) | Grup sütunu sadece o sekmedeki derslerden birinde grup yazılıysa görünür; 8. yarıyıldaki "İME'ye gidenler / gitmeyenler" grupları yerinde kalır. Seçmeli havuzu dersinin türü (Teknik / Sosyal) veritabanında tutulur (V22): adında "teknik" geçen havuz teknik, diğerleri sosyal. "Üniversite seçmeli" (2025-2026) sosyal sayılır: eski planlardaki "sosyal seçmeli" ile aynı 48 SSD dersi. Yarıyıl aralığı (5-6, 7-8) grup adında kalır |
| S6 | İki rolün görünen adı aynı olabilir mi? (KU-11) | Olamaz. Büyük-küçük harf ve fazla boşluk farkı sayılmaz (1.2'de yapıldı) |
| S7 | Şifre sıfırlanınca o hesabın açık oturumları kapansın mı? (KU-14) | Hayır, kapanmaz; kişi kendi şifresini de sıfırlayabilir. Şu anki davranış kalır |
| S2 | Uymayan eşleşme engellensin mi? | Engellenmez. Satır kırmızı olur ve uyarı verilir ("resmi iş, kullanıcı uyarılmalı"), karar komisyonda kalır |
| S3 | Kullanıcının seçtiği sınıf krediye göre önerilenden farklıysa? | Kırmızı yazıyla uyarı verilir |
| S4 | Üniversite / fakülte / bölüm listesi nereden gelecek? | Elde liste yok; en uygun açık kaynaktan (ör. YÖK Atlas) alınır |
| S11 | Kayıt türleri Ayarlar'dan eklenebilsin mi? | Evet. Yeni bir tür (ör. Af) çıktığında veritabanına girmeden Ayarlar'dan eklenir ve güncellenir; koddaki sabit liste kalkar. DGS 3. sınıftan, diğerleri 1. sınıftan başlar ve sınıf sayılan krediyle belli olur. Yeni tür eklenirken sınıf kuralı seçilir: krediye göre ya da sabit sınıf/dönem (1.5'te yapıldı) |
| S12 | Kayıt tarihi boş bırakılabilir mi, en eski değeri ne? | Boş bırakılamaz (formdaki bütün alanlar zorunlu). 2010'dan eski ve bugünden ileri olamaz |
| S13 | Kayıt yeniden kaydedilince notlar yeniden hesaplansın mı? | Notu etkileyen bir şey değişmediyse saklanan notlar ve sınıf kalır; yeni tabloyla hesap ayrı bir düğmeyle yapılır |
| S14 | Word'ü alınmış kayıt sonradan nasıl korunsun? | Kayıt kilitlenir. Düzenlemek için "Düzenlemeyi Aç" düğmesine basılır; sistem "Bu kaydın Word çıktısı alınmıştır. Değişiklik yaparsanız yeni Word belgesi üretilmesi gerekecektir" uyarısını gösterir. Kilidi kimin ne zaman açtığı kaydedilir |
