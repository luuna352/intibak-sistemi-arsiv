# Danışman geri bildirimi (28 Kasım 2026)

Danışman hocanın 28 Kasım 2026 görüşmesinde verdiği geri bildirim, kullanıcının getirdiği metinle aynen aşağıdadır.
Bu liste `feature/advisor-review` dalındaki işlerin kaynağıdır. Maddeler tek tek ele alınır; her biri tarayıcıda
denenip "oldu" diye doğrulanmadan bir sonrakine geçilmez.

Bu notlardan bazıları eski kararları değiştiriyor (ör. hazırlık şartı kural 2b, iki sütunlu eşleştirme ekranı,
formda yıl/plan seçimi). Bunlar ve açık sorular (kredi oranı, uyumsuz eşleşmenin engellenip engellenmeyeceği, sınıf
seçimiyle kredi önerisinin ilişkisi, üniversite listesinin kaynağı) kullanıcıyla netleşince
`docs/eslestirme-kurallari.md` güncellenir. O zamana kadar orada yazan kurallar geçerlidir.

## Hocanın notları (aynen)

1. Genel Sistem, Kullanıcı Ekranı ve Arayüz Kuralları

* Sol Üst Panel ve Tıklama Alanları: Sol üst köşedeki "İntibak Sistemi" yazısına veya paneli açıp kapatan butonlara tıklandığında ne olduğu netleştirilmelidir. Sitedeki "sitenin üstüne tıklayınca düzenlenebilir" gibi test/geçici yazıları kaldırılmalıdır.
* Giriş Yapan Kullanıcı Adı: Giriş ekranında (Komisyon Başkanı, Üye 1, Üye 2, Sekreter) kiminle girildiyse sağ üstte veya ekranda o kişinin adının (örneğin İlke) dinamik görünmesi sağlanmalıdır.
* Sayfa Yenileme (Refresh) Zorunluluğunun Kaldırılması: Herhangi bir veriyi değiştirdiğinizde veya girdiğinizde sayfa yenilenmeden (refresh yapılmadan) alt bileşenler anında güncellenmelidir.
* Kaydet Butonlarının Mantığı: Her adında "Kaydet" butonuna basılması kullanıcı deneyimini zorlaştırmaktadır. Hücreye değer yazılıp Enter'a basıldığı anda sistem otomatik kaydetmeli/güncellemelidir. Buton kullanılacaksa adı "Güncelle" yapılmalıdır.
* Hata Anında Anlık Görsel Uyarı (Kırmızı Çizgi): Eksik veya yanlış bir değer (örneğin geçersiz TC, negatif kredi, hatalı tarih) girildiğinde veya alan boş bırakıldığında sayfa tepkisiz kalmayacak; hatalı hücre anında kırmızı ile vurgulanacak ve açıklayıcı pop-up/bildirim gösterilecektir.
* Zorunlu Alan İndikatörleri ( Yıldızlar):* Formdaki tüm alanlar zaten zorunlu olduğu için her alanın yanındaki yıldız simgeleri kaldırılmalıdır.

2. Öğrenci Bilgileri ve İntibak Başvuru Formu

* TC Kimlik No Doğrulaması: Sadece 11 hane sınırlaması yeterli değildir; arka planda TC Kimlik No kontrol algoritması çalıştırılmalı ve geçersiz numaralar (örneğin 9999...) anında engellenmelidir.
* Üniversite, Fakülte ve Bölüm Seçimi (Arama Kutulu Seçim):
   * Kullanıcıya üniversite, fakülte ve bölüm isimleri elle (text olarak) yazdırılmayacaktır.
   * Türkiye'deki tüm üniversite, fakülte ve bölüm listesi veri tabanına aktarılmalı ve formda arama kutulu (searchable combobox) olarak sunulmalıdır (örneğin "YAL" yazınca Yalova Üniversitesi gelmelidir).
   * Listede bulunmayan yeni bir üniversite/fakülte girilmek istendiğinde bunu ekleme imkanı tanınmalıdır.
   * Ayarlar Menüsüne 5. Sekme: Üniversite ve Fakülte tanımlamalarını yönetebilmek için Ayarlar menüsüne "Üniversite / Fakülte Ayarları" başlığı eklenmelidir.
* Kayıt Tarihi Kontrolü: Tarih seçicide bugünün tarihinden ilerideki (örneğin 2030 yılı gibi) mantıksız tarihler seçilememeli ve girilememelidir.
* Kayıt Türü Menüsü: Yatay Geçiş, DGS, YÖS gibi kayıt türleri sabit kodlanmayıp Ayarlar menüsünden dinamik eklenebilir/güncellenebilir yapılmalıdır.
* İngilizce Hazırlık Kutucuğunun Kaldırılması: Formdaki "İngilizce Hazırlık" işaret kutusu tamamen kaldırılacaktır. Çünkü hazırlık okuyacak öğrenci ders intibakına gelmez; önce hazırlığı bitirir, sonra intibak işlemi yapılır.
* Gereksiz/Uydurma Alanların Temizlenmesi: Geldiği bölümün eğitim dili gibi resmi Word formunda karşılığı olmayan lüzumsuz alanlar formdan çıkarılmalıdır.
* Sınıf ve Ders Planı Seçimi Otomasyonu:
   * Formda kullanıcıya "Eğitim Öğretim Yılı" veya "Ders Planı" seçtirilmeyecektir.
   * Kullanıcı sadece öğrencinin yerleşeceği sınıfı/dönemi seçecektir (1. Sınıf / 1. Dönem, 2. Sınıf / 3. Dönem, 3. Sınıf / 5. Dönem).
   * Dikey Geçiş (DGS) seçildiğinde sistem otomatik olarak varsayılan 3. Sınıf (5. Dönem) getirmelidir.
   * Sınıf seçildiği anda sistem, o sınıfın tabi olduğu Ders Planını otomatik belirleyecek ve formun altında salt okunur (düzenlenemez) bir bilgi etiketi olarak gösterecektir ("Öğrenci 2026-2027 ders planına tabi olacaktır" şeklinde).

3. Aktif Eğitim Öğretim Yılı ve Ders Planları Yönetimi

* Sınıf - Başlama Yılı - Ders Planı Tablosu (Ayarlar):
   * Sınıfların yanındaki parantez içi dönem yazıları kaldırılacaktır.
   * Tablo net 3 sütundan oluşacaktır:
      1. Sınıf: 1. Sınıf, 2. Sınıf, 3. Sınıf, 4. Sınıf.
      2. Öğrencilerin Başlama Yılı: (Örn. Aktif yıl 2026 ise; 1. Sınıf -> 2026, 2. Sınıf -> 2025, 3. Sınıf -> 2024, 4. Sınıf -> 2023).
      3. Kullanılacak Ders Planı: Dinamik olarak sistemdeki geçerli ders planını gösterecektir (örneğin 2024-2025 planı yoksa geriye dönük geçerli olan 2021-2022 planını çekecektir).
* Excel / PDF İçeri Aktarma:
   * Düğme ismi "Excel Yükle" yerine "Excel'den İçeri Aktar" olarak değiştirilecektir. Dışarı aktarma (Excel'e Aktar) işlevi elzem değilse kaldırılabilir.
   * Excel ve PDF yükleme işlemleri tek bir buton/pencere üzerinden yapılmalı; yüklenen dosya uzantısına göre sistem ilgili aktarım kodunu çalıştırmalıdır.
* Ders Planı Listesi İçi Düzenlemeler:
   * Sabit Sütun Başlıkları (Sticky Header): Ders planı listesinde aşağı scroll yapıldığında kod, ders adı, kredi, AKTS gibi sütun başlıkları kaybolmayacak, ekranda dondurulmuş (freeze/sticky) kalacaktır.
   * Dönem Kısıtlaması: 1. sınıf ders planına yeni ders eklerken dönem seçeneğinde sadece 1 ve 2. dönemler gözükecek; 3. veya 5. dönemin seçilmesine izin verilmeyecektir.
   * Otomatik Büyük Harf: Ders kodları girilirken sistem yazılan harfleri otomatik büyük harfe (ör. `bsm` -> `BSM`) çevirecektir.
   * Benzersizlik (Uniklik) Kuralı: Aynı ders planı içinde aynı dönemde aynı ders kodu (ör. BSM 229) ikinci kez girilemez. Ancak farklı ders planlarında aynı kodun tekrar etmesine izin verilmelidir.
   * Ders İçerikleri (Bologna 16 Konu): Ders planı ekranında ders içerikleri (16 konu) düzenlenebilir olmayacaktır. Ders içerikleri üniversitenin Bologna/UBYS sisteminden çekilen hocaların sorumluluğundaki alanlardır. Bu ekranda içerik düzenleme alanları kaldırılacak, içerik sadece gösterim amaçlı (read-only) kalacaktır.
   * Seçmeli Dersler Havuzu: Seçmeli dersler tek bir karmaşık listede tutulmayacak; Teknik Seçmeli ve Sosyal Seçmeli olarak ikiye ayrılacaktır. "Grup" sütun ismi sadece seçmeli dersler havuzunda görünecek, zorunlu 1-4. sınıf derslerinden kaldırılacaktır.

4. Ders Eşleştirme ve İntibak Tablosu (En Kritik Kısım)

* Word Tablosu Formatında Birebir Tasarım (Yan Yana Satırlar):
   * Solda gelen dersler, aşağıda bağımsız eşleştirme listeleri gibi karmaşık yapılar tamamen kaldırılacaktır.
   * Arayüz, fakültenin resmi Word intibak formu ile birebir aynı yapıda olacaktır: Solda öğrencinin geldiği üniversitede aldığı dersin satırı, tam karşısında ise Yalova Üniversitesi'ndeki eşleşen dersin satırı yer alacaktır.
* Arama ve Otomatik Tamamlama (Autocomplete):
   * Yeni ders eklenirken karşılıklı satırlar açılacaktır.
   * Yalova dersi seçilirken tüm ders listesi ekrana dökülmeyecektir. Kullanıcı ders kodunu (ör. BSM3...) veya adını yazmaya başladığı anda altında otomatik tamamlama (autocomplete) listesi açılacak ve ders oradan seçilecektir.
* Yönetmelik Kontrolü (AKTS ve Kredi Uyumu):
   * Eşleştirme yapılırken sistem yönetmelik kurallarını otomatik kontrol etmek zorundadır.
   * Eğer karşı üniversitedeki dersin AKTS/Kredisi Yalova'daki dersin AKTS/Kredisini karşılamıyorsa (%60-%70 kuralı vb.), sistem anında uyarı verecek ve o satırı kırmızı ile çizecektir. Uyumsuz dersin eşleşmesine izin verilmeyecektir.
* "Sayıldı mı?" (Onay Kutusu):
   * Manuel girişlerde her ders için ayrı ayrı "Sayıldı mı?" butonlarına gerek yoktur.
   * Yan tarafta sadece küçük bir Tik / Checkbox (onay kutusu) yer alacaktır. Manuel girişte bu tik varsayılan olarak seçili gelecek, özellikle PDF'ten okuma yapıldığında kullanıcının kontrol edip onaylamasına yarayacaktır.
* Özet Bilgiler (Kredi Toplamları ve İntibak Sınıfı):
   * Sayfanın en altında kalan toplam krediler ve öğrencinin atandığı intibak sınıfı bilgisi, sayfanın en üstüne (sabit başlık paneline) taşınacaktır. Kullanıcı ders ekledikçe veya çıkardıkça toplam kredi ve atandığı sınıf en üstte anlık güncellenecektir.

5. Not Dönüşüm Tabloları (Puan Tabloları)

* Eksik Harf Notlarının Eklenmesi:
   * Yönetmelikte yer alan tüm durumlar sisteme eklenmelidir: BL (Başarılı), YT (Yeterli), M (Muaf), YZ (Yetersiz), BZ (Başarısız), DZ (Devamsız). Not kaydı olmayan veya muaf sayılan dersler için bu harfler tanımlı olmalıdır.
* Not Aralıklarının Doğrulanması:
   * Puan aralıkları girilirken 0 ile 100 arasındaki tüm değerler eksiksiz kapsanmalıdır.
   * Not aralıkları birbiriyle çakışmamalıdır.
   * Not aralığı kısmına harf girilmesi engellenmeli, sadece tam sayılara izin verilmelidir.
* Değişiklik Uyarısı:
   * Düzenleme yapılırken kaydetmeden başka bir tabloya geçilirse kullanıcılara "Değişiklikler kaybolacak, emin misiniz?" uyarısı çıkarılmalıdır.

6. Testler, Docker Veri Tabanı ve Jüri/Sunum Hazırlığı

* Önce Manuel Giriş Kusursuz Olacak: Manuel eşleştirme ve arayüz %100 hatasız çalışmadan PDF okuma adımına geçilmeyecektir. Çünkü PDF hatalı okusa dahi kullanıcı manuel arayüzden düzeltme yapacaktır.
* Docker Veri Tabanı Erişimi: Veri tabanı Docker konteyneri üzerinde çalıştığı için sunum esnasında jüri "Veri tabanını aç göster" dediğinde gösterebilmek amacıyla DBeaver/PgAdmin vb. bir arayüzle Docker DB'sine bağlanma ayarları yapılmalıdır.
* Sınır Değer (Boundary Value) Testleri: Sistemde negatif sayılar, aşırı uzun metinler, çakışan tarihler gibi olasılıkların tüm yazılım mühendisliği test prensiplerine uygun olarak test edilmesi ve belgelenmesi gerekmektedir.
* AI Kullanımı ve Koda Hakimiyet:
   * Yapay zeka (AI) kullanımı yasak değildir ancak teziniz raporunda nerede/ne amaçla kullandığınızı yazmanız gerekir.
   * Sunumda jürinin karşısında AI değil siz sorumlusunuz. Jüri koddaki bir kütüphaneyi, veri tabanı sorgusunu veya bir butonun arka plan rengini değiştirmenizi istediğinde buna anında müdahale edebilecek düzeyde koda ve mimariye hakim olmalısınız
