# Durum raporu: 28 Kasım istekleri

Son güncelleme: 8 Aralık 2026. Dal: `feature/requirements-update`.

Bu dosya tek yerde özetler: ne yapıldı, ne kaldı, hangi sorular cevap bekliyor ve hangi küçük işler sonraya
bırakıldı. Ayrıntılar başka belgelerde:
- `docs/roadmap.md`: adımlar ve durumları,
- `docs/testing/test-plan.md`: her testin sonucu ve commit'i,
- `docs/change-requests-2026-11-28.md`: isteklerin kendisi.

## Özet

Yol haritasında 32 adım var.

| Durum | Sayı | Adımlar |
|---|---|---|
| ✅ Bitti ve test sitesinde denendi | 28 | 0.1, 0.2, 0.3, 0.4, 0.5, 1.1, 1.2, 1.5, 1.6, 1.7, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1–3.6, 4.1–4.3, 5.1, 5.2, 5.4 |
| 🔶 Yarım | 3 | 1.3 (kalanı S8), 1.4 (kalanı S9), 5.5 (kalanı W-08 Word'e elle bakma) |
| ✖ Kaldırıldı | 1 | 5.3 (tezde "AI nerede kullanıldı" bölümü olmayacak; 2 Aralık kararı) |

Çalışma şekli:
- Her ekran test sitesinde (frontend 5176, backend 8081, test veritabanı `intibak_sistemi_test`) baştan sona denenir.
- Her düzeltme ayrı commit olur.
- Denemeden sonra test veritabanı eski haline getirilir.
- Çalışan site (5173) ve ana veritabanı değiştirilmedi.

## Yapılanlar

### 1.1 Aktif Eğitim Yılı ✅
- Tablo 3 sütun: Sınıf / Öğrencilerin başlama yılı / Kullanılacak plan. Dönem yazıları kalktı.
- Yıl kutusu yazarken uyarır: boş, tam sayı değil, 2000–2100 dışı.
- Sunucu da sadece tam sayı kabul eder.
- Enter ile kaydeder, düğmenin adı "Güncelle".

### 1.2 Kullanıcılar ✅
- Görünen ad yazarken uyarır: boş, 200 karakterden uzun, başka rolde aynı ad.
- Hatalı bir ad varken hiçbiri kaydedilmez.
- İki rol aynı adı alamaz (S6). Sunucu da kontrol eder.
- Sağ üstteki ad sayfa yenilenmeden güncellenir.
- Ad ve aktif yıl dar ekranda da okunur.
- Enter ile kaydeder, düğmenin adı "Güncelle".

### 1.3 Not Tabloları 🔶
- 100'lük tabloda aralıklar sadece tam sayı olabilir (`85-89`). Ondalık ve harfli yazım anında kırmızı olur.
- Aralıklar 0–100'ü boşluksuz ve çakışmadan kapsamalı. Boşta kalan puan tablonun altında yazar ("85 puan hiçbir
  nota karşılık gelmiyor") ve tablo kaydedilmez. Sunucu da aynı kontrolü yapar.
- Kaydedilmemiş değişiklik varken başka tabloya geçmeden önce "Değişiklikler kaybolacak, emin misiniz?" diye
  sorulur. Sayfa yenilenirken ve kapatılırken de sorulur.
- Enter ile kaydeder, düğmenin adı "Güncelle".
- **Kalan:** BL, YT, M, YZ, BZ notları (S8).

### 1.4 Ders Planları 🔶
- Düğmenin adı "Excel'den İçeri Aktar" oldu. "Excel'e aktar" düğmesi kalktı.
- Aşağı kaydırınca sütun başlıkları üstte sabit kalır.
- Ders kodu yazılırken büyük harfe çevrilir (`isg` → `İSG`). Sunucu da büyük harfle kaydeder.
- Her sınıf sekmesinde sadece o sınıfın dönemleri seçilebilir (1. sınıf: 1 ve 2).
- Tablo laptop ekranında (1366 px) sağa kaymadan sığar. Küçük kutular dar, kalan yeri Ders adı alır. Üstte sabit
  duran başlıklar büyük, kalın ve renkli zeminli; T ve U'nun üzerine gelince "Teorik saat", "Uygulama saati" yazar.
- "Grup" sütunu sadece o sekmedeki derslerden birinde grup yazılıysa görünür: 1–3. sınıfta yok, 4. sınıfta (İME'ye
  gidenler / gitmeyenler) ve seçmeli sekmelerinde var. Sadece ekranda gizlenir, grup verisi kalır.
- Seçmeli havuzu iki sekmeye ayrıldı: "Teknik seçmeliler" ve "Sosyal seçmeliler". Her havuz dersinin türü
  veritabanında tutulur (V22, `plan_course.elective_type`). Mevcut dersler grup adından doldu: adında "teknik"
  geçen havuz teknik, diğerleri ("sosyal seçmeli" ve 2025-2026'daki "üniversite seçmeli", aynı SSD dersleri) sosyal.
  Excel yüklenirken de aynı kural uygulanır. Seçmeli sekmesinde yarıyıl yerine "Tür" kutusu var; tür değişince ders
  öbür sekmeye geçer. Ana veritabanına bu dal çalışan siteye alındığında eklenir.
- Ders içeriği bu ekranda düzenlenmez, sadece gösterilir. İçerik belgesinden yükleme duruyor.
- T, U, Kredi, AKTS kutuları negatif, 999.9'dan büyük ya da iki ondalıklı sayıda anında kırmızı olur.
- Enter ile kaydeder, düğmenin adı "Güncelle".
- **Kalan:** aynı plan ve dönemde aynı kod (S9).

### 1.7 Ayarlarda kaydetme ✅
Kullanıcılar, Aktif yıl, Not tabloları ve Ders planları ekranlarında Enter kaydeder ve düğmenin adı "Güncelle".

### 2.1 Öğrenci formu: anında uyarılar ✅
- TC Kimlik No yazarken resmi algoritmayla kontrol edilir (`99999999999` anında kırmızı). Boşluklar silinir.
- Kayıt tarihi bugünden ileri olamaz. Takvimde ileri gün seçilemez, elle yazılırsa kırmızı olur. Sunucu da
  reddeder. "Bugün" Türkiye saatine göredir.
- Boş TC, ad-soyad ya da geçiş türüyle Kaydet'e basılırsa hiçbir şey gönderilmez. Alanlar kırmızı olur, üstte
  hataların özeti çıkar.
- Ders satırlarında kredi ve AKTS negatif ya da hatalıysa anında kırmızı olur.
- Formdaki bütün alanlar zorunlu: üniversite, fakülte / bölüm ve kayıt tarihi de boş bırakılamaz. Sunucu da reddeder.
- Kayıt tarihi 2010'dan eski olamaz. Takvimde 2010 öncesi seçilemez, elle yazılırsa kırmızı olur.
- LEN-01…03 (karakter sınırları) test sitesinde denenmedi (A16).

### 2.2 Yıldızlar ve geçici yazılar ✅
Zorunlu alan yıldızları ve "ileride transkript okuma" yazısı kalktı.

### 2.3 İngilizce hazırlık ve bölüm dili ✅
- Formdan "İngilizce hazırlık" ve "Geldiği bölümün eğitim dili" alanları kalktı.
- Hazırlık şartı (kural 2b) hesaptan kalktı: İngilizce karşı derste artık "Hazırlık şartı" uyarısı çıkmıyor.
- Kurallar belgesinde kural 2b "kaldırıldı" olarak işaretlendi.
- Eski kayıtlardaki değerler veritabanında duruyor (A15).

### 1.5 Kayıt Türleri ✅
- Ayarlar'da yeni "Kayıt Türleri" sayfası var. Türler buradan eklenir, adı ve sınıf kuralı düzenlenir; yeni bir tür
  için veritabanına girilmez.
- Her türün sınıf kuralı seçilir:
  - krediye göre: sayılan Yalova kredisi 30'dan az 1. sınıf, 30-60 arası 2. sınıf, 60'tan fazla 3. sınıf,
  - sabit sınıf ve dönem: ör. DGS 3. sınıf, 5. dönem. Dönem, seçilen sınıfın dönemlerinden biri olmalı.
- Hazır gelen türler eskisiyle aynı: Yatay geçiş, Dikey geçiş (DGS), Af, YÖS, ÖSYS. Sadece DGS sabit sınıflı.
- Kayıtta kullanılan tür silinmez, pasif yapılır. Pasif tür yeni kayıtta seçilemez; onu kullanan eski kayıt açılınca
  türü "(pasif)" olarak görünür ve kaydedilebilir. Hiçbir kayıtta kullanılmayan tür silinebilir. En az bir aktif tür
  kalmak zorunda.
- Aynı ad iki kez eklenemez (büyük/küçük harf farkı sayılmaz).
- Kullanılan bir türün sınıf kuralı değişirse kayıtlardaki sınıf kendiliğinden değişmez; kayıt açılınca "Yeniden
  hesapla" düğmesi çıkar (2.6 ile aynı mantık).
- Word formundaki "KAYIT TÜRÜ" satırında artık sabit "DİKEY GEÇİŞ / YATAY GEÇİŞ / YÖS / ÖSS" yazısı yok; kaydın kendi
  türü yazılır.
- Veritabanına yeni tablo eklendi (V21, `transfer_type`). Kayıtlar türe bağlandı, eski metin sütunu kalktı. Ana
  veritabanına bu dal çalışan siteye alındığında eklenir; oradaki tek kayıt (Yatay geçiş) yeni türüne bağlanır.

### 2.5 Sınıf seçimi ve otomatik ders planı ✅
- Formda eğitim yılı ve "Yalova ders planı" seçimi kalktı. Üstte "Yerleşeceği sınıf / dönem" kutusu var; üç seçenek:
  1. sınıf 1. dönem, 2. sınıf 3. dönem, 3. sınıf 5. dönem.
- Geçiş türü seçilince sınıf kendiliğinden gelir: sabit sınıflı türde (DGS) kendi sınıfı, diğerlerinde 1. sınıf
  1. dönem.
- Ders planı seçilen sınıftan otomatik gelir ve "Öğrenci 20XX-20XX ders planına tabi olacaktır" diye yazılır. Plan
  yılı = kaydın yılı - (sınıf - 1). O yılın planı yoksa ondan önceki en yakın plan alınır ve bu yazılır; hiç plan yoksa
  kırmızı yazıyla Ayarlar > Ders Planları'na yönlendirilir.
- Kaydedilmiş bir kayıt kendi planıyla açılır. Planı şu an seçilecek plandan farklıysa "Güncel planı kullan" düğmesi
  çıkar.
- Seçilen sınıf krediye göre önerilenden farklıysa (S3) sınıf kutusu ve Yerleşim bölümü kırmızı yazar ve "Önerilen
  sınıfı seç" düğmesi çıkar. Kayıt engellenmez; karar komisyonundur.
- Ayarlar > Kayıt Türleri'nde sabit sınıf da aynı üç seçenekle sınırlandı; sunucu da başkasını kabul etmiyor. Hazır
  türlerden sadece DGS sabit (3. sınıf 5. dönem), migration gerekmedi.
- Sunucu, kayıttaki sınıf kararında da sadece bu üç seçeneği kabul ediyor (`282b4d1`). 4. sınıf yok: Yatay Geçiş
  Yönergesi'ne göre lisansın son iki yarıyılına yatay geçiş yapılamaz. Ana veritabanındaki tek kayıtta elle seçilmiş
  sınıf yok, bu yüzden hiçbir kayıt etkilenmedi.
- Sınıf değiştirilince plan değişir ama daha önce eşleştirilmiş Yalova dersleri satırlarda kalır; kontrolü
  komisyondadır. Eşleştirme ekranı 3.x'te yeniden yapılacak.

### 2.6 Kaydedilen notların korunması ve Word kilidi ✅
- Kayıt tekrar kaydedilirken notu etkileyen bilgiler (not, kredi, not tablosu, eşleştirme, "sayıldı", geçiş türü)
  değişmediyse saklanan notlar ve sınıf aynen kalır. Sadece adı düzeltmek notu değiştirmez.
- Not tablosu sonradan değiştiyse formdaki bilgi kutusunda "Yeniden hesapla" düğmesi çıkar. Basınca yeni hesap ekranda
  görünür; "Kaydet"e basılmadıkça kayıt değişmez.
- Notu etkileyen bir bilgi değişirse bütün kayıt şu anki tablolarla yeniden hesaplanır (sadece o satır değil).
- Word çıktısı alınan kayıt kilitlenir: alanlar, belge yükleme ve Kaydet düğmeleri kapanır, sunucu da değişikliği
  reddeder.
- "Düzenlemeyi Aç"a basınca "Bu kaydın Word çıktısı alınmıştır. Değişiklik yaparsanız yeni Word belgesi üretilmesi
  gerekecektir" uyarısı çıkar. Onaylanınca kayıt "Değiştiriliyor" olur. Kimin ne zaman açtığı kaydedilir ve Word
  çıktıları altında "Kilidi açanlar" listesinde görünür.
- Yeni Word alınınca kayıt tekrar kilitlenir. Eski Word'ler arşivde kalır.
- Veritabanına yeni tablo eklendi (V20, `intibak_unlock`). Ana veritabanına bu dal çalışan siteye alındığında eklenir.

### 3.1 Eşleştirme ekranı Word düzeninde ✅
- Soldaki ders listesi ve alttaki ayrı eşleştirme listesi kalktı. Her satırda solda öğrencinin aldığı ders, tam
  karşısında Yalova dersi var.
- Yalova dersi, kutuya tıklayıp kodu ya da adı yazılarak seçilir.
- Aynı Yalova dersi ikinci bir derse seçilince iki ders tek satırda birleşir (çoğa-bir). Listede o ders için
  "… satırında, seçilirse birleşir" yazar. "Satırdan ayır" birleşik satırdan bir dersi ayırır.
- Seçilen sınıfın planında olmayan Yalova dersi satırda turuncu uyarıyla gösterilir (A18 kapandı).
- Planda iki grupta duran aynı ders (BSM492, STJ-401) listede bir kez çıkar.

### 3.2 Yalova dersi seçerken arama ✅
- Kutu boşken liste açılmaz; bütün plan dökülmez.
- Kodun başı yazılınca (`BSM3`) sadece o kodla başlayan dersler çıkar. Ad yazılınca adında geçen dersler çıkar.
  Önce kodu uyanlar, sonra adı uyanlar gelir.
- Boşluk, tire, büyük-küçük harf ve Türkçe harf farkı sayılmaz: `bsm 151`, `stj4`, `turk dili` de bulur.
- İlk uyan ders işaretli gelir; kodu yazıp Enter'a basmak seçmeye yeter. Uyan ders yoksa "Planda bu yazıya uyan ders
  yok" yazar.

### 3.3 "Sayılır" onay tiki ✅
- "Sayıldı" kutusunun yerinde "Sayılır" sütununda küçük bir tik var: işaretliyse yeşil tik, değilse boş daire.
  Üzerine gelince ne olduğu yazar.
- 5 Aralık'tan beri: tik hiçbir zaman kendiliğinden işaretlenmez, hoca koyar. Sistem sadece komisyonun dokunmadığı
  tikli satırın tikini olumsuz öneriyle kaldırabilir. Sadece tikli satırlar sayılır ve Word'e girer. Sütunun adı
  "Eşleşme".
- Komisyon tike tıkladıktan sonra sistem onu değiştirmez. Kaydedilmiş kayıt açıldığında da kayıttaki karar kalır.

### 3.4 Kredi ve sınıf paneli ✅
- Formun en üstünde iki ayrı kutu. Soldaki: sayılan kredi, önerilen sınıf, seçilen sınıf ve önerinin gerekçesi.
  Sağdaki: "Kontrol ettim / Onaylıyorum" kutusu, Kaydet ve "Kaydet ve Word'e aktar" düğmeleri. Kutular sayfayla
  birlikte kayar, formun üstüne binmez.
- Ders eşleştirildikçe ya da "Sayılır" tiki değiştikçe sayfa yenilenmeden güncellenir.
- Seçilen sınıf öneriden farklıysa panel kırmızı olur ve "Önerilen sınıfı seç" düğmesi çıkar. Kayıt engellenmez.
- Sayılar ve gerekçe sunucudan gelir; sınıf sınırları (30, 60) ekranda ayrıca yazılmaz. Sınır kuralı değişirse
  (S15) sadece sunucu değişir. Sayfanın altındaki eski "Yerleşim" bölümü bu panele taşındı.

### 3.5 Kredi uyumu ✅
- Satırdaki öğrenci derslerinin toplam kredisi, Yalova derslerinin toplam kredisinin yarısından azsa satır kırmızı olur
  ve "Kredi uyumsuz" yazar (S1'in geçici kuralı, kural 6).
- Bir tarafta kredisi girilmemiş ders varsa AKTS'ye bakılır; o da eksikse kontrol yapılmaz.
- Kırmızı satır kaydı engellemez ve "Sayılır" tikini değiştirmez; karar komisyonundur (S2). Hesap sunucuda yapılır.

### 3.6 Eşleştirme ve not çevirme testleri ✅
- Test planındaki boş satırlar için 79 yeni otomatik test (`MatchRulesTest`): PT1'in bütün sınırları, PT2 ve PT3'ün
  bütün harfleri, öğrencinin not tablosuyla iki adımlı çeviri, eşleştirme kurallarının karar tablosu (D1…D10),
  ad karşılaştırma, çoğa-bir not birleştirme, sınıf sınırları ve sayılan kredinin toplanması.
- Ekranda iki test daha: kaldırılan eşleştirme kendiliğinden geri gelmez (FE-C-12); eksik bilgi ve kural uyarısı ayrı
  görünür (FE-C-15).
- Hepsi ilk çalıştırmada geçti; yeni bir hata bulunmadı. Komisyona sorulan ❓ durumlar cevap bekliyor.

### 4.1 Sol üst menü ✅
- "İntibak Sistemi" yazısı ana sayfaya (İntibak Kayıtları) götürür.
- ☰ düğmesi sol menüyü gizler / gösterir; üzerine gelince ne yaptığı yazar. Geniş ekranda tercih hatırlanır.
- Dar ekranda (900 px altı) menü kapalı başlar, açılınca sayfanın üstüne gelir ve bir sayfa seçilince kapanır; sayfa
  artık daralmıyor (A4 kapandı). Kullanıcılar tablosu 700 px'te yana kaymıyor (A8 kapandı).
- Ders planı tablosu içerikler doluyken de 1366 px'e sığıyor (`54c8710`).

### 4.2 Sayfa yenilemeden güncelleme ✅
- Başka bir üyenin yaptığı değişiklik açık sayfalara kendiliğinden gelir: sekmeye / pencereye dönünce hemen, yoksa
  en geç 30 saniyede. Kayıt listesi ve sayılar, Kayıt Türleri, Not Tabloları, Ders Planları ve formdaki açılır
  listeler.
- Not tablosunda ya da planda kaydedilmemiş bir değişiklik varken ekrandaki tablo değişmez; yazılan silinmez.

### 4.3 Aynı anda çalışma, oturum, sunucu kapalı, çift tıklama ✅
- İki kişi aynı kaydı açıp ikisi de kaydederse ikinci kaydeden, "Bu kayıt siz açtıktan sonra … tarafından
  değiştirildi" uyarısını alır; birincinin değişikliği silinmez. Uyarı Kaydet düğmesinin hemen altında çıkar.
- Aynı kayda aynı anda iki Word çıktısı alınabilir; çıktılar sırayla numaralanır, hata vermez.
- Kaydet'e (ve Word, iptal, ekleme düğmelerine) hızlıca iki kez basmak işi iki kez yapmaz.
- Oturum düşerse (sunucu yeniden başlatıldı ya da süre doldu) kullanıcı giriş ekranına atılmaz: sayfanın üstünde
  şifre penceresi açılır, formda yazılanlar kalır, giriş yapınca kaydedilebilir.
- Sunucu kapalıysa "Sunucuya ulaşılamıyor…" uyarısı çıkar; ekrandaki bilgiler silinmez.
- Yeni kayıt, kaydedildiği andaki aktif yılı alır (A3 kapandı).

### 0.5 Türkçe hata mesajları ve ortak uyarı yapısı ✅
- Bozuk ya da yanlış bilgi gönderilirse sunucu hangi alanın neden geçersiz olduğunu Türkçe söyler: "Yıl" tam sayı
  olmalı, sayı çok büyük, "Kayıt tarihi" takvimde olan bir gün olmalı (2026-02-30), "Kredi" sayı olmalı, istek boş
  ya da bozuk (A1 kapandı).
- Beklenmeyen bir hatada kullanıcıya iç ayrıntı gitmez; Türkçe genel bir mesaj gider, ayrıntı sunucu günlüğüne yazılır.
- Bütün ekranlarda aynı uyarı: hatalı kutu anında kırmızı ve altında açıklaması var. "Kaydet / Güncelle" artık hata
  varken kapanmıyor; basınca hiçbir şey gönderilmiyor, üstte neyin düzeltileceği listeleniyor. Listedeki maddeye
  basınca o kutuya gidiliyor (ders planında ders başka sekmedeyse önce o sekme açılıyor).
- Kaydedilmemiş değişiklik varken menüden başka sayfaya geçilirse, geri tuşuna basılırsa, "Çıkış yap"a basılırsa ya
  da sayfa kapatılırsa "Değişiklikler kaybolacak, emin misiniz?" diye soruluyor (A2, A9 kapandı). Boş formda ve
  kaydettikten sonra sorulmuyor.

### 0.3 Gerçek veritabanıyla otomatik testler ✅
- Testler artık her çalıştırmada boş bir PostgreSQL açıp bütün veritabanı adımlarını (V1–V24) uyguluyor; geliştirme ve
  asıl veritabanına dokunmuyor.
- Sınananlar: başlangıç verisi (4 rol, not tabloları, kayıt türleri), veritabanı kısıtları, aynı kaydı iki kişinin
  aynı anda kaydetmesi ve aynı anda iki Word çıktısı.
- Bulunan eksik: TC Kimlik No için veritabanında biçim kısıtı yoktu; eklendi (11 hane, 0 ile başlamaz).

### 0.4 GitHub'da otomatik testler (CI) ✅
- Her push'ta GitHub bütün testleri kendisi çalıştırır: backend (gerçek veritabanı testleri dahil) ve ekran tarafı
  (kod denetimi, tip kontrolü, testler, derleme). Bir şey bozulursa commit'in yanında kırmızı çarpı görünür.
- Gerçek veri ve şifre kullanılmaz; her çalıştırmada boş bir veritabanı açılır.
- İlk çalışmada bir hata yakalandı: Word dosyasındaki "büyük harf" biçimli yazı, dili Türkçe olmayan bir
  bilgisayarda "İ" yerine "I" ile okunuyordu ("ÖĞRENCI", "GIRIŞ"). Ders içeriği yüklemede de aynı sorun vardı;
  ikisi de düzeltildi.

### 5.1 Test raporu ✅
- `docs/testing/test-raporu.md`: test planındaki 391 satırdan 246'sı geçti, 92'si henüz yazılmadı, 9'u karar
  bekliyor, 8'i bilinen risk ya da istek dışı küçük fark.
- Denerken 20 hata bulundu ve düzeltildi; yarısını elle deneme ve test sitesi buldu.
- Raporda karar bekleyen testler (89.01'in yuvarlanması, FF'li çoğa-bir satır, Türkçe harfsiz ders adları, iptal
  edilmiş kayıt) ve bilinen riskler (not tablosunda çakışan aralık, Roma rakamı V, şifre denemesi sınırı) ayrıca yazılı.

### 5.4 Sunum rehberi ✅
- `docs/sunum-rehberi.md`: sunumda "şunu değiştir" denirse nereye bakılacağı: bir isteğin ekrandan veritabanına
  yolu, ana renk ve tek düğmenin rengi, menü yazıları, sorguların metot adından nasıl üretildiği ve SQL'in konsolda
  görünmesi, sınıf eşikleri gibi kural sabitleri, yeni sütun eklemenin adımları, kütüphanelerin ne işe yaradığı,
  Word şablonu.
- Test sitesinde denendi: ana renk değişince düğme sayfa yenilenmeden yeşile döndü; geri alındı.

### 5.2 Veritabanına bağlanma ✅
- `docs/veritabani-baglanti.md`: DBeaver ve pgAdmin ile bağlanma adımları, sunumda yanlışlıkla değişiklik
  yapılmasın diye salt okunur bağlantı, sunumda gösterilecek hazır sorgular (öğrenci adı ve TC olmadan), yedek alma
  ve geri yükleme.
- Test veritabanında denendi: bilgisayarın 5433 portundan bağlanıldı, salt okunurken değişiklik reddedildi; yedek
  geçici bir veritabanına yüklendi ve satır sayıları birebir tuttu.
- 2 Aralık: DBeaver kuruldu ve veritabanına ekrandan bağlanıldı; adım bitti.

### 1.6 ve 2.4 Üniversite / fakülte / bölüm listesi ✅
- Liste sadece YÖK'ten gelir (V25); elle ekleme ya da düzenleme ekranı yok. Formdaki "Geldiği üniversite" ve
  "Fakülte / Bölüm" kutuları yazarken öneriyor; listede olmayan ad yazıldığı gibi kabul ediliyor.

### 2–8 Aralık: eşleştirme ekranı ve düzeltmeler ✅
- İsme göre öneri (eş anlamlılar, kod, kredi/AKTS) kesik çerçeveyle kutuya yazılır; açılır listede en iyi üç aday ve
  öğrencinin yarıyılından başlayan tam plan. Kural 1 öneride de geçerli; boş kalan kutunun altında nedeni yazar.
- Tek tablo düzeni; dar ekranda satır ikiye iner. Biçimi yanlış kredi, AKTS ve not anında kırmızı.
- Ders planı ekranında adı ile dili uyuşmayan dersler uyarıyla listelenir.
- Açılamayan (yarım inmiş, bozuk, şifreli) PDF yüklenmez. TC kutusu 11 hanede durur.
- Eşzamanlı düzenleme koruması (sürüm alanı, V26), API ve güvenlik testleri, Playwright ana akış testi.

### Testler
- API ile ve ekranda denendi:
  - GT-01…19 (not tabloları),
  - DP-01…13 (ders planları),
  - NUM-01…08, LEN-11…14,
  - TC-01…13, DT-01…03, FE-C-04…08, FE-C-09, FE-C-11…15, FE-C-16…19, FE-C-24, AC-04, AC-05, DT-E1…E7, PT1/PT2/PT3, SC-03…06, NM, CB, PL-01…08, PL-17…21.
- Yeni birim testleri:
  - Excel'de kredi hücresine yazı (UP-21),
  - 1000 satır sınırı (LEN-15).
- 8 Aralık: backend 340, frontend 333 test geçiyor; Playwright ana akış 1/1. Test planı 421 satırın 326'sı ✅.

## Yapılmayanlar

| Adım | İş | Neden |
|---|---|---|
| 5.5 (kalanı) | W-08: Word çıktısına gözle bakmak | Bu bilgisayarda Word / LibreOffice yok; kullanıcı bakacak |
| — | İki transkriptle uçtan uca deneme ve bütün sayfaların görünüm kontrolü | Sıradaki iş |
| — | Test planında 38 ⬜ satır (FE-C-10, FE-C-23, E2E-04, E2E-06, ST-*, UP-*, NF-*) | Sırayla |

## Cevap bekleyen sorular

| # | Soru | Beklettiği adım |
|---|---|---|
| S1 | Kredi oranı kesin olarak ne olsun (%65 mi, yıllık derste kredi ×2 mi, kredi yoksa AKTS %75 mi)? Şimdilik geçici kural: yarısının altı kırmızı | 3.5 (geçici kuralla yapılabilir) |
| S15 | **Büyük açık soru.** Sınıf hesabı Senato Esasları'na (22.06.2023/261, Madde 6/b) uymuyor olabilir. Sistemdeki kural 7: sayılan bütün derslerin Yalova kredisi toplamı 30'dan az 1. sınıf, 30-60 2. sınıf, 60'tan fazla 3. sınıf. Senato 6/b: sadece eşdeğer sayılan **zorunlu** derslerin **AKTS** toplamına bakılır; 1. yılın bütün zorunlu derslerinin AKTS toplamının yarısından bir fazlaysa 3. yarıyıl (2. sınıf), 1. ve 2. yılın zorunlu derslerinin AKTS toplamının yarısından bir fazlaysa 5. yarıyıl (3. sınıf). Sınırlar öğrencinin planından hesaplanır, sabit sayı değildir. Hangisi uygulanacak? | Sınıf önerisi (kural 7). Cevap gelene kadar sistem 30/60 kuralıyla önerir; komisyon sınıfı her zaman kendisi seçebilir |

Sonraya bırakılanlar (küçük işlerle birlikte bakılacak):
- **S5:** test planındaki kitap atıflarının sayfa numaraları kitaplardan doğrulanacak.
- **S8:** BL, YT, M, YZ, BZ notlarının hesapta nasıl davranacağı.
- **S9:** aynı planda aynı ders kodunun tekrarı (yer tutucu kodlar, İME grupları).
- **S16–S19 (8 Aralık taraması, mevzuattan):** Yabancı Dil dersleri kredisine bakılmadan eşdeğer mi (Senato 5/b),
  DC/DD şartlı mı, Af ile gelenin planı, eş anlamlı sözlüğe eklenecek çiftler. Ayrıntı `roadmap.md`.
- Diğer karar bekleyenlerin tam listesi: `calisma-sureci.md` "Şu anki durum".

Cevaplananlar:
- **S10:** "Grup" sütunu sadece dolu olduğu sekmede görünür; İME grupları yerinde kalır. Seçmeliler Teknik / Sosyal
  diye veritabanında ayrılır; "üniversite seçmeli" sosyal sayılır (eski "sosyal seçmeli" ile aynı SSD dersleri).
- **S2:** Uymayan eşleşme engellenmez. Satır kırmızı olur, uyarı verilir, karar komisyonda kalır.
- **S3:** Seçilen sınıf krediye göre önerilenden farklıysa kırmızı yazıyla uyarı verilir.
- **S4:** Elde liste yok. Üniversite / fakülte / bölüm listesi en uygun açık kaynaktan (ör. YÖK Atlas) alınır.
- **S6:** İki rol aynı adı alamaz.
- **S7:** Şifre sıfırlanınca açık oturumlar kapanmaz.
- **S11:** Kayıt türleri Ayarlar'dan eklenir ve güncellenir; yeni bir tür için veritabanına girilmez. DGS 3. sınıftan,
  diğerleri 1. sınıftan başlar ve sınıf sayılan krediyle belli olur. Yeni türde sınıf kuralı seçilir: krediye göre ya
  da sabit sınıf/dönem (1.5'te yapıldı).
- **S12:** Kayıt tarihi boş bırakılamaz, 2010'dan eski ve bugünden ileri olamaz. Formdaki bütün alanlar zorunludur.
- **S13:** Notu etkileyen bir şey (not, kredi, dil, not tablosu, eşleştirme, geçiş türü) değişmediyse saklanan
  notlar ve sınıf kalır. Yeni tabloyla hesap ayrı bir "Yeniden hesapla" düğmesiyle yapılır.
- **S14:** Word'ü alınmış kayıt kilitlenir. Düzenlemek için "Düzenlemeyi Aç"a basılır; sistem "Bu kaydın Word çıktısı
  alınmıştır. Değişiklik yaparsanız yeni Word belgesi üretilmesi gerekecektir" uyarısını gösterir. Kilidi kimin ne
  zaman açtığı kaydedilir.

## Açık kalanlar (küçük işler, sonraya bırakıldı)

| # | Konu | Ne olacak |
|---|---|---|
| A5 | ~~Girişsiz değiştirme isteği 401 yerine 403 alıyor (yine reddediliyor)~~ | Yapıldı (`659b2aa`): girişsiz `/api` isteği 401 alıyor |
| A7 | Görünen adda küçük sunucu ayrıntıları (içteki çift boşluk vb.) | İstekte yok |
| A10 | 100'lük tabloda aynı kutu hem aralık hem özel not (DEVAMSIZ) için; rakamsız yazı özel not sayılıyor | Ayrı kutu istenirse yapılır |
| A11 | Ders planı için "Excel ve PDF tek düğmeden" yapılmadı: PDF plan okuyucu yok | PDF plan örneği gelince |
| A12 | ~~"Excel'e aktar" düğmesi kalktı ama sunucudaki adresi duruyor~~ | Yapıldı (`659b2aa`): sunucudaki adres de silindi |
| A14 | UP-21, LEN-15 test sitesinde dosya yüklenerek denenmedi | Birim testleriyle ✅; elle deneme isteğe bağlı |
| A15 | Hazırlık ve bölüm dili formdan ve hesaptan kalktı ama veritabanı kolonları ve API alanları duruyor | Sonra migration ile silinir |
| A16 | Ad-soyad, üniversite, fakülte / bölüm karakter sınırları (LEN-01…03) test sitesinde denenmedi | Birim testleriyle ✅; elle deneme isteğe bağlı |
| A17 | Word'de sayfa taşınca sütun başlıkları tekrar etmiyor (tekrar ettirilirse öğrenci bilgileri de tekrar eder) | Karar verilir |

## Sıradaki işler

Sırayla:
1. İki transkriptle uçtan uca deneme (çoğa-bir, İngilizce adlı dersler, belge yükleme, Word) ve sayfaların görünümü.
2. Eşleştirme ekranının eksik testleri (FE-C-10, FE-C-23, E2E-04, E2E-06), sonra ST-*, UP-*, NF-*.
3. Asıl siteye geçiş kontrol listesi: yedek, birleştirme (V20–V28), BSM800'ü silmek, Mobil Uygulama içeriği.
4. Karar bekleyen sorular (S1, S8, S9, S15–S19) ve testler (test raporu bölüm 5); W-08 kullanıcıda.

Sorular cevaplandıkça bekleyen adımlar araya alınır.
