# Ders eşleştirme kuralları (23 Kasım 2026)

Bu dosya, intibak formunda bir eşleştirme satırının (karşı kurum ders(ler)i ↔ Yalova ders(ler)i) nasıl
değerlendirileceğini tek yerde toplar. **Geçerli olan sadece "Kesin kurallar" bölümüdür.** Mevzuattan, toplantı notlarından ya da eski
projelerden gelen başka bir şey onaylanmadan uygulanmaz; onlar en alttaki "Uygulanmayan öneriler" bölümünde soru olarak durur.

## Kesin kurallar

| # | Kural | Sonuç |
|---|---|---|
| 1 | **Dil:** Yalova dersi İngilizce, karşı ders Türkçe | Sistem "sayılmaz" önerir (içeriğe bakılmaz); komisyon yine de sayabilir (kural 8) |
| 2 | **Dil:** karşı ders İngilizce, Yalova dersi Türkçe | Red değil; sonraki kurallara geçilir (adlar farklı dilde olduğu için genelde 5. kurala gider) |
| ~~2b~~ | ~~**Hazırlık:** karşı ders İngilizceyse hazırlık ya da %30 İngilizce bölüm şartı~~ | **Kaldırıldı (28 Kasım değişiklik istekleri):** formda "İngilizce hazırlık" ve "Bölümün eğitim dili" sorulmuyor, hesapta bu şart aranmıyor. Eski kayıtlardaki değerler veritabanında duruyor, kolonlar sonra kaldırılacak |
| 3 | **Türk Dili ve tarih (Atatürk İlkeleri ve İnkılap Tarihi) dersleri** | Doğrudan kabul |
| 4 | **Ders adları aynı** | Doğrudan kabul |
| 5 | **Ders adları farklı** | İki dersin içeriği yan yana karşılaştırılır. Sistem örtüşme yüzdesini gösterir; **kabul kararını komisyon verir** (sabit bir eşik yok) |
| 5b | **Ad farklı ve Yalova dersinin içeriği yok** (çoğu seçmeli dersin içeriği yok) | İçerik karşılaştırması yapılamaz: sistem "sayılmaz" önerir (kutudaki puanlı tahmin kabul anlamına gelmez), dersin yanında kırmızı ünlem ve "İçeriği yok, isim benzerliği yok" uyarısı çıkar. Adı aynıysa içerik aranmaz, kural 4 geçerlidir. Komisyon konuları elle yazıp karşılaştırabilir ya da yine de sayabilir (kural 8) (karar: 23 Kasım) |
| 6 | **Kredi uyumu (geçici kural, S1):** satırdaki karşı derslerin toplam kredisi, Yalova derslerinin toplam kredisinin yarısından az | Satır kırmızı olur ve "Kredi uyumsuz" uyarısı çıkar. Bir tarafta kredisi girilmemiş ders varsa AKTS'ye bakılır; AKTS'si de eksikse kontrol yapılmaz. Kaydı engellemez ve "sayılır" önerisini değiştirmez, karar komisyonundur (S2). Hesap sunucuda (`MatchCalculator.creditCheck`). Oran S1 cevaplanınca değişebilir (Senato Esasları 5/g %65, 5/h AKTS %75) |
| 7 | **Yerleşim:** sayılan kredi 30'dan az 1. sınıf; 30-60 (ikisi dahil) 2. sınıf 3. dönem; 60'tan fazla 3. sınıf 5. dönem; DGS her zaman 5. dönem | Sistem **önerir**, komisyon sınıfı ve dönemi değiştirebilir (karar: 23 Kasım). **Açık soru S15:** Senato Esasları 6/b zorunlu derslerin AKTS'sine ve plana göre hesaplıyor (`roadmap.md`). 4. sınıf yok (6/a) |
| 8 | **Esneklik:** sistem öneri ve kolaylık içindir, işi hızlandırır | Derslerle ilgili her sonuç (sayıldı mı, not, yerleşim) komisyon tarafından değiştirilebilir; kesin kurallar sadece öneriyi belirler, değiştirmeyi engellemez (karar: 23 Kasım) |

Ek olarak: bir dersin Türkçe mi İngilizce mi olduğu adından anlaşılır. Not, seçilen PT tablosuyla Yalova harfine çevrilir; FD, FF, DZ
notuyla sistem "sayılmaz" önerir (komisyon sayabilir); not girilmemişse ya da tabloda yoksa satır hesaplanamaz ve
sayılamaz (eksik bilgi). "Eşleşme" kutusu satırı silmeden sayımdan çıkarır. Kesin kuralla veya elle seçilen satırda,
komisyon tike dokunmadıkça kutu sistemin önerisini izler. Puanlı tahmin satırı ise hoca tik atana kadar sayılmaz.
Word'e sadece "Eşleşme" tiki işaretli satırlar girer.

## Not çevirme (25 Kasım kararı)

Kararlar:

1. **Ayarlar'da sadece EK-1'in üç tablosu durur** (PT1 100'lük, PT2 A/A-/B+, PT3 A1-F3), şu anki gibi. Üniversiteye
   özel tablo ayarlara konmaz, saklanıp başka kayıtta önerilmez.
2. **Öğrencinin kendi üniversitesinin not tablosu kayda aittir** (harf → puan aralığı, ör. BB = 73-80). Öğrencinin
   transkriptinden okunur: şimdilik komisyon elle girer, ileride yerel model (Ollama/Qwen) transkriptten okuyup
   doldurur. Komisyon her zaman görür ve düzeltir. Her kayıt kendi tablosunu taşır, kayıtlar arasında paylaşılmaz.
3. **İki adımlı çeviri:** öğrencinin harfi → kendi tablosundaki aralık → **aralığın üst sınırı** (öğrenci lehine) →
   Ayarlar'daki EK-1 tablosu (puan olduğu için PT1) → Yalova harfi. Örnek: BB 73-80 → 80 → PT1 → Yalova harfi.
4. Böylece karşı kurum AA-FF kullansa da not çevrilir; harfler aynı ama puan dilimleri farklıysa Yalova harfi düşebilir
   ya da yükselebilir.
5. **PT4:** hiçbir tabloya uymayan not sistemleri için komisyon Ayarlar > Not tabloları'nda elle yeni tablo
   tanımlayabilir (PDF'ten okunmaz). Sistemde yeni tablo ekleme zaten var.
6. Kayıtta öğrencinin not tablosu girilmediyse bugünkü gibi not doğrudan seçilen PT tablosunda aranır.
7. **DZ ve BL not tablosunda aranmaz:** puan karşılıkları yoktur. DZ (devamsız) her tabloda Yalova'nın DZ'si olur ve
   sistem "sayılmaz" önerir. BL (notsuz başarılı) çevrilemez; gerçek harf notu önceki kaydın transkriptinden yazılır.
   Öğrencinin not tablosunda olmamaları uyarı sayılmaz.

## Uygulama ayrıntıları

- **Dersin dili:** adından anlaşılır; sistem formdaki "Dil" alanı için ada bakarak TR/EN önerir. Yeni yazılan
  derste ad girilince dil otomatik seçilir; dil belirlenemiyorsa mevcut seçim korunur. Elle değiştirilen ya da
  kayıtta saklı dil otomatik değişmez; ad farklı dilde görünüyorsa satır altında uyarı yazısı çıkar. Bu uyarı
  kaydı engellemez; komisyon dili her zaman değiştirebilir.
- **"Ad aynı" nasıl anlaşılır:** büyük/küçük harf, baştaki ve sondaki boşluklar, birden fazla boşluk ve noktalama
  farkı yok sayılır (Türkçe harf kuralıyla: "İ" ile "i" aynı); sondaki I, II, III, IV ile 1, 2, 3, 4 aynı sayılır.
  Örnek: "Veri Yapıları" = "veri  yapıları", "Fizik I" = "Fizik 1". Kelime farkı aynı sayılmaz.
- **Birden çok dersli satır:** her Yalova dersinin karşı tarafta aynı adlı bir dersi varsa 4. kural tutar; yoksa
  satır içerik karşılaştırmasına gider.
- **Türk Dili ve tarih dersi nasıl tanınır:** Yalova dersinin adında "Türk Dili", "Atatürk" ya da "İnkılap" geçer.
  Satırdaki bütün Yalova dersleri böyleyse 3. kural tutar.
- **İçerik karşılaştırması:** solda karşı dersin içeriği, sağda Yalova dersinin konuları (bir satır bir konu).
  Komisyon karşı dersin içeriğine bakıp her Yalova konusu için "karşılanıyor" kutusunu işaretler. Yüzde =
  karşılanan Yalova konusu / toplam Yalova konusu. İçerik girilmemişse sistem bunu yazar, ama kararı yine komisyon
  verir.
- **İçerikler nereden gelir:** Yalova'nın ders içerik belgesi (PDF ya da DOCX) bir kez yüklenir, her plan dersinin
  konuları kaydedilir. Öğrencinin ders içerik belgesi (PDF ya da DOCX) kayda yüklenir; sistem karşı dersin bölümünü
  belgede bulur. İkisi de elle düzeltilebilir ya da yapıştırılabilir. Konular kayda kopya olarak saklanır.

## Uygulama planı (dal: `feature/icerik-karsilastirma`)

- **A1 (yapıldı):** kurallar 1-5 öneri olarak (V9: hazırlık ve bölüm dili; V10: her dersin konuları, Yalova
  konularında "karşılanıyor" işareti). Formda içerik karşılaştırma bölümü; konular şimdilik elle yazılır ya da
  yapıştırılır.
- **A2 (yapıldı):** Yalova ders içerikleri plan başına (V11, `plan_course.content`, her satır bir konu). Ayarlar >
  Ders planları'nda elle düzenleme ve PDF/DOCX belge yükleme: belge ders kodlarına göre bölünür (kodla başlayan satır
  ya da "Dersin Kodu:" etiketi), önizlemede seçilenler tabloya alınır, "Kaydet" ile kalıcı olur. Excel tekrar
  yüklenince içerikler kod + ada göre korunur. Formda Yalova dersi seçilince konuları kendiliğinden gelir.
- **A3 (yapıldı):** öğrencinin ders içerik belgesi: formda PDF/DOCX yükleme; belge saklanmaz, bölümleri sadece sayfa
  açıkken durur. İçerik karşılaştırmasında "Belgede bul" (dersin adı bölüm başlığında aranır) ya da listeden bölüm
  seçme; seçilen bölüm karşı dersin içerik kutusuna kopyalanır, kayda sadece o gider. Taranmış (resim) PDF ve eski
  .doc okunmaz; içerik elle yapıştırılır. Yapay zekâ/internet kullanılmaz (KVKK). (A4 ile belge artık saklanıyor.)
- **A4 (yapıldı):** her kayıtta bir transkript ve bir ders içerik belgesi saklanır (V13, `intibak_document`, PDF/DOCX,
  en fazla 30 MB; aynı türden yenisi eskisinin yerine geçer). İçerikler transkriptin içindeyse "Ders içerikleri
  transkriptin içinde" işaretlenir, ayrı içerik belgesi istenmez ve "Belgede bul" transkriptte arar. Yeni kayıtta
  seçilen dosyalar "Kaydet" ile kayıt oluşunca yüklenir.
- **A5 (yapıldı): öğrencinin ders listesi ve iki sütunlu karşılaştırma ekranı.** Kayıtta öğrencinin transkriptindeki
  bütün dersler saklanır, eşleşmeyenler de (V14, `intibak_source_course`: kod, ad, yarıyıl, kredi, AKTS, dil, not).
  Formdaki "Karşılaştırma" bölümünde solda bu liste (elle düzenlenir), sağda seçilen planın Yalova dersleri
  (yarıyıla göre); dersin ▾ düğmesine / adına basınca içeriği açılır. Her dersin yanında hangi eşleştirme satırında
  olduğu ya da "Eşleşmedi" yazar.
  - **Kendiliğinden öneri (düğme yok):** plan seçili ve form düzenlenebilirken öğrencinin sağındaki Yalova kutusu
    en olası dersle dolar. Kilitli veya Word'e aktarılmış kayıtta çalışmaz. Yalnızca hiçbir satırda olmayan öğrenci
    ve Yalova dersleri kullanılır. Önce adı aynı dersler (kural 4), ardından Türk Dili / Atatürk İlkeleri (kural 3;
    öğrencide "Türkçe" de olabilir, tür ve numara tutmalı) bugünkü kesin kurallarla eşleşir. Kalan çiftlerde en
    yüksek puandan başlanır; her öğrenci ve Yalova dersi bir kez alınır. Eşik üstünde aday yoksa kutu boş kalır.
    Ders eklendiğinde veya adı değiştiğinde yeni boştaki dersler de değerlendirilir. Elle seçilen, boşaltılan veya
    bloktan ayrılan ders form açıkken işaretlenir; kendiliğinden yeniden doldurulmaz. Mevcut satırlar korunur.
  - **Açılır liste:** kutuya tıklanınca en üstte "Önerilen" grubunda en çok üç aday, puan sırasıyla 1., 2., 3. olarak
    görünür. Altında tam plan listesi kalır; kaydırarak seçim ve mevcut kod/ad araması kullanılabilir. Tahmin
    satırında başka ders seçmek tahminin yerine geçer; diğer satırlarda bire-çok ve çoğa-bir seçim akışları sürer.
  - **Sıralama:** `normalizeName` ile sadeleştirilen adlarda kelime örtüşmesi (ortak / birleşim) en çok 70 puan;
    ad birebir aynıysa +10; aynı kod +55, aynı harf öneki ve yakın numara en çok +5; kredi ve AKTS yakınlığı ayrı
    ayrı en çok +5 puandır. Küçük TR↔EN sözlüğü programlama/programming, veri yapıları/data structures,
    nesneye yönelik/object oriented, veri tabanı/database, fizik/physics ve benzeri ders ifadelerini birleştirir.
    Roma rakamları sayıya çevrilir; iki farklı ders numarası −40, yalnızca birinde numara olması −10 puandır.
    **Kutu 45 puan ve üstüyle dolar:** kredi/AKTS ve yakın kodun toplamı tek başına en fazla 15 olduğundan ilgisiz
    dersler kutuya giremez. Açılır listedeki 2. ve 3. adaylar için baraj 20 puandır (kutuya yazılmazlar, sadece
    seçenektir; örneğin "Fizik 2" için "Fizik 1"). Eşit puanda plandaki sıra korunur. Puan, içerik kabul yüzdesi ya da
    yeni bir kabul kuralı değildir.
  - **Kural 1 öneride de geçerli:** öğrencinin dersi Türkçeyse İngilizce Yalova dersleri hiç önerilmez (sayılmayacağı
    için); komisyon isterse tam plandan elle seçebilir (kural 8). İngilizce dersin Türkçe Yalova dersine önerilmesi
    serbesttir (kural 2); TR↔EN sözlüğü bu yön için kullanılır, eşleşmenin kabulü yine içerik karşılaştırmasıyla
    komisyonundur (kural 5).
  - **"Eşleşme" tiki:** kural 3/4 satırları komisyon tike dokunana kadar sistemin sayılma önerisini izler.
    Puanla doldurulan satırlar tiksizdir; olumlu sistem önerisi bile hocanın yerine tik atmaz. Hoca tik atınca
    tahmin işareti kalkar ve karar korunur; kutudan kendisi ders seçerse satır mevcut sayılma önerisini izler.
    Tahmin ve elle boşaltma işaretleri yalnızca formdadır, backend veri biçimi değişmez. Kayıttan açılan satırın
    tiki saklanmış komisyon kararıdır; yeniden tahmin sayılmaz.
  - **Elle eşleştirme:** komisyon iki taraftan dersleri işaretleyip "Seçilenleri eşleştir" der (birden çok = çoğa-bir
    ya da bire-çok); satırda içerik karşılaştırması yapılır (kural 5). Karşı dersin içeriği belgede adıyla aranır.
  - **Kural 5b sağ listede de görünür:** içeriği olmayan ve öğrencinin listesinde aynı adlı dersi olmayan Yalova
    dersinin yanında kırmızı ünlem ve "içeriği yok, isim benzerliği yok" yazar.
  - Eşleştirme satırındaki karşı ders listedeki derse bağlıdır: not, kredi gibi bilgiler listede düzeltilir, satıra
    kendiliğinden yansır. Ders listeden silinirse satırlardan da çıkar. V14'ten önce açılmış kayıtların karşı dersleri
    açılınca listeye eklenir.
  - **Kalıcı kimlik (V19):** listedeki her dersin değişmeyen bir kimliği vardır. Satırdaki karşı ders bu kimlikle bağlıdır
    (eskiden listedeki sıra numarasıyla bağlıydı; sıra değişince başka derse kayabilirdi). Kayıt değiştirilince liste
    silinip yeniden yazılmaz, dersler yerinde güncellenir. İleride transkript okuma da bu kimliklerle çalışacak.

## Bir öğrencinin birden çok kaydı (23 Kasım kararı)

- Öğrenci birden çok yatay geçiş yaptıysa (ör. 1. üniversite → 2. üniversite → Yalova) **her önceki üniversite ayrı
  kayıttır**. Kayıt sayısında sınır yok.
- **Her kaydın bir Word çıktısı olur.** O Word sadece Yalova ile o kaydın üniversitesini karşılaştırır ve sadece
  sayılan dersleri listeler.
- Formda aynı TC'li diğer kayıtlar gösterilir (kaydı ve transkripti açma bağlantısıyla).
- **BL notu:** önceki üniversitenin notsuz geçirdiği ders. Gerçek harf notu öğrencinin önceki kaydının
  transkriptinden yazılır; formda "BL" yazılınca bu hatırlatılır.
- **İleride (karar verildi, nasıl yapılacağı belli değil):** böyle durumlarda **iki kaydın sayılan kredileri
  toplanarak** yerleşim (sınıf/dönem) bulunacak. Bunun için ayrı bir sayfa mı yoksa formda bir toplam mı
  gerektiği henüz belli değil. Şimdilik her kayıt yerleşimi kendi kredisiyle önerir; komisyon yerleşimi formda
  elle değiştirebilir.

## Kaydedilen sonuç değişmez (25 Kasım)

- "Kaydet" anında ekranda görülen hesap kayda yazılır (V17): her satırın Yalova notu ve kredisi, karşı derslerin
  çevrilmiş notu, sayılan toplam kredi ve sistemin sınıf/dönem önerisi.
- Kayıt sonra açılınca ve Word'e aktarılınca bu saklanan değerler kullanılır. Ayarlar'da not tablosu düzeltilse ya da
  bir kural değişse bile eski kaydın notları ve sınıfı kendiliğinden değişmez.
- Şu anki tablolarla hesap farklı çıkıyorsa formda bilgi yazısı görünür. Komisyon bir şeyi değiştirince ekranda şu
  anki hesap görünür; "Kaydet"e basılınca yeni değerler yazılır.
- Uyarılar ve öneriler ("sayılmaz önerilir", içerik yüzdesi) her açılışta o anki kurallarla gösterilir; bunlar karar
  değil, yardımdır.
- V17'den önce kaydedilmiş kayıtlarda saklanmış sonuç yoktur: ilk "Kaydet"e kadar o anki hesap gösterilir.

## Teyit edilecekler

- **DGS = 5. dönem:** Kesin değil; yönetmelikten teyit edilecek. Sistem şu an DGS'yi 5. döneme yerleştiriyor.
- **PT2 ve PT3 ne zaman kullanılır?** İki adımlı çeviride puan PT1'den geçer. Muhtemelen PT2/PT3, öğrencinin
  belgesinde puan tablosu yoksa ve notu doğrudan A/A-/B+ ya da A1-F3 biçimindeyse kullanılır. Teyit
  edilecek. Sistem şimdilik bu şekilde çalışır (kural 6).
- **DC/DD şartlı mı?** Şartlı sayılabileceği konuşuldu ama mevzuat özetinde şart geçmiyor; formdaki örnekte DD notlu
  dersler kabul edilmiş. Sistem şu an DC/DD'yi sayar.

## Uygulanmayan öneriler (onaylanırsa eklenir)

Bunlar toplantı notlarından (23 Kasım) ya da Senato Esasları'ndan geliyor; **şu an uygulanmıyor**.

1. ~~Hazırlık şartı~~: önce kesin kural 2b oldu, 28 Kasım değişiklik istekleriyle kaldırıldı.
2. ~~İçerik bulunamazsa ders sayılmaz~~: Yalova tarafı için kesin kural 5b oldu (öneri "sayılmaz",
   karar yine komisyonda). Karşı dersin içeriği bulunamazsa şu an sadece bilgi yazılır.
3. **Sabit eşik (Senato Esasları 5/h: %75):** karar: sabit eşik yok, komisyon karar verir.
4. **Kredi kuralı (Senato Esasları 5/g, 5/j):** geçici hali kural 6 oldu (yarısının altı kırmızı); kesin oran S1'in
   cevabını bekliyor.
5. **Girilen notlara göre PT tablosu önerisi:** 87 → PT1, A- → PT2, B1 → PT3.
6. ~~Sadece sayılan dersler Word formuna yazılır~~: karar verildi (şablonun başlığı "KARŞILIK SAYILACAK DERSLER");
   ayrıntı `docs/word-cikti/sablon-rehberi.md` bölüm 6.
