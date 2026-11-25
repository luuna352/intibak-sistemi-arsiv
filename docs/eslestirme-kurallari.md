# Ders eşleştirme kuralları (23 Kasım 2026)

Bu dosya, intibak formunda bir eşleştirme satırının (karşı kurum ders(ler)i ↔ Yalova ders(ler)i) nasıl
değerlendirileceğini tek yerde toplar. **Geçerli olan sadece "Kesin kurallar" bölümüdür**: kullanıcının bu projede
belirlediği kurallar. Hoca özetinden, mevzuattan ya da eski projelerden gelen başka bir şey, kullanıcı onaylamadan
uygulanmaz; onlar en alttaki "Uygulanmayan öneriler" bölümünde soru olarak durur.

## Kullanıcının verdiği kurallar (aynen)

> Bizim üniversitenin derslerinin isimleri aynıysa onları kabul et direkt. Eğer dil uyuşmazlığı varsa karşı tarafın
> dersi İngilizce ve bizimki Türkçeyse kabul olur. Bizimki İngilizce ders onunki Türkçe ders ise kabul olmayacak.
> Türkçe ve tarih dersleri direkt kabul olacak. Ders isimleri aynıysa onlar da kabul olacak. Ders isimleri farklıysa
> işte o zaman ders içeriklerinde karşılaştırmaya gidilecek.

> Karşı ders İngilizceyse ve bizimki Türkçeyse isimler eşleşmeyeceğinden içerik karşılaştırması yapmak doğru olabilir.
> Ama karşı taraf Türkçe bizimki İngilizceyse direkt red. Derslerden hangisi Türkçe hangisi İngilizceyse isminden
> anlaşılıyor. Şu anlık kredi kuralı uygulanmayacak. Hocanın bahsettiği 30-60-90 kuralı geçerli.

## Kesin kurallar

| # | Kural | Sonuç |
|---|---|---|
| 1 | **Dil:** Yalova dersi İngilizce, karşı ders Türkçe | Sistem "sayılmaz" önerir (içeriğe bakılmaz); komisyon yine de sayabilir (kural 8) |
| 2 | **Dil:** karşı ders İngilizce, Yalova dersi Türkçe | Red değil; sonraki kurallara geçilir (adlar farklı dilde olduğu için genelde 5. kurala gider) |
| 2b | **Hazırlık:** karşı ders İngilizceyse öğrenci İngilizce hazırlığı geçmiş (ya da sınavla muaf) olmalı **veya** geldiği bölüm en az %30 İngilizce olmalı. İkisi de yoksa | Sistem o İngilizce ders için "sayılmaz" önerir. Hazırlık ve bölüm dili bilgisi girilmemişse de öyle önerir ve bilgi ister; komisyon yine de sayabilir (kullanıcı onayı: 23 Kasım) |
| 3 | **Türk Dili ve tarih (Atatürk İlkeleri ve İnkılap Tarihi) dersleri** | Doğrudan kabul |
| 4 | **Ders adları aynı** | Doğrudan kabul |
| 5 | **Ders adları farklı** | İki dersin içeriği yan yana karşılaştırılır. Sistem örtüşme yüzdesini gösterir; **kabul kararını komisyon verir** (sabit bir eşik yok) |
| 5b | **Ad farklı ve Yalova dersinin içeriği yok** (çoğu seçmeli dersin içeriği yok) | İçerik karşılaştırması yapılamaz: sistem eşleştirmez / "sayılmaz" önerir, dersin yanında kırmızı ünlem ve "İçeriği yok, isim benzerliği yok" uyarısı çıkar. Adı aynıysa içerik aranmaz, kural 4 geçerlidir. Komisyon konuları elle yazıp karşılaştırabilir ya da yine de sayabilir (kural 8) (kullanıcı onayı: 23 Kasım) |
| 6 | **Kredi kuralı** | Şimdilik uygulanmaz |
| 7 | **Yerleşim:** sayılan kredi 30'dan az 1. sınıf; 30-60 (ikisi dahil) 2. sınıf 3. dönem; 60'tan fazla 3. sınıf 5. dönem; DGS her zaman 5. dönem | Sistem **önerir**, komisyon sınıfı ve dönemi değiştirebilir (kullanıcı onayı: 23 Kasım) |
| 8 | **Esneklik:** sistem öneri ve kolaylık içindir, işi hızlandırır | Derslerle ilgili her sonuç (sayıldı mı, not, yerleşim) komisyon tarafından değiştirilebilir; kesin kurallar sadece öneriyi belirler, değiştirmeyi engellemez (kullanıcı onayı: 23 Kasım) |

Ek olarak: not, seçilen PT tablosuyla Yalova harfine çevrilir; FD, FF, DZ
notuyla sistem "sayılmaz" önerir (komisyon sayabilir); not girilmemişse ya da tabloda yoksa satır hesaplanamaz ve
sayılamaz (eksik bilgi). "Sayıldı mı?" kutusu satırı silmeden sayımdan çıkarır; komisyon dokunmadıkça kutu sistemin
önerisini izler.

> Kullanıcı (23 Kasım): "Komisyon değiştirebilir olsun. Sistem önersin. Sistemde her şey değiştirilebilir olacak, bu
> derslerle alakalı şeylerde esnek olacak yani. Öneri ve kolaylık için yapılıyor bu sistem, işleri hızlandırmak için."

## Not çevirme (25 Kasım kararı)

Hocanın ses kayıtlarından (Standard recording 6, 1-3. parça) ve kullanıcının onayıyla:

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

## Uygulama ayrıntıları

- **Dersin dili:** adından anlaşılır; formdaki "Dil" alanını (TR/EN) komisyon ada bakarak seçer.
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
  - **"Otomatik eşleştir" düğmesi:** henüz hiçbir satırda olmayan derslerden adı aynı olanları (kural 4) ve Türk Dili /
    Atatürk İlkeleri derslerini (kural 3; öğrencide "Türkçe" de olabilir, numarası da tutmalı: Türk Dili I ↔ Türk Dili
    I) birebir eşleştirir. Adı farklı dersler otomatik eşleşmez. Yazarken kendiliğinden değil düğmeyle çalışır: yarım
    yazılmış adla yanlış eşleşme olmasın, komisyonun sildiği satır geri gelmesin.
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

- **DGS = 5. dönem:** hoca "5. dönem miydi tam emin değilim, Aykut Bey'e / yönetmeliğe sorun" dedi. Sistem şu an DGS'yi
  5. döneme yerleştiriyor; Aykut Bey'e sorulacak.
- **PT2 ve PT3 ne zaman kullanılır?** İki adımlı çeviride puan PT1'den geçer. Muhtemelen PT2/PT3, öğrencinin
  belgesinde puan tablosu yoksa ve notu doğrudan A/A-/B+ ya da A1-F3 biçimindeyse kullanılır (kullanıcı: "muhtemelen
  böyle"). Hocaya / ses kayıtlarına sorulacak. Sistem şimdilik bu şekilde çalışır (kural 6).
- **DC/DD şartlı mı?** Kullanıcı "şartlı sayılır" dedi; ses kayıtlarında şart geçmiyor, formdaki örnekte DD notlu
  dersler kabul edilmiş. Sistem şu an DC/DD'yi sayar.

## Uygulanmayan öneriler (kullanıcı onaylarsa eklenir)

Bunlar hocanın ses kaydı özetinden (23 Kasım) ya da Senato Esasları'ndan geliyor; **şu an uygulanmıyor**.

1. ~~Hazırlık şartı~~: kullanıcı onayladı, kesin kural 2b oldu.
2. ~~İçerik bulunamazsa ders sayılmaz (hoca özeti)~~: Yalova tarafı için kesin kural 5b oldu (öneri "sayılmaz",
   karar yine komisyonda). Karşı dersin içeriği bulunamazsa şu an sadece bilgi yazılır.
3. **Sabit eşik (Senato Esasları 5/h: %75):** kullanıcı "eşik yok, komisyon karar versin" dedi.
4. **Kredi kuralı (Senato Esasları 5/g, 5/j):** sonra.
5. **Girilen notlara göre PT tablosu önerisi (hoca özeti):** 87 → PT1, A- → PT2, B1 → PT3.
6. ~~Sadece sayılan dersler Word formuna yazılır~~: karar verildi (şablonun başlığı "KARŞILIK SAYILACAK DERSLER");
   ayrıntı `docs/word-cikti/sablon-rehberi.md` bölüm 6.
