# Değişiklik istekleri (28 Kasım 2026)

Bu liste `feature/requirements-update` dalındaki işlerin kaynağıdır. Hangi sırayla yapılacağı [roadmap.md](roadmap.md)
dosyasında, nasıl test edileceği [testing/test-plan.md](testing/test-plan.md) dosyasındadır.

Bazı istekler [eslestirme-kurallari.md](eslestirme-kurallari.md) dosyasındaki eski kararları değiştiriyor:
- hazırlık şartı (kural 2b),
- iki sütunlu eşleştirme ekranı,
- formda yıl ve plan seçimi.

Bunlar ve açık sorular netleşince kurallar dosyası güncellenir. O zamana kadar kurallar dosyasında yazanlar geçerlidir.

## 1. Genel sistem ve arayüz

- **Sol üst panel:** Sol üstteki "İntibak Sistemi" yazısının ve paneli açıp kapatan düğmenin ne yaptığı netleşir.
  Sitedeki test ve geçici yazılar (ör. "sitenin üstüne tıklayınca düzenlenebilir") kaldırılır.
- **Giriş yapan kullanıcının adı:** Hangi rolle (Komisyon Başkanı, Üye 1, Üye 2, Sekreter) girildiyse o rolün
  görünen adı sağ üstte dinamik olarak gösterilir.
- **Sayfa yenileme gerekmez:** Bir veri değiştirildiğinde ya da girildiğinde ilgili bileşenler sayfa yenilenmeden
  güncellenir.
- **Kaydetme:** Her değişiklikte "Kaydet"e basmak gerekmez. Hücreye değer yazılıp Enter'a basılınca kaydedilir.
  Düğme kalan yerlerde düğmenin adı "Güncelle" olur.
- **Anında hata uyarısı:** Eksik ya da yanlış bir değerde (geçersiz TC, negatif kredi, hatalı tarih, boş alan) sayfa
  tepkisiz kalmaz. Hatalı alan anında kırmızıyla vurgulanır ve açıklayıcı bir bildirim çıkar.
- **Yıldızlar:** Formdaki bütün alanlar zorunlu olduğu için alanların yanındaki yıldızlar kaldırılır.

## 2. Öğrenci bilgileri ve intibak formu

- **TC Kimlik No:** 11 hane sınırı yetmez. TC algoritması çalışır ve geçersiz numaralar (ör. 99999999999) anında
  engellenir.
- **Üniversite, fakülte ve bölüm:**
  - Elle serbest metin olarak yazılmaz.
  - Türkiye'deki bütün üniversite, fakülte ve bölümler veritabanına aktarılır.
  - Formda yazarak aranan seçim kutusu olarak gelir ("YAL" yazınca Yalova Üniversitesi çıkar).
  - Listede olmayan bir kayıt eklenebilir.
  - Ayarlar menüsüne 5. sekme olarak "Üniversite / Fakülte Ayarları" eklenir.
- **Kayıt tarihi:** Bugünden ileri tarihler (ör. 2030) seçilemez ve elle de girilemez.
- **Kayıt türü:** Yatay Geçiş, DGS, YÖS gibi türler kodda sabit durmaz; Ayarlar'dan eklenir ve güncellenir.
- **İngilizce hazırlık:** Bu alan formdan tamamen kaldırılır. Hazırlık okuyan öğrenci intibaka gelmez; önce
  hazırlığı bitirir, sonra intibak yapılır.
- **Gereksiz alanlar:** Resmi Word formunda karşılığı olmayan alanlar (ör. geldiği bölümün eğitim dili) kaldırılır.
- **Sınıf ve ders planı:**
  - Formda "Eğitim-öğretim yılı" ve "Ders planı" seçilmez.
  - Kullanıcı sadece öğrencinin yerleşeceği sınıfı ve dönemi seçer: 1. Sınıf / 1. Dönem, 2. Sınıf / 3. Dönem,
    3. Sınıf / 5. Dönem.
  - DGS seçilince varsayılan olarak 3. Sınıf / 5. Dönem gelir.
  - Sınıf seçilince sistem o sınıfın ders planını kendisi belirler. Plan formun altında salt okunur bir etiketle
    gösterilir: "Öğrenci 2026-2027 ders planına tabi olacaktır".

## 3. Aktif eğitim-öğretim yılı ve ders planları

- **Sınıf / başlama yılı / ders planı tablosu (Ayarlar):**
  - Sınıfların yanındaki parantez içindeki dönem yazıları kaldırılır.
  - Tablo 3 sütun olur:
    1. Sınıf: 1., 2., 3., 4. Sınıf.
    2. Öğrencilerin başlama yılı: aktif yıl 2026 ise 1. sınıf → 2026, 2. sınıf → 2025, 3. sınıf → 2024,
       4. sınıf → 2023.
    3. Kullanılacak ders planı: sistemdeki geçerli plan. O yılın planı yoksa geriye dönük en yakın plan gelir
       (ör. 2024-2025 planı yoksa 2021-2022 planı).
- **Excel ve PDF içe aktarma:**
  - "Excel Yükle" düğmesinin adı "Excel'den İçeri Aktar" olur.
  - Dışarı aktarma ("Excel'e Aktar") gerekli değilse kaldırılır.
  - Excel ve PDF tek bir düğmeden ya da pencereden yüklenir; dosya uzantısına göre ilgili okuyucu çalışır.
- **Ders planı listesi:**
  - **Sabit başlık:** Aşağı kaydırınca kod, ders adı, kredi, AKTS gibi sütun başlıkları ekranda sabit kalır.
  - **Dönem kısıtı:** 1. sınıf planına ders eklerken sadece 1. ve 2. dönem seçilebilir. Diğer sınıflar da
    kendi dönemleriyle sınırlıdır.
  - **Büyük harf:** Ders kodları yazılırken büyük harfe çevrilir (`bsm` → `BSM`).
  - **Benzersizlik:** Aynı plan içinde aynı dönemde aynı ders kodu (ör. BSM 229) ikinci kez girilemez. Farklı
    planlarda aynı kod olabilir.
  - **Ders içerikleri (16 konu):** Ders planı ekranında düzenlenemez, sadece gösterilir. İçerikler üniversitenin
    Bologna/UBYS sisteminden gelir.
  - **Seçmeli havuzu:** Seçmeli dersler "Teknik Seçmeli" ve "Sosyal Seçmeli" olarak ikiye ayrılır. "Grup" sütunu
    sadece seçmeli havuzunda görünür, 1-4. sınıf zorunlu derslerinden kalkar.

## 4. Ders eşleştirme ve intibak tablosu

- **Word formu düzeninde satırlar:**
  - Soldaki gelen dersler listesi ve alttaki ayrı eşleştirme listesi kaldırılır.
  - Ekran, resmi Word intibak formuyla aynı düzende olur: solda öğrencinin geldiği üniversitede aldığı dersin
    satırı, tam karşısında Yalova Üniversitesi'ndeki eşleşen dersin satırı.
- **Otomatik tamamlama:**
  - Yeni ders eklenince karşılıklı satırlar açılır.
  - Yalova dersi seçilirken bütün liste dökülmez. Ders kodu (ör. BSM3...) ya da adı yazılmaya başlanınca altında
    öneri listesi açılır ve ders oradan seçilir.
- **AKTS ve kredi kontrolü:**
  - Eşleştirme yapılırken mevzuat kuralları otomatik kontrol edilir.
  - Karşı üniversitedeki dersin AKTS'si ya da kredisi Yalova dersininkini karşılamıyorsa (yaklaşık %60-%70 kuralı)
    anında uyarı çıkar ve satır kırmızı olur.
  - Uyumsuz dersin eşleşmesine izin verilmez ([roadmap.md](roadmap.md), açık soru S2).
- **Onay tiki:**
  - Elle girişte her ders için ayrı "Sayıldı mı?" düğmesi olmaz.
  - Yanında küçük bir onay kutusu durur, elle girişte varsayılan olarak işaretli gelir.
  - Asıl amacı PDF'ten okunan satırların kullanıcı tarafından kontrol edilip onaylanmasıdır.
- **Özet bilgiler:** Toplam krediler ve öğrencinin yerleştirildiği sınıf sayfanın en altından en üstteki sabit
  panele taşınır. Ders eklenip çıkarıldıkça anında güncellenir.

## 5. Not dönüşüm tabloları

- **Eksik harf notları:** Mevzuattaki bütün durumlar eklenir: BL (Başarılı), YT (Yeterli), M (Muaf),
  YZ (Yetersiz), BZ (Başarısız), DZ (Devamsız). Not kaydı olmayan ya da muaf sayılan dersler için bu harfler tanımlı
  olur.
- **Aralık doğrulaması:**
  - 0 ile 100 arasındaki bütün değerler eksiksiz kapsanır.
  - Aralıklar birbiriyle çakışmaz.
  - Aralık kutularına harf girilemez, sadece tam sayı girilir.
- **Kaydedilmemiş değişiklik uyarısı:** Kaydetmeden başka bir tabloya geçilirse "Değişiklikler kaybolacak, emin
  misiniz?" diye sorulur.

## 6. Test, veritabanı erişimi ve sunum

- **Önce elle giriş kusursuz olacak:** Elle eşleştirme ve arayüz hatasız çalışmadan PDF okuma adımına geçilmez. PDF
  hatalı okusa bile düzeltme elle giriş ekranından yapılır.
- **Veritabanı erişimi:** Veritabanı Docker konteynerinde çalışıyor. Sunumda veritabanının gösterilebilmesi için
  DBeaver, pgAdmin ya da benzeri bir araçla bağlantı hazır olur.
- **Sınır değer testleri:** Negatif sayılar, aşırı uzun metinler, çakışan tarihler gibi durumlar yazılım test
  tekniklerine uygun olarak test edilir ve belgelenir.
- **AI kullanımı ve kod hakimiyeti:**
  - AI kullanımının nerede ve ne amaçla yapıldığı tez raporunda belirtilir.
  - Kod ve mimari bütünüyle açıklanabilir olur. Bir kütüphane, bir veritabanı sorgusu ya da bir düğmenin rengi
    sunumda anında değiştirilebilir.
