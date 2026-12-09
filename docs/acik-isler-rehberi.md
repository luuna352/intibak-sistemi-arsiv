# Açık işler rehberi (yol haritası)

**8 Aralık 2026'dan itibaren projenin yol haritası bu belgedir.** `docs/roadmap.md` geçmiş kayıt olarak durur; yeni iş
buraya madde olarak eklenir. Biten maddenin özet tablodaki satırının başına ✅ ve commit kısaltması yazılır
(ör. `✅ B-01 (abc1234)`); madde metni silinmez, değiştirilmez.

Son güncelleme: 8 Aralık 2026 (akşam). Dal: `feature/requirements-update`.

Bu belge projede **hâlâ açık olan her işi** tek yerde, konuyu hiç bilmeyen birine anlatır gibi yazar. Her madde aynı
başlıklarla gider: ne bu, senaryo, şu an ne oluyor, ne yapılması gerekiyor, kimin işi, kaynak. Karar bekleyen
maddelerde karar verilmez; seçenekler ve her seçeneğin sonucu yazılır. Bir maddede "öneri" satırı varsa o sadece
bir fikirdir, karar kullanıcınındır.

Belgede yazılanlar şu dosyalardan alındı: `docs/calisma-sureci.md`, `docs/roadmap.md`, `docs/durum-raporu.md`,
`docs/testing/test-plan.md`, `docs/testing/test-raporu.md`, `docs/change-requests-2026-11-28.md`,
`docs/eslestirme-kurallari.md`, `README.md`; ayrıca repo dışında yerel bilgisayardaki bitirme projesi istek listesi ve
mevzuat özeti. Kodda bir şeyin olup olmadığına emin olunmak istendiğinde kod da arandı. Bilinmeyen bir şey olduğunda
"belgelerde yazmıyor" denir.

Örnek kayıtlar (kayıt 13 "Deniz Örnek", kayıt 15 "Ece Yılmaz") test sitesindeki uydurma kayıtlardır; gerçek öğrenci
değildir. Senaryolardaki sayılar, "örnek" yazmadıkça belgelerden alınmıştır; "örnek" yazanlar anlatım için uydurulmuştur.

---

## 0. Önce bunları "kalan" sayma: 8 Aralık'ta bitenler

Aşağıdakiler yapıldı. Eski belgelerde (özellikle `durum-raporu.md`, `test-plan.md`, `roadmap.md` adım 1.3 / 1.4
satırları) hâlâ "açık" görünebilir; bu belgede kalan sayılmaz.

| Biten iş | Ne oldu |
|---|---|
| S20 (öneriler formu "değişti" yapmıyor) | Kendiliğinden yazılan öneri kaydet uyarısını tetiklemiyor (`1ca6583`). |
| S21 ("elle boşaltıldı" işareti) | V28 ile veritabanına kaydediliyor, kayıt açılınca geri okunuyor (`1ca6583`). |
| Açık PR'ın (PR #1) seçilen kısımları | V27 (Yalova dersinin yarıyılı ve T / U+L saatleri kayıt anında saklanır), Word çıktısını silme, A5 (girişsiz istek 401), A12 (Excel'e aktarma adresi silindi), A7'nin çoğu (görünen ad boşlukları ve 200 sınırı), I–X Roma rakamları, DEVAMSIZ = DZ, çift tıklama korumaları (`659b2aa`). |
| SEC-02 (giriş denemesi sınırı) | Bir bilgisayar + bir rol için 5 dakikada 5 yanlış şifre = 5 dakika bekleme (`4c48fd8`). |
| SC-15 (not tablosunda çakışan aralıklar) | Sarı uyarı verir, kayıt engellenmez (`4c48fd8`). |
| S9 (planda tekrar eden ders kodu) | Tablonun üstünde uyarı verir, kayıt ve Excel yüklemesi engellenmez (`4c48fd8`). Böylece ders planları ekranı (roadmap adım 1.4) tamamlandı; roadmap'te hâlâ "S9'u bekliyor" yazan satır eskidir. |
| CI'daki iki test sorunu | Word adı testi Türkçe dille okunuyor (`4cdf393`); 200 dersli form testi 30 sn süre alıyor (`0e404f7`). |
| NM-06 ("Fizik V" = "Fizik 5") | Kodda Roma rakamı I–X tanınıyor (`MatchCalculator.ROMAN`). Test planındaki NM-06 / B7 satırı ❗ diye eski kalmış. |
| Test planı B4, B6 | Giderildi (SC-15, SEC-02). |
| Test planı B5 (Türkçe olmayan JSON hata mesajı) | `733ec30` ile giderildi (NUM-09 / DT-05 ✅); rehberde ayrı madde yok. |
| KU-05, LEN-10 (görünen ad kırpma ve 200 sınırı) | Sunucu adı kırpıp sonra sayıyor; 200 kabul, 201 ret; `UserServiceTest` ile sınanıyor. Test planındaki ⚠️ / ⬜ satırları eski. |
| PR'dan gelen testler | `RecordStateMachineTest` (ST-01…ST-14), `LoginPage.test.tsx` (FE-C-01 / 02), `TcNoTest` (TC-01…TC-14), `SecurityEndpointTest` (API-02, 03, 05, 06, 14, 16, 17, 18 ve SEC-01). Bunlar yazıldı, test planındaki ⬜ satırları eski (C-11). Ayrıca plan numarası olmayan yeni ekran testleri geldi: içerik içe aktarma penceresi, yatay geçiş türleri, içerik karşılaştırma, not tablosu önizleme, kayıt belgeleri. |

---

## 1. Özet tablo

Öncelik sütunu: **Şart** = teslimden (28–30 Aralık) önce bitmeli ya da karara bağlanmalı; **İyi olur** = zaman kalırsa;
**Tez dönemi** = Ocak–Nisan 2027; **En son** = ayrı, sona bırakıldı. Bu öncelikler önerilen sıradır (bölüm 9), karar
kullanıcınındır.

| No | Kısa ad | Tür | Öncelik |
|---|---|---|---|
| A-01 | S15 (sınıf hesabı: 30/60 kredi mi, Senato 6/b zorunlu AKTS mi) | Karar | Şart |
| A-02 | S1 (kredi uyum oranı) | Karar | Şart |
| A-03 | S8 (BL, YT, M, YZ, BZ notları) | Karar | Şart |
| A-04 | CB-06 / CB-07 (birleştirilen derslerde FF / DZ) | Karar | İyi olur |
| A-05 | PT1-05 (küsuratlı puan, 89.01) | Karar | İyi olur |
| A-06 | PT1-14 / PT1-15 / PT2-05 / GT-10 (not girdisi uç durumları ve hazır tablolar) | Karar | İyi olur |
| A-07 | Tekrarlanan ders (Calculus I iki kez alınmış) | Karar | İyi olur |
| A-08 | Öğrencinin not tablosu boşken harf notları (kayıt 12'de kredi 0) | Karar | İyi olur |
| A-09 | NM-08 / NM-09 / NM-10 (ad karşılaştırma örnekleri) | Karar | İyi olur |
| A-10 | S19 (eş anlamlı sözlükte eksik çiftler, ekli Türkçe kelimeler) | Karar | İyi olur |
| A-11 | S16 (Yabancı Dil dersleri kredisine bakılmadan eşdeğer mi) | Karar | İyi olur |
| A-12 | S17 (DC / DD "şartlı" mı) | Karar | İyi olur |
| A-13 | S18 (Af ile gelenin ders planı) | Karar | İyi olur |
| ✅ A-14 (80ba6cd, 92145bf) | Word'de yarıyıl boş: kaydın planı eşleşmelerin planından farklı (kayıt 11) | Karar | Şart |
| A-15 | roadmap A17 (Word'de sayfa taşınca sütun başlığı tekrarı) | Karar | İyi olur |
| A-16 | ST-12 (iptal edilmiş kayıtta "içerikler transkriptte" kutusu) | Karar | İyi olur |
| A-17 | SEC-03 (şifresi sıfırlanan hesaba ilk giren şifreyi belirler) | Karar | İyi olur |
| A-18 | IT-08 (aynı TC'li iki kayıt, iptal edilen görünsün mü) | Karar | İyi olur |
| A-19 | roadmap A7'nin kalanı (KU-08: ad yerine sayı gönderilirse) | Karar | İyi olur |
| A-20 | roadmap A10 (100'lük tabloda aralık ve DEVAMSIZ aynı kutu) | Karar | İyi olur |
| A-21 | roadmap A15 (eski hazırlık ve bölüm dili kolonlarını silmek) | Karar | İyi olur |
| A-22 | Kural belgesindeki "teyit edilecekler": DGS = 5. dönem, PT2 / PT3 ne zaman | Karar | İyi olur |
| A-23 | Mevzuat özetinin 22. bölümündeki diğer açık sorular | Karar | İyi olur |
| A-24 | S5 (test planındaki kitap atıflarının sayfa numaraları) | Doğrulama | İyi olur |
| A-25 | Lisans (MIT önerildi) | Karar | İyi olur |
| ✅ A-26 (karar 9 Aralık: PR açık kalır) | GitHub'daki PR #1 ne olacak (kapatılsın mı, açık mı kalsın) | Karar | Şart |
| A-27 | PR #1'deki iki yeni eşleştirme uyarısı (çoğa-birde FF / DZ ders; aynı Yalova dersi birden çok satırda) | Karar | İyi olur |
| A-28 | PR #1'deki belgeler (mimari karar belgeleri, yeni README, repoya `AGENTS.md`) | Karar | İyi olur |
| ✅ B-01 (ecafca4) | Word satırları yarıyıl sırasında değil | Düzeltme | Şart |
| ✅ B-02 (4e4bc77) | Not sütunu bir değişiklikten sonra ~1 sn eski sonucu gösteriyor | Düzeltme | İyi olur |
| ✅ B-03 (d5714f8) | "+ Ders ekle"de imleç yeni satıra geçmiyor | Düzeltme | İyi olur |
| ✅ B-04 (0de6a03) | Kayıt listesi 1440 px'te sığmıyor | Düzeltme | İyi olur |
| ✅ B-05 (d5714f8) | 8 karakterlik kod (TBMAT112) Kod sütununa sığmıyor | Düzeltme | İyi olur |
| B-06 | Ekli Türkçe kelime ve eksik eş anlamlı yüzünden öneri gelmiyor ("İstatistiğe", "Electronic") | Düzeltme (A-10'a bağlı) | İyi olur |
| B-07 | Seçmeli havuzdaki dersin (Mobil Uygulama Geliştirme) Word'de Yalova yarıyılı boş | Düzeltme | Şart |
| B-08 | Bilinen sınır: planın Excel'i yeniden yüklenince ekranda değiştirilen seçmeli türü sıfırlanır | Düzeltme / karar | İyi olur |
| B-09 | 33 MB'tan büyük belgede ekranda yanlış mesaj ("Sunucuya ulaşılamıyor") | Düzeltme | İyi olur |
| ✅ C-01 (803c63f) | UP-03…UP-19 (belge yükleme sınırları) | Eksik test | İyi olur |
| ✅ C-02 (659b2aa) | ~~ST-01…ST-14~~ yazıldı (`RecordStateMachineTest`); sadece ST-12 kararı kaldı (A-16) | Bitti | — |
| ✅ C-03 (803c63f) | LG-05, LG-06, CC-02 (giriş ve şifre testleri) | Eksik test | İyi olur |
| ✅ C-04 (803c63f) | FE-C-03, 10, 22 (ekran testleri; 01, 02, 23 yazıldı) | Eksik test | İyi olur |
| C-05 | E2E-01, 02, 04, 05, 06, 09 (uçtan uca testler) | Eksik test | İyi olur |
| ✅ C-06 (9 Aralık) | NF-01…NF-06 (hız ve ölçek testleri), R10, B12 | Eksik test | İyi olur |
| C-07 | PT1-14 / PT1-15 (A-06 kararından sonra; TC-14 ve LEN-10 yazıldı) | Eksik test | İyi olur |
| C-08 | W-07 / W-08 (Word'e gözle bakma) ve Word "golden file" testi | Test / deneme | Şart |
| ✅ C-09 (elle, 9 Aralık) | Elle denenmeyenler: "Yükle" düğmesi, "Düzenlemeyi Aç", A14, A16 | Test / deneme | İyi olur |
| C-10 | Hiç yapılmamış test türleri (erişilebilirlik, klavye, property-based, kalıcı JaCoCo, kullanılabilirlik, kabul testleri) | Eksik test | Tez dönemi |
| ✅ C-11 (45813f2) | Test planındaki ve diğer belgelerdeki eskimiş satırların güncellenmesi (PR testleri dahil) | Belge | Şart |
| ✅ C-12 (9 Aralık; bulgu B-09) | Kalan iki küçük test açığı: gerçek sunucuda 31 MB sınırı (UP-10), belge indirmede Türkçe dosya adı (UP-13) | Test / deneme | İyi olur |
| D-01 | İçerik arşivi (üniversite / bölüm / yıl bazında 4–5 yıl) | İstek listesi | Şart (onayla) |
| D-02 | Satır başına otomatik neden ve elle not alanı | İstek listesi | İyi olur |
| D-03 | Birden çok transkript / iki kaydın kredilerini toplayıp sınıf bulma | İstek listesi | İyi olur |
| D-04 | Sabit eşleşme listesi (Matematik 1 → Kalkülüs 1 gibi) | İstek listesi | İyi olur |
| D-05 | Ders türüne göre içerik eşiği (~%50 / ~%80) | İstek listesi (karar kaydı var) | Karar |
| D-06 | PDF ders planı okuyucusu (roadmap A11) | İstek listesi | Tez dönemi |
| D-07 | İçerik kaynağı göstergesi (PDF / web / bulunamadı), web'den çekme, eminlik yüzdesi | İstek listesi | Tez dönemi |
| D-08 | Başvurabilirlik (taban puan) kontrolü | İstek listesi | Tez dönemi / kapsam dışı olabilir |
| D-09 | Süreç görüşmesi, gerçek örnek belgeler, öğrenci sisteme dahil mi, eksik mevzuat belgeleri | İstek listesi | İyi olur |
| D-10 | Mevzuat özetinde önerilip projede karşılığı olmayanlar | Mevzuat | Tez dönemi |
| D-11 | Ders adı üzerinde hızlı içerik penceresi (kısmen var) | İstek listesi | İyi olur |
| D-12 | Girilen nota göre PT tablosu önerisi | Kural belgesi | Tez dönemi |
| D-13 | İsteklerden farklı verilmiş kararlar (bilgi) | Bilgi | Karar |
| E-01…E-07 | Asıl siteye geçiş kontrol listesi | Asıl siteye geçiş | Şart |
| F-01…F-06 | Teslim ve sunum hazırlığı | Hazırlık | Şart |
| G-01 | T1 (emsal hafızası) | Tez dönemi | Tez dönemi |
| G-02 | T2 (yerel modelle transkript okuma) | Tez dönemi | Tez dönemi |
| G-03 | T3 (anlam benzerliğiyle eşleştirme) | Tez dönemi | Tez dönemi |
| G-04 | T4 (güven skoru ve seçici inceleme) | Tez dönemi | Tez dönemi |
| G-05 | Tez dönemi için danışmana sorulacaklar | Karar | Tez dönemi |
| G-06 | Canlıya alma sertleştirmesi (üretim ayarları, kurum kimlik doğrulaması) | Tez dönemi sonrası | Tez dönemi |
| G-07 | PR #1'deki tez dönemi işlerini ayrı dala almak (emsal önerisi, istatistik özeti, yerel model bağlantısı) | Tez dönemi | En son |
| H-01 | Çok fakülte desteği | — | En son |

Madde sayısı: 28 karar / doğrulama maddesi (A), 9 düzeltme (B), 12 test ve deneme (C), 13 istek listesi ve mevzuat (D),
7 geçiş adımı (E), 6 hazırlık (F), 7 tez dönemi (G), 1 en son (H). Biten maddeler ✅ ile işaretli (tabloda ve madde başlığında).

---

## 2. Terimler (kısa sözlük)

- **Kayıt:** Bir öğrencinin intibak dosyası. Test sitesinde kayıt 13 "Deniz Örnek" (27 ders) ve kayıt 15 "Ece Yılmaz" (14 ders).
- **PT1 / PT2 / PT3:** Not dönüşüm tabloları. PT1 100'lük puanı, PT2 A / A- / B+ biçimini, PT3 A1–F3 biçimini Yalova harfine (AA, BA … FF) çevirir.
- **Çoğa-bir:** Öğrencinin iki dersi Yalova'nın tek dersine sayılır (ör. FIZ101 + FIZ103 → FZK151).
- **Tik ("Eşleşme" tiki):** Satırın sayılacağını komisyonun onayladığı küçük işaret. Sistem kendiliğinden tik koymaz.
- **Kural 1…8:** `docs/eslestirme-kurallari.md` içindeki eşleştirme kuralları. Özellikle kural 1 (Yalova dersi İngilizce, gelen ders Türkçe ise "sayılmaz" önerisi), kural 3 (Türk Dili / Atatürk İlkeleri doğrudan kabul), kural 4 (ad aynıysa doğrudan kabul), kural 5 (ad farklıysa içerik karşılaştırması), kural 6 (kredi uyumu), kural 7 (sınıf önerisi).
- **Test sitesi:** ekran 5176, sunucu 8081, veritabanı `intibak_sistemi_test`. **Asıl site:** 5173 / 8080 / `intibak_sistemi`.

---

# A) Karar bekleyen sorular

Bu gruptaki hiçbir madde için kod yazılmaz; karar gelince "Kod işi" doğar.

### A-01  S15 (sınıf hesabı: sayılan krediye mi, Senato 6/b'deki zorunlu derslerin AKTS'sine mi bakılsın)
- **Ne bu?** Öğrencinin hangi sınıfa (1., 2. ya da 3.) yerleşeceğini sistem sayılan derslerden hesaplayıp önerir. Hesabın mevzuattaki karşılığı belirsiz.
- **Senaryo (örnek sayılar):** Sekreter bir öğrencinin derslerini eşleştirdi; tikli derslerin Yalova kredisi toplamı 31. Sistem bugün "30'dan fazla, 60'tan az: 2. sınıf 3. dönem" der. Senato Esasları 6/b ise sadece eşdeğer sayılan **zorunlu** derslerin **AKTS** toplamına bakar ve bunu planın zorunlu AKTS toplamının "yarısı + 1" değeriyle karşılaştırır (2025-2026 planında 1. ve 2. yarıyılın AKTS toplamı 28 + 32 = 60 olduğundan sınır yaklaşık 31 AKTS; seçmeli sayılmayacağı için gerçek sınır daha düşük olabilir). Tikli derslerin içinde iki seçmeli varsa onlar Senato hesabına hiç girmez ve aynı öğrenci için sonuç 1. sınıf çıkabilir.
- **Şu an ne oluyor?** Kural 7: toplam Yalova kredisi 30'dan az ise 1. sınıf, 30–60 arası 2. sınıf, 60'tan fazla 3. sınıf; DGS türü sabit 3. sınıf 5. dönem. Komisyon sınıfı her zaman elle değiştirebilir; öneriden farklı seçilirse kırmızı uyarı çıkar. 4. sınıf seçeneği yok (Madde 6/a: 7. yarıyıldan itibaren intibak yapılmaz).
- **Karar / seçenekler:**
  - (a) Şimdiki 30 / 60 kredi kuralı kalır. Sonuç: kod değişmez, ama mevzuat metniyle farklı sınıf çıkabilir.
  - (b) Senato 6/b'ye geçilir (zorunlu derslerin AKTS'si, sınırlar öğrencinin planından hesaplanır). Sonuç: sınıf hesabı sunucuda tek yerde olduğu için ekran değişmez; ama kural 7, test planındaki PL-01…08 ve PL-17…21, Kayıt Türleri'ndeki "krediye göre" kuralı ve belgeler güncellenir. "Yarısından bir fazla" ifadesinin ≥ mi > mı olduğu da ayrıca belirlenmeli (mevzuat özeti soru 9).
  - (c) İkisi birden gösterilir (öneri bir, bilgi satırı öbürü). Sonuç: komisyon farkı görür; ekranda ek yer gerekir.
  - Öneri (tek satır): mevzuat metnine uymak için (b); ancak karar kullanıcıya ve danışmanla görüşmeye ait.
- **Kimin işi:** Kullanıcının kararı. Sonra Kod işi (onay bekliyor).
- **Kaynak:** roadmap S15; durum-raporu "Cevap bekleyen sorular"; calisma-sureci "Karar bekleyenler" ve bölüm 5 (S15); eslestirme-kurallari kural 7; test-plan PL-01…08, PL-17…21, Ç7; mevzuat özeti 11. bölüm ve soru 9. İstek listesindeki "geçiş türüne göre hangi sınıfa yerleşir" sorusu da buna bağlı.

### A-02  S1 (kredi uyum oranı)
- **Ne bu?** Gelen dersin kredisi Yalova dersininkine göre ne kadar az olursa satır kırmızı ve "kredi uyumsuz" olsun?
- **Senaryo:** Kayıt 13'te öğrencinin dersi BSM151 (4 kredi, 7 AKTS) ile eşleşti. Gelen dersin kredisi 1 yazılınca satır kırmızı oldu, 2 (tam yarısı) yazılınca normal göründü; kredi boş, AKTS 2 yazılınca "AKTS uyumsuz" çıktı. %65 kuralıyla 4 kredilik derse en az 2,6 gerekir: 2 yazan satır kırmızı olurdu.
- **Şu an ne oluyor?** Geçici kural: gelen toplam kredi, Yalova toplam kredisinin yarısından azsa satır kırmızı. Bir tarafta kredi yoksa AKTS'ye bakılır; ikisi de yoksa kontrol yapılmaz. Kırmızı satır kaydı engellemez ve "sayılır" önerisini değiştirmez (S2 kararı).
- **Karar / seçenekler:**
  - (a) Yarısı kalır (şimdiki). Sonuç: kod değişmez, mevzuatla uyumu belirsiz kalır.
  - (b) Senato 5/g: en az %65. Sonuç: eşik değişir, kural 6 ve ilgili testler güncellenir; daha çok satır kırmızı olur.
  - (c) Yıllık derste kredi ×2 sayılsın (5/g). Sonuç: planda "yıllık" bilgisinin tutulması gerekir; belgelerde bu alanın olup olmadığı yazmıyor.
  - (d) Kredi yoksa AKTS için %75 (5/h; önce içerik şartı). Sonuç: AKTS eşiği %75 olur.
  - Önce hangi kredinin kastedildiği (5/g'de "kredi (ders saati)", Yalova'nın resmi kredisi AKTS) netleşmeli; mevzuat özeti ilk adım olarak plan PDF'indeki T, U, L, Kredi, AKTS kolonlarına bakmayı öneriyor.
- **Kimin işi:** Kullanıcının kararı, sonra Kod işi (onay bekliyor).
- **Kaynak:** roadmap S1; durum-raporu; eslestirme-kurallari kural 6 ve "Uygulanmayan öneriler 4"; test-plan Ç2; mevzuat özeti 8. bölüm ve soru 3.

### A-03  S8 (BL, YT, M, YZ, BZ notları Yalova notu olarak eklensin mi, nasıl davransın)
- **Ne bu?** Mevzuatta "başarılı" (BL), "yeterli" (YT), "muaf" (M), "yetersiz" (YZ), "başarısız" (BZ) gibi harf olmayan notlar var. Not dönüşüm tablolarında bunlar henüz yok.
- **Senaryo (örnek):** Öğrencinin transkriptinde "Staj I" için YT, bir ders için M yazıyor. Sekreter notu girer; Yalova not seçeneklerinde (AA … FF, DZ) karşılığı yoktur, satır "hesaplanamaz" olur ve sayılamaz.
- **Şu an ne oluyor?** `YalovaGrade` listesi ve veritabanı CHECK kısıtı sadece AA…FF ve DZ'yi kabul ediyor. BL notu çevrilemez; gerçek harf önceki transkriptten yazılır (kural belgesi, not çevirme madde 7). DZ yapıldı (8 Aralık: DEVAMSIZ = DZ).
- **Karar / seçenekler (belgedeki sorular):** hangisi geçer, hangisi kalır sayılır; ortalamaya (4'lük) girer mi; çoğa-birde ne olur; Word'de nasıl yazılır.
  - (a) Hiç eklenmez, sekreter gerçek harfi elle yazar. Sonuç: kod değişmez; istek listesindeki madde karşılanmamış olur.
  - (b) Eklenir; BL / YT / M geçer ama ortalamaya girmez, YZ / BZ kalır. Sonuç: `YalovaGrade` enum'u, yeni migration (V29 ve sonrası) ve DB CHECK genişler; çoğa-bir ortalaması ve Word çıktısı için kurallar yazılmalı. Test planı GT-09 ve B10 kapanır.
  - Mevzuat özeti: BL / YT yalnızca kaynak transkriptte not kaydı yoksa kullanılır (Senato 9); BZ not ortalamasına katılmayan derslerde başarısızdır; Yatay Geçiş Yönergesi 14/4'teki BL kuralı üst normla çelişiyor görünüyor (soru 8).
- **Kimin işi:** Kullanıcının kararı; sonra Kod işi (onay bekliyor). Roadmap adım 1.3 (Not Tabloları) bu yüzden "yarım".
- **Kaynak:** roadmap S8 ve 1.3; change-requests bölüm 5; test-plan GT-09, B10; mevzuat özeti 9.1, 9.3, soru 8.

### A-04  CB-06 / CB-07 (birleştirilen derslerden biri FF ya da DZ ise)
- **Ne bu?** Öğrencinin iki dersi Yalova'nın tek dersine sayılırken not, kredi ağırlıklı ortalamayla bulunur.
- **Senaryo:** FIZ101 (FF, 3 kredi) + FIZ103 (AA, 3 kredi) → FZK151. Ortalama 2,00 yani CC çıkar; "başarısız" uyarısı görünmez. DZ'de de aynı: DZ yuvarlamada kullanılmaz ama ortalamaya 0 olarak girer. (Birleştirme AA örneği uçtan uca denemede doğru çalıştı: ağırlıklı ortalamayla AA.)
- **Şu an ne oluyor?** Satır CC olarak kabul ediliyor, uyarı yok.
- **Karar / seçenekler:**
  - (a) Kabul (şimdiki). Sonuç: FF'li ders ortalamayla "kurtarılır".
  - (b) Uyarı verilir, engellenmez. Sonuç: sarı / kırmızı uyarı, komisyon karar verir (S2 çizgisiyle uyumlu).
  - (c) FF / DZ'li ders çoğa-bir hesaptan çıkarılır ya da satır "sayılmaz" önerilir. Sonuç: not hesabı kuralı değişir, testler güncellenir.
- **Kimin işi:** Kullanıcının kararı.
- **Kaynak:** test-plan CB-06, CB-07; test-raporu bölüm 5; calisma-sureci "Karar bekleyenler".

### A-05  PT1-05 (küsuratlı puan: 89.01 hangi harf)
- **Ne bu?** PT1'de aralıklar tam sayı (85–89 BA, 90–100 AA). Aradaki küsuratlı puan hangi aralığa girsin?
- **Senaryo:** Öğrenci notu 89.01 yazılırsa sistem AA verir; 89.5 de AA verir (boşluktaki puan her zaman yukarı, "öğrenci lehine").
- **Şu an ne oluyor?** Boşluğa düşen puan üstteki aralığın harfini alır. Test planında "89.5 → AA" testi var.
- **Karar / seçenekler:**
  - (a) Her zaman yukarı (şimdiki). Sonuç: kod değişmez.
  - (b) Yuvarlama (89.4 → 89 → BA, 89.5 → 90 → AA). Sonuç: `MatchCalculator.convert` ve ilgili testler değişir; bazı öğrenciler bir harf aşağı düşer.
  - (c) Her zaman aşağı. Sonuç: öğrenci aleyhine; mevzuatta dayanağı belgelerde yazmıyor.
  - Not: mevzuat özeti, yuvarlama kuralının (virgülden sonraki üçüncü hane) 100'lük ham not için olduğunu, harfe çevrilen ortalama için bir kural olmadığını söylüyor.
- **Kimin işi:** Kullanıcının kararı.
- **Kaynak:** test-plan PT1-05, B9; test-raporu bölüm 5; calisma-sureci "Karar bekleyenler"; mevzuat özeti 10.3.

### A-06  PT1-14 / PT1-15 / PT2-05 / GT-10 (not girdisi uç durumları ve hazır tablolar)
- **Ne bu?** Not kutusuna alışılmadık yazımlar girilirse ya da hazır tablolar değiştirilirse ne olsun?
- **Senaryo (örnekler):**
  - PT1-14: sekreter notu `1e2` (bilimsel yazım) yazar; Java bunu 100 sayar ve AA çıkar.
  - PT1-15: `85.` ya da `.5` yazılır; Java ikisini de sayı sayar.
  - PT2-05: PT2 tablosunda F0 → DZ satırı var; V7 notuna göre komisyona sorulacak.
  - GT-10: Ayarlar > Not Tabloları'nda PT1–PT3 hazır tablolarının satırları şu an değiştirilebiliyor.
- **Şu an ne oluyor?** PT1-14 ve PT1-15 kabul ediliyor (test yazılmadı). PT2-05 F0 → DZ olarak çalışıyor. GT-10'da değiştirmeye izin var.
- **Karar / seçenekler:** PT1-14 / 15: (a) kabul (şimdiki), (b) reddet ve "sayı yazın" de (kod ve test eklenir). PT2-05: (a) F0 → DZ kalır, (b) satır değiştirilir. GT-10: (a) değiştirilebilir kalır, (b) hazır tablolar kilitlenir (yeni tablo eklemek serbest, PT4 yolu açık kalır).
- **Kimin işi:** Kullanıcının kararı; PT1-14 / 15 için sonra küçük test (C-07).
- **Kaynak:** test-plan PT1-14, PT1-15, PT2-05, GT-10.

### A-07  Tekrarlanan ders (Calculus I'in iki kez alınması)
- **Ne bu?** Öğrenci aynı dersi iki kez almış (önce FF, sonra CB). Hangisi sayılacak?
- **Senaryo:** Transkriptte "Calculus I" iki satır: biri FF, biri CB. Yalova'da karşılığı MAT151. Uçtan uca denemede FF'li satır boşaltılınca MAT151 önerisi kendiliğinden CB'li satıra geçti.
- **Şu an ne oluyor?** İki ayrı satır durur; sistem MAT151'i uygun satıra önerir; FF'li satır için "sayılmaz" önerisi çıkar; hangi satırın tikleneceğine komisyon karar verir.
- **Karar / seçenekler:** belgelerde karar seçenekleri yazmıyor; sadece "karar bekleyenler" arasında anılıyor. Olası yollar (çıkarım): (a) şimdiki gibi komisyon seçer, (b) sistem otomatik en yüksek ya da en son notu önerir, (c) tekrar edilen ders belirli bir işaretle bağlanır. Her birinin kod işi ve test işi farklıdır.
- **Kimin işi:** Kullanıcının kararı.
- **Kaynak:** calisma-sureci "Karar bekleyenler" (tekrarlanan ders) ve uçtan uca "Çalışanlar".

### A-08  Öğrencinin not tablosu boşken harf notları (kayıt 12'de kredi 0)
- **Ne bu?** Öğrencinin kendi üniversitesinin not tablosu (BB = 73–80 gibi) girilmemişse harf notlu dersler nasıl çevrilir?
- **Senaryo:** Kayıt 12'de öğrencinin not tablosu boş bırakıldı, dersler harfle girildi; sayılan kredi 0 göründü.
- **Şu an ne oluyor?** Kural belgesine göre öğrenci tablosu yoksa not doğrudan seçilen PT tablosunda aranır. Kayıt 12'de kredinin neden 0 çıktığı ve istenen davranış belgelerde yazmıyor.
- **Karar / seçenekler:** önce kayıt 12 test sitesinde yeniden açılıp nedeni doğrulanmalı (Test / deneme); sonra (a) şimdiki davranış kalır ve ekran açıkça uyarır, (b) not tablosu boşken harf notlu satır "tablo girin" uyarısı alır. Belgelerde bu seçenekler yazmıyor; çıkarımdır.
- **Kimin işi:** Test / deneme, sonra kullanıcının kararı.
- **Kaynak:** calisma-sureci "Karar bekleyenler"; eslestirme-kurallari "Not çevirme" madde 6.

### A-09  NM-08 / NM-09 / NM-10 (ad karşılaştırma örnekleri)
- **Ne bu?** Kural 3 ve 4 dersleri adlarına bakıp doğrudan kabul eder. Ad karşılaştırması nasıl yapılsın?
- **Senaryo:**
  - NM-08 / NM-09: eski bir transkriptte "Turk Dili I" ve "Ataturk Ilkeleri" (Türkçe harfsiz). Sistem bunları Yalova'daki "Türk Dili 1" ile aynı saymaz ve kural 3 (doğrudan kabul) tetiklenmez.
  - NM-10: "Object Oriented Programming" ile "Object Oriented Programming 1" aynı ders mi?
- **Şu an ne oluyor?** Kelime farkı aynı sayılmaz; sondaki numara ve Roma rakamı I–X sayıya çevrilir (NM-06 "Fizik V" bu yüzden bitti). ASCII yazım ve numarasız / numaralı ad farklı sayılır.
- **Karar / seçenekler:** (a) şimdiki: sekreter gerekirse elle eşleştirir; (b) karşılaştırmada Türkçe harfler sadeleştirilir (ü→u, ğ→g, ı→i); (c) numarasız ad "1" ile eşit sayılır. (b) ve (c) yanlış eşleşme riski de getirir ("Programlama" ile "Programlama I" farklı bir ders olabilir; NM-07 bunun için "farklı" sayıyor).
- **Kimin işi:** Kullanıcının kararı.
- **Kaynak:** test-plan NM-06, NM-08, NM-09, NM-10, B7, B8; test-raporu bölüm 5; calisma-sureci "Karar bekleyenler".

### A-10  S19 (eş anlamlı sözlükte eksik çiftler ve ekli Türkçe kelimeler)
- **Ne bu?** Sistem ders adlarına bakıp öneri üretirken eş anlamlı sözlük kullanır (örneğin statistics–istatistik). Eksik çiftler yüzünden öneri gelmeyen dersler var.
- **Senaryo:** Uçtan uca denemede "İstatistiğe" ("istatistik" kelimesine ek gelmiş hali) ve "Electronic" (sözlükte "electronics" var) için öneri gelmedi.
- **Şu an ne oluyor?** `frontend/src/records/matchSuggest.ts` içindeki sözlük bu çiftleri tanımıyor. Belgelere göre eklenecek çiftler: tasarım–design, devre–circuits, mobil–mobile, ayrıca "İstatistiğe", "Electronic".
- **Karar / seçenekler:** hangi çiftler eklensin (liste kullanıcıdan gelir); ekli kelimelerde ("-e", "-i" ekleri) kök bulma yapılsın mı yoksa her ek yazımı sözlüğe mi eklensin. Sonuç: sözlüğü büyütmek basit ama bakım gerektirir; kök bulma daha kapsamlıdır ama yanlış eşleşme riski taşır.
- **Kimin işi:** Kullanıcının kararı (liste), sonra Kod işi (B-06).
- **Kaynak:** roadmap S19; calisma-sureci "Bulunanlar" ve "Karar bekleyenler"; roadmap T3 notu (anlam benzerliği sözlüğün yerini kısmen alabilir).

### A-11  S16 (Yabancı Dil dersleri kredisine bakılmadan eşdeğer mi)
- **Ne bu?** Senato Esasları 5/b, Türk Dili ve Atatürk İlkeleri gibi **Yabancı Dil** derslerinin de kredisine bakılmaksızın eşdeğer sayılmasını söylüyor.
- **Senaryo (örnek):** Gelen öğrencinin "Yabancı Dil I" dersi 2 kredilik, Yalova'daki yabancı dil dersi 3 kredilik. Mevzuata göre kredi farkı önemsizdir; bugün sistem bu dersi ne kural 3 ile ne kredi uyumuyla "doğrudan kabul" olarak tanır.
- **Şu an ne oluyor?** Kural 3 sadece adında "türk dili", "atatürk" ya da "inkılap" geçen Yalova dersleri için doğrudan kabul verir.
- **Karar / seçenekler:** (a) kural 3'e yabancı dil dersleri eklenir; sonuç: bu dersler kredi / dil kontrolüne takılmadan "sayılır" önerisi alır, kural 1 (İngilizce Yalova dersi + Türkçe gelen ders) ile çakışma ayrıca düşünülmeli; (b) şimdiki gibi kalır, yabancı dil dersi ad / içerik / kredi ile değerlendirilir.
- **Kimin işi:** Kullanıcının kararı.
- **Kaynak:** roadmap S16; calisma-sureci "Karar bekleyenler"; mevzuat özeti 6. bölüm (5/b, madde 8).

### A-12  S17 (DC / DD "şartlı" sayılsın mı)
- **Ne bu?** DC ve DD "şartlı başarılı" notlardır. Bu notlu bir ders eşdeğerlikte kabul edilsin mi?
- **Senaryo:** Öğrencinin "Veri Yapıları" dersi DD. Sistem bugün bu dersi sayılır önerir. Kaynak üniversitede DD "başarısız" sayılıyorsa ya da kaynak ortalaması 2,00'ın altındaysa dersin kabulü tartışmalıdır (mevzuat özeti soru 6 ve 7).
- **Şu an ne oluyor?** Sistem DC / DD'yi şartsız sayar; "şartlı" etiketi yok. Mevzuat özetinde şart yazmıyor; konuşulduğu belgede kayıtlı.
- **Karar / seçenekler:** (a) şimdiki: şartsız kabul. (b) DC / DD sayılır ama komisyon ekranında "şartlı başarılı" etiketi çıkar (bilgi). (c) en az geçme notu CC yapılır (DC / DD sayılmaz). Mevzuat özeti en az geçme notu için varsayılan DD önerir; gerçek değer Üniversite Yönetim Kurulu kararındadır ve belge elde yok.
- **Kimin işi:** Kullanıcının kararı; Üniversite Yönetim Kurulu kararı belgesi gerekebilir (D-09).
- **Kaynak:** roadmap S17; eslestirme-kurallari "Teyit edilecekler"; mevzuat özeti 9.4, 9.5, soru 2, 6, 7.

### A-13  S18 (Af ile gelen öğrencinin ders planı)
- **Ne bu?** Af kapsamında gelen öğrenci hangi plana tabidir?
- **Senaryo (örnek):** Af kapsamında kayıtlı olduğu yıl 2018 olan bir öğrenci geliyor. Sistem plan yılını kayıt yılından hesaplar (sınıf 1 ise 2026 planı, sınıf 2 ise 2025 planı …; o yılın planı yoksa önceki en yakın plan). Af esasları ise öğrencinin intibak edildiği sınıfın **güncel** müfredatına tabi olduğunu söylüyor.
- **Şu an ne oluyor?** Her türde plan yılı = kaydın yılı − (sınıf − 1). Kayıt Türleri'nde "Af" türü var ama özel plan kuralı yok.
- **Karar / seçenekler:** (a) şimdiki; (b) Af türünde plan her zaman güncel müfredat; (c) tür başına "plan kuralı" ayarı eklenir. Not: mevzuat özetine göre Af imkânı sadece 2026-2027 eğitim yılı için geçerli; kalıcı özellik olup olmayacağı ayrı bir soru (13.4); ayrıca 5/i "önceki planın toplam kredileri" ile "güncel müfredat" nasıl birleşiyor (soru 10).
- **Kimin işi:** Kullanıcının kararı.
- **Kaynak:** roadmap S18; calisma-sureci "Karar bekleyenler"; mevzuat özeti 13. bölüm, soru 10.

### ✅ A-14  Word'de yarıyıl boş: kaydın planı eşleşmelerin geldiği plandan farklı (kayıt 11)
- **Ne bu?** Word çıktısında her Yalova dersinin yarıyılı ve saatleri kaydın ders planından okunurdu.
- **Senaryo:** Kayıt 11'de sınıf sonradan 3'e çevrildi; eşleşmeler 2025-2026 planından, kaydın planı ise 2022-2023. BSM227, KRY102 ve BSM228 satırlarında Word'de yarıyıl boş çıktı.
- **Şu an ne oluyor?** 8 Aralık'ta V27 ile T / U+L saatleri kayıt anında saklanmaya başladı; yarıyıl için eski `semester` sütunu kullanılıyor. Word önce satırda saklanan yarıyılı yazar, boşsa kaydın planına bakar (`RecordWordService`, `yalova(...)`). Test veritabanında kayıt 11'in Yalova satırlarının hepsinde yarıyıl ve saat boş (V27'den önce kaydedildi); bu yüzden BSM227 hâlâ kaydın 2022-2023 planında aranıyor ve bulunamıyor, hücre boş kalıyor. 9 Aralık kontrolü (kod ve test veritabanı): ekranda Yalova dersi seçilince yarıyıl ve saatler seçilen plan dersinden gelir ve kaydedilir, yeni kayıtlarda sorun yok. Test veritabanındaki 6 kaydın hiçbirinde bu alanlar dolu değil, çünkü hepsi V27'den (8 Aralık 22:13) önce kaydedildi. Bu eski kayıtlar olduğu gibi yeniden kaydedilirse sunucu boş alanları yine kaydın kendi planından arar; kayıt 11'de BSM227 2022-2023 planında olmadığı için yarıyıl boş kalır. Eski kayıtta düzeltmek için o Yalova dersi ekranda kaldırılıp yeniden seçilmeli ya da (c) seçeneği yapılmalı.
- **Karar / seçenekler:** (a) V27 yeterli sayılır, madde kapatılır; (b) eşleşmenin geldiği plan ayrıca saklanır / bulunur; (c) sınıf değişince eşleşmeler kaydın yeni planına göre yeniden doğrulanır. Sonuç: (b) ve (c) şema ya da ekran değişikliği demektir.
- **Kimin işi:** Test / deneme (yeniden çalıştırma), sonra kullanıcının kararı.
- **Kaynak:** calisma-sureci "Karar bekleyenler" ve 2–5 Aralık kayıt 11 notu; test-plan W-12.

### A-15  roadmap A17 (Word'de sayfa taşınca sütun başlığı tekrarı)
- **Ne bu?** 60 dersli bir kayıt Word'de birden çok sayfaya taşar; yeni sayfada sütun başlıkları (Karşı üniversite dersi / Yalova dersi) tekrarlanmaz.
- **Senaryo:** Komisyon 40 satırlık çıktıyı ikinci sayfada okurken hangi sütunun hangisi olduğunu görmez.
- **Şu an ne oluyor?** Word ancak tablonun **ilk satırlarından başlayarak** başlık tekrarı yapabilir; şablonda ilk satır öğrenci bilgileridir, yani tekrar ettirilirse o satır her sayfada çıkar.
- **Karar / seçenekler:** (a) tekrar olmasın (şimdiki); (b) öğrenci bilgileri de her sayfada tekrar etsin; (c) şablon değiştirilsin (resmi form; istek listesine göre değiştirilemez, sistem formu doldurur). Not: istek listesinde "mevcut Word formu değiştirilemez" yazıyor, (c) bu yüzden uygun olmayabilir.
- **Kimin işi:** Kullanıcının kararı.
- **Kaynak:** roadmap A17; test-plan W-07 (🔶); calisma-sureci "Karar bekleyenler".

### A-16  ST-12 (iptal edilmiş kayıtta "içerikler transkriptte" kutusu)
- **Ne bu?** İptal edilen kayıt listeden gizlenir ama geri alınabilir.
- **Senaryo:** Sekreter iptal edilmiş bir kaydı "İptal edilenleri göster" ile açıp "içerikler transkriptte" kutusunu değiştirmeye çalışıyor.
- **Şu an ne oluyor?** Belgelerde davranışı yazmıyor (test planı "engellenmeli mi?" diye soruyor).
- **Karar / seçenekler:** (a) iptal edilmiş kayıtta hiçbir alan değişmesin (belge yükleme zaten 400); (b) kutu serbest kalsın. Sonuç: (a) tutarlı ama küçük bir kontrol ekler.
- **Kimin işi:** Kullanıcının kararı.
- **Kaynak:** test-plan ST-12; test-raporu bölüm 5.

### A-17  SEC-03 (şifresi sıfırlanan hesaba ilk giren şifreyi belirler)
- **Ne bu?** Kullanıcılar 4 rolden biriyle girer (Komisyon Başkanı, Üye 1, Üye 2, Sekreter). Bir rolün şifresi sıfırlanınca o role ilk giren yeni şifreyi belirler.
- **Senaryo:** Sekreter "Üye 2" rolünün şifresini sıfırladı; Üye 2 gelmeden önce başka biri o role girip kendi şifresini koyabilir.
- **Şu an ne oluyor?** Tasarım gereği böyle. S7 kararı: sıfırlamada açık oturumlar kapanmaz; kişi kendi şifresini de sıfırlayabilir. SEC-02 ile yanlış şifre denemesi sınırlandı ama bu risk durmaya devam ediyor.
- **Karar / seçenekler:** (a) risk kabul edilir ve raporda yazılır (test planının önerisi); (b) sıfırlayan kişi geçici şifre belirler. Sonuç: (b) giriş akışını ve ekranı değiştirir.
- **Kimin işi:** Kullanıcının kararı.
- **Kaynak:** test-plan SEC-03; test-raporu bölüm 5; calisma-sureci "Karar bekleyenler".

### A-18  IT-08 (aynı TC'li iki kayıt)
- **Ne bu?** Formda aynı TC'li diğer kayıtlar gösterilir (`same-student`). İptal edilmiş kayıt da listelensin mi?
- **Senaryo:** Bir öğrencinin iki kaydı var; biri iptal edilmiş. Yeni kaydı açan sekreter eski kaydı görür mü?
- **Şu an ne oluyor?** Test planı bunu ❓ olarak tutuyor; davranış belgelerde yazmıyor.
- **Karar / seçenekler:** (a) iptal edilenler de görünür (geçmiş kayıt bilgisi kaybolmaz), (b) görünmez. Sonuç: yeniden açma ve karışıklık riskleri farklıdır.
- **Kimin işi:** Kullanıcının kararı, sonra küçük test.
- **Kaynak:** test-plan IT-08.

### A-19  roadmap A7'nin kalanı (görünen ad: API ayrıntıları)
- **Ne bu?** Kullanıcıların görünen adı için küçük sunucu ayrıntıları.
- **Senaryo:** API'ye ad yerine `123` sayısı gönderilirse sunucu "123" metni olarak kaydeder (KU-08). Ekran her zaman metin gönderdiği için bu sadece elle API çağrısında olur.
- **Şu an ne oluyor?** 8 Aralık'ta KU-05 (baş / son boşluk kırpılmadan sayılıyordu) ve 200 sınırı düzeldi; kod artık önce kırpıyor, sonra sayıyor. Test planındaki KU-05 ⚠️ satırı eski (C-11). Kalan tek şey KU-08.
- **Karar / seçenekler:** (a) istek dışı, bırakılır; (b) sayı gönderilirse 400 verilir (küçük kod işi).
- **Kimin işi:** Kullanıcının kararı.
- **Kaynak:** roadmap A7; test-plan KU-08; calisma-sureci "Karar bekleyenler".

### A-20  roadmap A10 (100'lük tabloda aralık ve DEVAMSIZ aynı kutu)
- **Ne bu?** Not Tabloları ekranında 100'lük tabloda "100'lü not" kutusuna hem aralık (85–89) hem DEVAMSIZ gibi özel not yazılıyor.
- **Senaryo:** Sekreter DEVAMSIZ için ayrı bir kutu bekler; sistem rakamsız yazıyı "özel not" sayar.
- **Şu an ne oluyor?** Rakam içeren yazı tam sayı aralığı olmak zorunda (`85.5-89` ve `8a` reddedilir); rakamsız yazı özel not sayılır. DEVAMSIZ = DZ yapıldı.
- **Karar / seçenekler:** (a) bu hâliyle kalır; (b) özel not için ayrı kutu yapılır (ekran işi, küçük).
- **Kimin işi:** Kullanıcının kararı.
- **Kaynak:** roadmap A10; durum-raporu "Açık kalanlar".

### A-21  roadmap A15 (eski hazırlık ve bölüm dili kolonlarını silmek)
- **Ne bu?** "İngilizce hazırlık" ve "bölümün eğitim dili" alanları formdan ve hesaptan kalktı; veritabanında kolonları (`prep_status`, `department_language`) ve API alanları duruyor.
- **Senaryo:** Eski bir kaydın bu alanlarında hâlâ değer var; kimse görmüyor ama şemada duruyor.
- **Şu an ne oluyor?** Eski değerler korunuyor.
- **Karar / seçenekler:** (a) kalsın (zarar yok); (b) migration ile silinsin (V29 ve sonrası; asıl siteye geçişten önce mi sonra mı karar ver; bu iş asıl veritabanında geri alınamaz bir şema değişikliğidir, yedek şart).
- **Kimin işi:** Kullanıcının kararı; sonra Kod işi.
- **Kaynak:** roadmap A15; calisma-sureci "Karar bekleyenler".

### A-22  Kural belgesindeki "teyit edilecekler"
- **Ne bu?** `docs/eslestirme-kurallari.md`, kesin olmayan iki konuyu açıkça işaretliyor.
- **Senaryo:**
  - DGS ile gelen öğrenci: sistem 3. sınıf 5. dönem öneriyor; yönetmelikten teyit edilmedi (test planı Ç7).
  - Öğrenci notu doğrudan "A-" ya da "B1" yazıyorsa PT2 / PT3 kullanılır (belgede "muhtemelen").
- **Şu an ne oluyor?** DGS türü sabit 3. sınıf 5. dönem; PT2 / PT3 öğrencinin belgesinde puan tablosu yokken kullanılıyor.
- **Karar / seçenekler:** her biri için "teyit edildi" ya da "şu şekilde değiştir". DC / DD maddesi A-12'de ayrı.
- **Kimin işi:** Kullanıcının kararı (kaynak: yönetmelik).
- **Kaynak:** eslestirme-kurallari "Teyit edilecekler"; test-plan Ç7.

### A-23  Mevzuat özetinin 22. bölümündeki diğer açık sorular
- **Ne bu?** Mevzuat özeti, projeden bağımsız olarak 13 soru ve "bulunacak belgeler" listesi veriyor. Aşağıdakilerin bir kısmı yukarıda ayrı maddeler; geri kalanlar için projede ayrı karar kaydı yok.
- **Senaryo:** Komisyon "bu kural hangi maddeye dayanıyor?" diye sorduğunda cevap verebilmek için bu soruların kararlaştırılması gerekir.
- **Şu an ne oluyor / durum:**

  | Mevzuat sorusu | Projedeki durum |
  |---|---|
  | 1. Hangi Senato Esasları sürümü uygulanıyor (2023 mü, siteki eski sürüm mü) | Projede 2023 sürümü (22.06.2023/261) esas alınıyor; bölümden teyit edildiği belgelerde yazmıyor |
  | 2. En az geçme notu CC mi DD mi | A-12 (S17) |
  | 3. 5/g'deki "kredi (ders saati)" hangi kredi | A-02 (S1) |
  | 4. %75'in paydası: gelen dersin haftaları mı, Yalova dersinin mi | Projede sabit eşik yok; yüzde = karşılanan Yalova konusu / toplam Yalova konusu, karar komisyonda (kural 5). Payda yorumu ayrıca karara bağlanmamış |
  | 5. Çoğa-bir ortalaması (ör. 2.63) hangi harfe çevrilir | Kodda üst harfe yuvarlanıyor (CB-03: 3.60 → AA); bunun bir karar olarak kaydedildiği belgelerde yazmıyor |
  | 6. Kaynak ortalaması 2.00'ın altındaysa DC / DD kabul | A-12 |
  | 7. Kaynakta DD başarısızsa dersi değerlendirmeye almak | A-12 |
  | 8. Yönerge 14/4'teki BL kuralı hâlâ uygulanıyor mu | A-03 (S8) |
  | 9. "Yarısından bir fazla": ≥ mi > mı | A-01 (S15) |
  | 10. Af öğrencileri ve 5/i | A-13 (S18) |
  | 11. Komisyon sistemde nasıl temsil ediliyor (tek ortak öneri mi, üye başına oy mu) | Projede 4 rol ve ortak kayıt var; oy kavramı yok; karar kaydı belgelerde yok |
  | 12. Eski müfredat yıllarının izlenceleri arşivleniyor mu | D-01 (içerik arşivi) ile ilişkili; belgelerde yazmıyor |
  | 13. Mühendislik Fakültesi / Bilgisayar Mühendisliği yabancı dil oranı | Hazırlık ve dil oranı şartı kaldırıldı (kural 2b), karar kayıtlı |
- **Karar / seçenekler:** 1, 4, 5, 11, 12 için kullanıcı "projede bu şekilde kalsın / şu şekilde değişsin" demeli. Her birinin sonucu ilgili satırda belirtildi.
- **Kimin işi:** Kullanıcının kararı.
- **Kaynak:** mevzuat özeti 22. bölüm; roadmap açık sorular; eslestirme-kurallari kural 5.

### A-24  S5 (test planındaki kitap atıflarının sayfa numaraları)
- **Ne bu?** Test planında kullanılan kaynak kitapların bölüm ve sayfa atıfları henüz kitaplardan doğrulanmadı.
- **Senaryo:** Tez ya da rapor yazılırken "bu test tekniği şu kitabın şu sayfasından" diye atıf verilecekse sayfa numarası gerekir.
- **Şu an ne oluyor?** Test planının 0. bölümünde "sayfa numarası henüz verilmedi" yazıyor.
- **Ne yapılması gerekiyor:** kitaplara bakılıp atıflar doğrulanır ya da atıf kısmı sadeleştirilir. Kod değişmez.
- **Kimin işi:** Kullanıcının işi / kararı (kitaplar kullanıcıda).
- **Kaynak:** roadmap S5; test-plan bölüm 0; durum-raporu "Sonraya bırakılanlar".

### A-25  Lisans (MIT önerildi)
- **Ne bu?** Depoda henüz lisans dosyası yok.
- **Senaryo:** Proje GitHub'da; birisi kodu kullanmak isterse hangi koşullarda kullanabileceği belli değil.
- **Şu an ne oluyor?** MIT önerildi; danışman onayından sonra karar verilecek; dosya henüz yok.
- **Karar / seçenekler:** (a) MIT eklenir; (b) başka bir lisans; (c) lisans eklenmez (herkes için "tüm hakları saklıdır" anlamına gelir). Karar çıkınca tek dosya eklenir.
- **Kimin işi:** Kullanıcının kararı, danışman onayı sonrası.
- **Kaynak:** calisma-sureci "Kullanıcının yapacakları".

### ✅ A-26  GitHub'daki PR #1 ne olacak (kapatılsın mı, açık mı kalsın)
- **Ne bu?** Bir arkadaşın GitHub'da açtığı büyük bir çekme isteği (PR #1, `feat/roadmap-mvp-complete`) açık duruyor.
- **Senaryo:** İçinde bazı iyi şeyler vardı (V27, Word silme, A5, A12, Roma rakamları); bazıları (giriş kilidi, aralık ve kod engelleri, belge değişiklikleri) alınmadı; yerine kararlar yazıldı.
- **Şu an ne oluyor?** Kararlı kısımları zaten dala alındı. PR hâlâ açık.
- **Karar / seçenekler:** (a) kapatılır (kalan kısımlar zaten kararla reddedildi ya da yerine konuldu); (b) açık bırakılır (ilerisi için başvuru kaynağı olur ama birleştirme çatışması yaratabilir).
- **Kimin işi:** Kullanıcının kararı.
- **Kaynak:** calisma-sureci "Son yapılanlar" ve "Karar bekleyenler".
- **9 Aralık:** PR'a 3 yeni commit eklendi. İlk döneme gereken ve karar istemeyen kısımlar alındı (durum sayımı sorgusu B12, UP-13 / UP-18 testleri); geri kalanı A-27, A-28, B-06 ve G-07'de. PR silinmeyecek, açık kalacak.

### A-27  PR #1'deki iki yeni eşleştirme uyarısı
- **Ne bu?** PR'ın son commit'i (`aced3bc`) eşleştirme hesabına kayıt engellemeyen iki uyarı ekliyor.
- **Senaryo:**
  - Öğrencinin FIZ101 (FF) ve FIZ103 (AA) dersleri birlikte FZK151'e sayılıyor; kredi ağırlıklı ortalama geçiyor ama derslerden biri FF. Uyarı: "birleştirilen derslerden biri başarısız".
  - Aynı Yalova dersi (ör. MAT151) iki ayrı satırda eşleşmiş; ders iki kez sayılabilir. Uyarı: "aynı Yalova dersi birden çok satırda".
- **Şu an ne oluyor?** Bizde ikisi de yok. Birincisi A-04 (CB-06 / CB-07, birleştirilen derslerde FF / DZ) kararıyla aynı konu.
- **Karar / seçenekler:** her biri için (a) uyarı olarak alınır; (b) alınmaz. A-04'te "engelle" denirse birincisi uyarı değil engel olur.
- **Kimin işi:** Kullanıcının kararı; sonra PR'dan alınıp testleriyle commit'lenir.
- **Kaynak:** PR #1 `aced3bc` (`MatchCalculator`, `MatchRulesTest`).

### A-28  PR #1'deki belgeler
- **Ne bu?** PR'ın ilk commit'i (`1cecd3c`) altı mimari karar belgesi (ADR), yeniden yazılmış bir README ve repoya bir `AGENTS.md` ekliyor; `.gitignore`'dan bir satır siliyor.
- **Senaryo:** Tez yazılırken "neden React + MUI, neden Flyway" gibi kararların gerekçesi ADR'lerden alınabilir. Ama `AGENTS.md` bizde yerel bir çalışma dosyası ve bilerek git'e girmiyor.
- **Şu an ne oluyor?** Hiçbiri alınmadı.
- **Karar / seçenekler:** (a) ADR'ler alınır, README ve `AGENTS.md` alınmaz; (b) hiçbiri alınmaz; (c) README'deki doğru kısımlar bizim README'ye işlenir. ADR'ler alınırsa içerikleri koda karşı kontrol edilir.
- **Kimin işi:** Kullanıcının kararı.
- **Kaynak:** PR #1 `1cecd3c`.

---

# B) Onay bekleyen düzeltmeler (uçtan uca denemede bulunanlar)

Bunlar iki transkriple yapılan uçtan uca denemede (kayıt 13 ve kayıt 15) bulundu. **Kod değişmeden önce kullanıcının onayı gerekiyor**; onay gelince her biri ayrı commit olur.

### ✅ B-01  Word satırları yarıyıl sırasında değil
- **Ne bu?** Word formunda satırlar komisyonun okuyacağı sırada olmalı.
- **Senaryo:** Kayıt 13'ün Word çıktısında 1. yarıyıl, 5. yarıyıl, 2. yarıyıl dersleri karışık sırada; komisyon resmi formu satır satır karşılaştırırken yarıyılları arıyor.
- **Şu an ne oluyor?** Satırlar eşleşmelerin oluşturulma sırasında.
- **Ne yapılması gerekiyor:** Word'e yazarken satırlar Yalova yarıyılına göre sıralanır. Ekran sırası ve kayıtlı sıra ayrıca düşünülmeli (değiştirilmeyebilir).
- **Kimin işi:** Kod işi: onay bekliyor.
- **Kaynak:** calisma-sureci "Bulunanlar" ve "Sıradaki işler 1".

### ✅ B-02  Not sütunu bir değişiklikten sonra ~1 sn eski sonucu yanlış satırlarda gösteriyor
- **Ne bu?** Bir derste not ya da eşleşme değişince sunucudan yeni hesap gelir; gelene kadar ekranda eski sonuç kalır.
- **Senaryo:** Sekreter bir derse yeni Yalova dersi seçiyor; yaklaşık 1 saniye boyunca "Not" sütununda eski sonuç başka satırlarda görünüyor, sonra düzeliyor.
- **Şu an ne oluyor?** Görünüm hatası, veri bozulmuyor; geçici yanlış görüntü komisyonu yanıltabilir.
- **Ne yapılması gerekiyor:** hesap gelene kadar not sütunu "hesaplanıyor" durumuna alınır ya da eski sonuç gösterilmez.
- **Kimin işi:** Kod işi: onay bekliyor.
- **Kaynak:** calisma-sureci "Bulunanlar".

### ✅ B-03  "+ Ders ekle"ye basınca imleç yeni satıra geçmiyor
- **Ne bu?** Öğrenci ders listesine yeni satır eklenir.
- **Senaryo:** Sekreter 27 dersli kayıt 13'te hızlıca ders ekliyor; her seferinde fareyle yeni satırın kutusuna tıklamak zorunda.
- **Şu an ne oluyor?** İmleç eski yerinde kalıyor.
- **Ne yapılması gerekiyor:** yeni satırın ilk kutusuna odak verilir.
- **Kimin işi:** Kod işi: onay bekliyor (küçük görünüm düzeltmesi).
- **Kaynak:** calisma-sureci "Bulunanlar".

### ✅ B-04  Kayıt listesi 1440 piksel genişlikte sığmıyor
- **Ne bu?** Kayıtlar sayfasındaki tablo geniş laptop ekranına da sığmıyor.
- **Senaryo:** 1440 px'lik ekranda "Durum" sütunu ve düğmeler görünmüyor; sekreter yana kaydırmak zorunda.
- **Şu an ne oluyor?** Yana kayıyor.
- **Ne yapılması gerekiyor:** sütun genişlikleri küçültülür ya da gizlenebilir hale getirilir (ders planı tablosundaki 1366 px düzeltmesi benzeri).
- **Kimin işi:** Kod işi: onay bekliyor (görünüm).
- **Kaynak:** calisma-sureci "Bulunanlar".

### ✅ B-05  8 karakterlik kodlar (TBMAT112) Kod sütununa sığmıyor
- **Ne bu?** Bazı üniversitelerin ders kodu 8 karakter.
- **Senaryo:** "TBMAT112" yazılınca son harfler kesilir; sekreter yazdığını göremez.
- **Şu an ne oluyor?** Kod sütunu 8 karakteri göstermiyor.
- **Ne yapılması gerekiyor:** sütun genişletilir (diğer sütunlar etkilenmeden).
- **Kimin işi:** Kod işi: onay bekliyor (görünüm).
- **Kaynak:** calisma-sureci "Bulunanlar".

### B-06  Öneri gelmeyen dersler: ekli Türkçe kelime ve eksik eş anlamlı
- **Ne bu?** A-10 (S19) ile aynı iş; burada kod tarafı.
- **Senaryo:** "İstatistiğe" ve "Electronic" için Yalova'daki "İstatistik" ve "Elektronik" önerilmedi.
- **Şu an ne oluyor?** Sözlükte ya da ek bulma kuralında yok.
- **Ne yapılması gerekiyor:** A-10'daki karar gelince sözlük ya da kök bulma eklenir.
- **Kimin işi:** Kod işi, A-10'daki karardan sonra.
- **Kaynak:** calisma-sureci "Bulunanlar" ("S19'a eklenecek").
- **Not (9 Aralık):** PR #1'de (`6e1cc76`) hazır sözlük eklemeleri var ("istatistiğe", "electronic", "tasarım / design", "devre / circuits", "mobil / mobile"); A-10 kararı gelince oradan alınabilir.

### B-07  Seçmeli havuzdaki dersin (Mobil Uygulama Geliştirme) Word'de Yalova yarıyılı boş
- **Ne bu?** 2025-2026 planında kodsuz ve içeriksiz duran teknik seçmeli "Mobil Uygulama Geliştirme" Word'e girince yarıyıl hücresi boş.
- **Senaryo:** Öğrencinin "Mobile Application Development" dersi bu derse sayıldı; Word'de "yarıyıl" boş çıkıyor.
- **Şu an ne oluyor?** Neden kodda ve test veritabanında doğrulandı: 2025-2026 planında bu dersin yarıyıl alanı boş, grubu "5-6. yarıyıl teknik seçmeli". Word yarıyılı önce satırdan, yoksa plandaki `semester` alanından alır (`RecordWordService`, `yalova(...)`); ikisi de boş olduğu için hücre boş kalır. Yani hata değil, havuz dersinin tek bir yarıyılı yok.
- **Ne yapılması gerekiyor:** Word'de bu durumda ne yazılacağına karar verilir: (a) grup adından aralık ("5-6"); (b) "S" ya da "Seçmeli"; (c) boş kalsın, komisyon elle yazsın. (a) ve (b) küçük kod işi.
- **Kimin işi:** Kullanıcının kararı + Kod işi.
- **Kaynak:** calisma-sureci "Bulunanlar"; roadmap S10 (seçmeli grup adı ve yarıyıl aralığı).

### B-08  Bilinen sınır: planın Excel'i yeniden yüklenince seçmeli türü
- **Ne bu?** Seçmeli dersin Teknik / Sosyal türü grup adından hesaplanır; ekranda elle değiştirilebilir.
- **Senaryo:** Sekreter bir dersin türünü "Sosyal"den "Teknik"e çevirir; sonra aynı planın Excel'i yeniden yüklenir; tür grup adından yeniden hesaplanır ve değişiklik kaybolur.
- **Şu an ne oluyor?** "Bilinen sınır" olarak yazılmış, düzeltilmemiş.
- **Karar / seçenekler:** (a) kabul edilir ve belgede kalır; (b) Excel yeniden yüklenirken elle değiştirilmiş türler korunur (kod işi).
- **Kimin işi:** Kullanıcının kararı.
- **Kaynak:** calisma-sureci bölüm 7 "Bilinen sınır".

### B-09  Büyük belgede yanlış hata mesajı
- **Ne bu?** 9 Aralık'ta test sitesinde 31 MB sınırı elle denenirken bulundu (C-12).
- **Senaryo:** Sekreter 35 MB'lık taranmış bir transkripti "Yükle" ile seçiyor. Beklenen mesaj "Dosya en fazla 30 MB olabilir." Ekranda ise "Sunucuya ulaşılamıyor. Bağlantınızı ya da sunucunun açık olduğunu kontrol edip tekrar deneyin…" çıkıyor; sekreter sunucunun çöktüğünü sanıyor.
- **Şu an ne oluyor?** 30–33 MB arası dosyada sunucu doğru mesajı veriyor (30,5 MB denendi). Daha büyük dosyada sunucu (Tomcat) isteğin geri kalanını okumadan bağlantıyı kapatıyor, tarayıcı cevap alamıyor. Dosya kaydedilmiyor, veri kaybı yok.
- **Ne yapılması gerekiyor:** ekran, dosyayı göndermeden önce boyutuna bakıp 30 MB'tan büyükse aynı mesajı gösterir (küçük ön yüz değişikliği ve testi). İsteğe bağlı olarak sunucu ayarıyla da mesaj döndürülebilir.
- **Kimin işi:** Kod işi; kullanıcının onayıyla.
- **Kaynak:** test-plan UP-10; bu belge C-12.

---

# C) Eksik testler ve denemeler

Test planında 8 Aralık sayımı (421 satır): 326 geçti, **38 yazılmadı (⬜)**, 14 karar bekliyor (❓), 5 kısmen (⚠️ / 🟡). 9 Aralık sayımı (tablo satırı): ✅ 378, **⬜ 6** (PT1-14 / PT1-15 A-06'yı, IT-08 A-18'i, W-08 C-08'i bekliyor), ❓ 17. Karar bekleyenler A grubunda; burada ⬜ olanlar ve durumu yazılmamış satırlar gruplanarak anlatılıyor. Bu satırların hiçbiri yeni hata göstermedi; "yazılmadı" demek "kodda sorun var" demek değildir.

### ✅ C-01  UP-03…UP-19 (belge yükleme sınırları ve türleri)
- **Ne bu?** Transkript ya da içerik belgesi yüklenirken dosya türü, boyut, ad ve içerik kontrolleri.
- **Senaryo:** Sekreter yanlışlıkla uzantısı `.pdf` olan bir ZIP dosyası yüklüyor; 31 MB'lık bir dosya yüklüyor; adı 300 karakterlik bir dosya yüklüyor; Türkçe harfli ad (`İçerik Belgesi Ğ.pdf`) yüklüyor.
- **Şu an ne oluyor?** Sunucu kuralları var; çoğu test yazılmamış. Yazılmamış satırlar: UP-03 (`.pdf` içi ZIP), UP-04 (`.docx` içi PDF), UP-05 (`.PDF` büyük harf), UP-07 (0 bayt), UP-08 (tam 30 MB), UP-09 (30 MB + 1), UP-10 (31 MB üstü), UP-12 (300 karakterlik ad), UP-13 (Türkçe ad), UP-15 (taranmış resim PDF), UP-18 (aynı türden ikinci belge), UP-19 (zip bomb DOCX, ❓). UP-03 ve UP-04 aslında SEC-10'daki testlerle (`mismatchedZipAndPdfUploadsAreRejected`) kapsanıyor; satır eski kalmış.
- **Ne yapılması gerekiyor:** testler yazılır (UP-19 için önce POI'nin `ZipSecureFile` sınırlarının varsayılan açık olup olmadığına bakılır; güvenlik kapsamında açık).
- **Kimin işi:** Test / deneme.
- **Kaynak:** test-plan UP-03, 04, 05, 07, 08, 09, 10, 12, 13, 15, 18, 19; SEC-10; risk R9.

### ✅ C-02  ST-01…ST-14 (kayıt durum geçişleri)
- **Ne bu?** Bir kayıt durumları arasında gezer: OLUSTURULUYOR (oluşturuluyor), DEGISTIRILIYOR (değiştiriliyor), WORDE_AKTARILDI (Word'e aktarıldı), IPTAL (iptal).
- **Senaryo:** Kayıt 13: oluşturuldu, Word alındı (kilitlendi), "Düzenlemeyi Aç" ile değiştiriliyor oldu, yeniden Word, sonra iptal, sonra geri alındı. Her adımda geçerli ve geçersiz geçişleri test planı sıralıyor.
- **Şu an ne oluyor?** **Bitti.** PR'dan alınan `RecordStateMachineTest` geçerli ve geçersiz geçişleri sınıyor. Test planında bu satırlar hâlâ ⬜ görünüyor; bu C-11'de düzeltilecek. ST-12 karar bekliyor (A-16).
- **Ne yapılması gerekiyor:** test yazılmaz; sadece test planı satırları güncellenir.
- **Kimin işi:** Belge (C-11).
- **Kaynak:** test-plan ST-01…06, 08, 09, 10, 13, 14.

### ✅ C-03  LG-05, LG-06, CC-02 (giriş ve şifre testleri)
- **Ne bu?** Şifre sıfırlama ve aynı anda şifre belirleme.
- **Senaryo:** Üye 2 rolünün şifresini başka biri sıfırlıyor (LG-05); şifresiz hesaba iki kişi aynı anda farklı şifrelerle giriyor, biri 401 almalı (LG-06, CC-02).
- **Şu an ne oluyor?** Davranış kodda var (`setPasswordIfEmpty`); test yazılmamış.
- **Ne yapılması gerekiyor:** testler yazılır (gerçek veritabanıyla).
- **Kimin işi:** Test / deneme.
- **Kaynak:** test-plan LG-05, LG-06, CC-02.

### ✅ C-04  FE-C-03, 10, 22 (ekran testleri)
- **Ne bu?** Ekranların kullanıcı gözüyle testleri.
- **Senaryo:**
  - FE-C-03: giriş yapan rolün görünen adı sağ üstte.
  - FE-C-10: yazarken her tuşta istek gitmez, eski cevap yeniyi ezmez (`a81a292` düzeltmesinin regresyon testi).
  - FE-C-22: kayıt listesinde başlığa tıklayınca sıralama, çift tıklayınca açma.
- **Şu an ne oluyor?** Özellikler çalışıyor, bu üçünün otomatik testi yazılmamış. FE-C-01 / 02 (`LoginPage.test.tsx`) ve FE-C-23 (`RecordFormPage.test.tsx`'teki 200 dersli test; CI'da 30 sn süre, `0e404f7`) yazıldı; test planında ⬜ kalmışlar (C-11).
- **Ne yapılması gerekiyor:** Vitest / Testing Library ile yazılır.
- **Kimin işi:** Test / deneme.
- **Kaynak:** test-plan FE-C-03, 10, 22; roadmap 4.2 notu (FE-C-28…30).

### C-05  E2E-01, 02, 04, 05, 06, 09 (uçtan uca testler)
- **Ne bu?** Tarayıcıda baştan sona kullanıcı akışları (Playwright; test sitesine karşı `npm run e2e`).
- **Senaryo:**
  - E2E-01: dört rolün ilk girişi, şifre belirleme, görünen ad değiştirme.
  - E2E-02: aktif yıl, üç planın Excel'i ve içerik belgelerinin yüklenmesi.
  - E2E-04: ana akıştaki kaydı açıp not değiştirip kaydetme (durum "Değiştiriliyor").
  - E2E-05: iptal, "İptal edilenleri göster", geri al (iptal kısmı var; geri al ekran testinde).
  - E2E-06: transkript ve içerik belgesi yükleyip "Belgede bul".
  - E2E-09: çıkış yapıp geri tuşuna basınca korumalı sayfa açılmaması.
- **Şu an ne oluyor?** Sadece ana akış (E2E-03) ve E2E-05'in iptal kısmı otomatik. Ayrıca ekrandaki "Yükle" düğmesi uçtan uca denemede dosya seçme penceresi otomatik açılamadığı için denenemedi (C-09).
- **Ne yapılması gerekiyor:** Playwright testleri yazılır. E2E test sitesine karşı çalışır, gerçek siteye karşı çalıştırılamaz ve CI'da çalışmaz.
- **Kimin işi:** Test / deneme.
- **Kaynak:** test-plan bölüm 10 (E2E-01, 02, 04, 05, 06, 09); test-raporu bölüm 5; calisma-sureci "Sıradaki işler 2".
- **9 Aralık:** E2E-04, E2E-05 (geri al), E2E-06 ve E2E-09 yazıldı (`frontend/e2e/record-edit.spec.ts`, `documents-session.spec.ts`); her test kendi kaydını açar. Test sitesinde parolayla henüz çalıştırılmadı: kullanıcı test sitesi açıkken `frontend` klasöründe `$env:E2E_PASSWORD` verip `npx playwright test` çalıştırır. E2E-01 (şifre sıfırlama) ve E2E-02 (plan yükleme) test verisini değiştirdiği için yazılmadı.

### ✅ C-06  NF-01…NF-06 (hız ve ölçek testleri), R10, B12
- **Ne bu?** Büyük kayıtta hız ve yük.
- **Senaryo:** 200 dersli kayıtta canlı hesap 300 ms altında mı (NF-01); 30 MB'lık PDF yüklenip "Belgede bul" 10 sn altında mı (NF-03); 1000 satırlık Excel 5 sn altında mı (NF-04); 1000 kayıtlı listede liste 1 sn altında mı (NF-05; `statusCounts` bütün kayıtları belleğe alıyor, B12); kayıt açılırken SQL sayısı ders sayısıyla artıyor mu (NF-06).
- **Şu an ne oluyor?** 200 dersli kayıttaki kilitlenme elle ölçülüp düzeltildi; sistematik ölçüm yok. 4 kullanıcılı sistemde yük testi gerekmiyor (test planı).
- **Ne yapılması gerekiyor:** ölçümler yazılır / elle alınır; sonuç sunumda "hızlı çalışıyor" iddiası için kanıt olur.
- **Kimin işi:** Test / deneme.
- **Kaynak:** test-plan NF-01…06, R10, B12; test-raporu bölüm 5.
- **9 Aralık:** B12 düzeldi (`12366d5`, sayım artık veritabanında). Ölçümler `PerformanceTest` ile yazıldı, hepsi hedefin altında: canlı hesap (200 ders, 100 satır) 30 ms; 500 sayfalık içerik PDF'inde yükleme + "Belgede bul" 1,8 sn; 1000 satırlık Excel 1,1 sn; 1000 kayıtta liste ~50 ms, durum sayımı ~5 ms; kayıt açılırken SQL sayısı 5 derste 9, 100 derste 13 (ders başına sorgu yok). Not: sayfa başına ~100 KB yazı sıkıştırılmış 29 MB'lık yapay PDF'te okuma ~47 sn sürdü; gerçek belgelerde bu yoğunluk yok. NF-02 (yazarken tuş gecikmesi) ölçülmedi; FE-C-10 testi ve 200 dersli kayıttaki düzeltme var.

### C-07  PT1-14 / PT1-15 (küçük birim testler)
- **Ne bu?** Tek tek küçük testler.
- **Senaryo:** PT1-14 / PT1-15: not girdisinin uç durumları; beklenen sonuç A-06'daki karara bağlı.
- **Şu an ne oluyor?** Karar gelmeden test yazılamaz. Daha önce bu maddede olan TC-14 (`100•••••146` maskesi: `TcNoTest`, `RecordApiTest`) ve LEN-10 (görünen ad 200 kabul / 201 ret: `UserServiceTest`) yazıldı; test planında ⬜ kalmışlar (C-11).
- **Ne yapılması gerekiyor:** A-06 kararından sonra iki test yazılır.
- **Kimin işi:** Test / deneme.
- **Kaynak:** test-plan PT1-14, PT1-15.

### C-08  W-07 / W-08 (Word çıktısına gözle bakma) ve Word "golden file" testi
- **Ne bu?** Resmi belge olduğu için Word çıktısının görünümü elle kontrol edilmeli.
- **Senaryo:** Ad-soyadı 200 karakterlik bir kayıtta hücre taşıyor mu (W-08); 60 satırlık çıktı sayfaya düzgün taşıyor mu (W-07).
- **Şu an ne oluyor?** Test bilgisayarında Word / LibreOffice yok. Otomatik testler satır içeriğini kontrol ediyor ama görünümü kontrol edemiyor. "Golden file" (bir kez elle doğrulanıp saklanan örnek çıktının sonraki çıktılarla karşılaştırılması) önerilmiş, yapılmamış.
- **Ne yapılması gerekiyor:** Kullanıcı Word'de açıp bakar (W-08, 5.5 adımının kalanı: "Word çıktısı testleri ve ana akış E2E testi"); sonra isteğe bağlı golden file testi eklenir. Elle kontrol listesi: sayfa düzeni, yazı tipi, imza bloğu, "KARŞILIK SAYILACAK DERSLER" başlığı.
- **Kimin işi:** Kullanıcının işi (görsel bakış); golden file için Kod işi.
- **Kaynak:** test-plan W-07, W-08 ve bölüm 11 "Golden file testi"; roadmap 5.5; durum-raporu "Yapılmayanlar".

### ✅ C-09  Elle denenmeyenler
- **Ne bu?** Uçtan uca denemede ve sonrasında elle denenemeyen yerler.
- **Senaryo ve durum:**
  - Ekrandaki "Yükle" düğmesi: dosya seçme penceresi otomatik açılamadı; yükleme API ile yapıldı.
  - "Düzenlemeyi Aç": Word alınmış kaydı açıp değiştirme akışı bu denemede denenmedi (daha önce birim ve test sitesi denemeleri var).
  - A14: UP-21 (Excel'de kredi hücresinde yazı) ve LEN-15 (1000 satır) test sitesinde dosya yüklenerek denenmedi; birim testleri var.
  - A16: LEN-01…03 (ad-soyad 200, üniversite 200, fakülte / bölüm 300 karakter) test sitesinde denenmedi; birim testleri ve ekrandaki uyarı var.
- **Ne yapılması gerekiyor:** sırayla elle denenir; hata çıkarsa B grubuna eklenir. A14 ve A16 "isteğe bağlı".
- **9 Aralık, test sitesinde denendi; hepsi doğru çalıştı:**
  - "Yükle": düğme dosya seçme penceresini açıyor; seçilen `Elle deneme Ş.pdf` adı, boyutu, yükleyen ve saatle listeye geliyor ("Aç", "Değiştir" görünüyor).
  - "Düzenlemeyi Aç": Word'e aktarılmış kayıtta alanlar ve Kaydet kapalı. Onay penceresinde "İptal" kaydı kilitli bırakıyor; "Tamam" durumu "Değiştiriliyor" yapıyor ve alanları açıyor. Onay kutusuyla kaydedilip tekrar Word alınınca durum "Word'e aktarıldı"ya dönüyor, arşivde ikinci sürüm oluşuyor.
  - A14: kredi hücresinde "üç" olan Excel → "Excel 2. satır: Kredi sayı olmalı ("üç")."; 1001 ders satırlı Excel → "Excel en fazla 1000 ders satırı içerebilir."; plan sayısı değişmedi. 1000 satırın kabulü test veritabanında kalıcı plan bırakacağı için elle denenmedi (birim testi ve C-06 hız testi var).
  - A16: ad-soyad 200 karakterde uyarı yok, 201'de "En fazla 200 karakter olabilir"; üniversite 201'de aynı uyarı; fakülte / bölüm 301'de "En fazla 300 karakter olabilir". Form kaydedilmedi.
  - Test verisinde iz: kayıt 12'ye bir deneme transkripti yüklendi, kayıt 15'in Word arşivinde ikinci sürüm var.
- **Kimin işi:** Test / deneme (kullanıcının gözüyle).
- **Kaynak:** calisma-sureci "Denenmeyenler"; roadmap A14, A16.

### C-10  Hiç yapılmamış test türleri
- **Ne bu?** Test planının "araçlar" bölümünde ⬜ kalan türler.
- **Liste:**
  - Erişilebilirlik taraması (axe-core): etiketsiz kutu, düşük kontrast; sadece klavyeyle form doldurma; 1366×768'de karşılaştırma ekranı.
  - Property-based test (rastgele girdiyle kural testi).
  - Kalıcı kapsam ölçümü (JaCoCo): şu an elle komutla ölçülüyor, `pom.xml`'de kalıcı değil; mutation testi (PIT) `pit` profiliyle elle çalışıyor, CI'da çalışmıyor.
  - Kullanılabilirlik testi (12.3): bir komisyon üyesinin gerçek (karartılmış) bir transkriptle formu kendisinin doldurması; sonuç `raporlar/` altına.
  - Güvenilirlik (12.2): veritabanı kapalıyken açılış, Docker yeniden başlayınca veri kalıyor mu (yedek / geri yükleme denendi).
  - Kabul testleri (14): istek listesindeki her madde için Given / When / Then yazılıp isteğin sahibiyle doğrulanması (AC-01…07 yazılı; geri kalan istekler için yok).
  - Playwright'ın CI'da çalışması (açık site gerektirdiği için şimdilik yok).
- **Kimin işi:** Test / deneme. Kullanılabilirlik ve kabul testleri komisyon üyesi gerektirir (kullanıcı organize eder).
- **Kaynak:** test-plan bölüm 3 (araç tablosu), 12.2–12.4, 14, 15; roadmap bölüm 6 ("Sonra"); test-kalite-analizi bölüm 12.

### ✅ C-11  Test planındaki eskimiş satırlar
- **Ne bu?** Bazı satırlar yapılmış bir işi hâlâ açık gösteriyor; sayılar yanlış okunabilir.
- **Liste:** PR'dan gelen testlerin kapsadığı satırlar: ST-01…ST-14 (ST-12 hariç), FE-C-01, FE-C-02, FE-C-23, TC-01…TC-14, API-02, 03, 05, 06, 14, 16, 17, 18, SEC-01; KU-05 (⚠️) ve LEN-10 (⬜): 8 Aralık düzeltmesiyle geçiyor; plan numarası olmayan yeni ekran testleri için satır açılması ya da "ek testler" notu; bölüm C'nin başındaki sayım (38 ⬜ / 14 ❓) bu güncellemeden sonra yeniden sayılır; NM-06 / B7 (❗ ama Roma rakamı I–X kodda var); UP-03, UP-04 (SEC-10 testleriyle kapsanıyor); YR-01…YR-04 ("plan ve kayıt yılı ⬜" ama A6 testleri 2 Aralık'ta yazıldı); KU-27 (⚠️ A8; A8 4.1'de kapandı); bölüm 3 araç tablosunda Testcontainers / Coverage / Mutation ⬜ (Testcontainers yapıldı, JaCoCo ve PIT elle çalışıyor); bölüm 1 "Mevcut durum" (28 Kasım sayıları); `durum-raporu.md`'de A5, A12 hâlâ açık yazıyor ve "V20–V26" yazıyor (doğrusu V20–V28); `roadmap.md` adım 1.4 "S9'u bekliyor"; `test-kalite-analizi.md` bölüm 10 "Hiçbiri yapılmadı" (sekizi de yapıldı); `docs/word-cikti/sablon-rehberi.md` bölüm 8 "kayıt türü satırı nasıl doldurulacak" (kaydın kendi türü yazılıyor, 1.5'te yapıldı).
- **Ne yapılması gerekiyor:** belgeler güncellenir (haftalık rapor güncellemesiyle birlikte).
- **Kimin işi:** Kod işi (belge) — onay gerekmez, ama sayılar dosyadan okunarak yazılır (çalışma kuralı). Teslimden önce yapılmalı: sunumda gösterilecek test sayıları bu satırlardan gelir.
- **Kaynak:** ilgili dosyalar; calisma-sureci bölüm 3 "Belge yükü hafif tutulur".

### ✅ C-12  Kalan iki küçük test açığı (UP-10, UP-13)
- **Ne bu?** 9 Aralık'ta belge yükleme testleri yazıldı; iki satır kısmen kaldı (🟡).
- **Senaryo:**
  - Sekreter 35 MB'lık bir PDF yüklüyor. Gerçek sunucu isteği 31 MB'ta kesmeli ve "Dosya en fazla 30 MB olabilir." demeli (UP-10). Testte sadece mesajın 400'e çevrilmesi sınanabildi; test aracı (MockMvc) sunucunun boyut sınırını uygulamıyor.
  - `İçerik Belgesi Ğ.pdf` yükleniyor, sonra indiriliyor. İndirilen dosyanın adı bozulmamalı (UP-13). Saklanan adın bozulmadığı sınandı; indirme başlığındaki ad sadece Word indirmesinde sınanıyor.
- **Ne yapılması gerekiyor:** UP-10 test sitesinde bir kez elle denenir (35 MB'lık dosya); UP-13 için belge indirme uç noktasına bir API testi yazılır.
- **Kimin işi:** Test / deneme (karar gerekmez).
- **Kaynak:** test-plan UP-10, UP-13.
- **9 Aralık, ikisi de yapıldı:** UP-13 için `RecordApiTest.downloadedDocumentKeepsTurkishFileName` yazıldı (geçiyor). UP-10 test sitesinde denendi: 30,5 MB doğru mesajı alıyor, 35 MB'ta ekranda yanlış mesaj çıkıyor; bulgu B-09'a yazıldı.

---

# D) İstek listesinde olup henüz yapılmayanlar

"İstek listesi" iki şey demektir: 28 Kasım istekleri (`docs/change-requests-2026-11-28.md`) ve yerel bilgisayardaki
bitirme projesi istek listesi. 28 Kasım isteklerinin tamamı yapıldı ya da karar kaydıyla değiştirildi (D-13);
sadece Excel / PDF birleşik yükleme (D-06) açık. Aşağıda yerel istek listesinden ve mevzuat özetinden gelen, projede
karşılığı bulunmayan ya da kısmen olan işler var. Kodda `backend/src` ve `frontend/src` içinde arandı.

### D-01  İçerik arşivi (üniversite / bölüm / yıl bazında, 4–5 yıl)
- **Ne bu?** Karşı üniversitelerin ders içeriklerinin üniversite ve bölüm bazında, yıl yıl sürümlenerek en az 4–5 yıl saklanması. İstek listesi bunu hukuki sebeple zorunlu olarak yazıyor.
- **Senaryo (örnek):** Bir yıl X Üniversitesi'nin "Veri Tabanı" içeriği kabul edildi; ertesi yıl aynı ders için içerik değişmişse sayılmaması savunulabilir ama içeriğin eski hali kayıtlı değilse komisyon "neye göre sayıldı?" sorusuna cevap veremez. Öğrenci okul başladıktan sonra dilekçeyle itiraz eder.
- **Şu an ne oluyor?** Her kayıtta transkript ve ders içerik belgesi saklanıyor (V13); karşı dersin konuları kayda kopya olarak giriyor; Word çıktıları arşivleniyor (V18). Üniversite + bölüm + yıl bazında ortak bir içerik arşivi ya da sürüm kaydı kodda bulunamadı.
- **Ne yapılması gerekiyor:** arşiv için veri modeli (üniversite, bölüm, ders, yıl, içerik) ve bir "arşive ekle / ara" akışı tasarlanır. Kapsamı (teslim için asgari ne olacağı) belgelerde yazmıyor; roadmap T1 notunda "zaten zorunlu" deniyor.
- **Kimin işi:** Kullanıcının kararı (kapsam) + Kod işi: onay bekliyor.
- **Kaynak:** istek listesi bölüm 8; roadmap bölüm 7 T1 notu; mevzuat özeti soru 12.

### D-02  Satır başına otomatik neden ve elle not alanı
- **Ne bu?** Her eşleşme satırında "neden sayıldı / sayılmadı" bilgisi: sistemin otomatik nedeni ("kredi tutmuyor", "AKTS tutmuyor") ve komisyonun yazdığı elle not ("içeriği yeterli görmedim").
- **Senaryo:** Kayıt 13'te bir satır kırmızı ve sayılmadı. İki ay sonra öğrenci "dersim niye sayılmadı?" diye dilekçe veriyor; 30 dosya inceleyen komisyon üyesi sebebi hatırlamıyor.
- **Şu an ne oluyor?** Otomatik uyarılar ekranda görünür (kredi uyumsuz, kural 1 nedeni "FZK151 Physics 1 İngilizce olduğu için önerilmedi", kural 5b) ama satır notu olarak kaydedilmez; `intibak_match` tablosunda not alanı yok. Elle not alanı yok.
- **Ne yapılması gerekiyor:** migration (not sütunu), ekranda not kutusu, Word'e girip girmeyeceği kararı (Word formu değiştirilemez; muhtemelen girmez). Önce karar: sadece elle not mu, otomatik neden de saklansın mı.
- **Kimin işi:** Kullanıcının kararı, sonra Kod işi (onay bekliyor).
- **Kaynak:** istek listesi bölüm 7.

### D-03  Birden çok transkript / iki kaydın kredisini toplayıp sınıf bulma
- **Ne bu?** İki üniversite atlayarak gelen öğrencinin her önceki üniversitesi ayrı kayıt olarak girilir ve her kaydın ayrı Word'ü olur. Karar: bu durumlarda iki kaydın sayılan kredileri toplanarak yerleşim (sınıf) bulunacak.
- **Senaryo:** Öğrenci A Üniversitesi'nden B'ye, B'den Yalova'ya geldi. İki kaydın sayılan kredileri 20 ve 18; ayrı ayrı 1. sınıf çıkıyor, toplam 38 yani 2. sınıf. Bu toplama bugün sistemde yok.
- **Şu an ne oluyor?** Her kayıt yerleşimi kendi kredisiyle önerir; komisyon elle değiştirir. Kayıt başına bir transkript ve bir içerik belgesi saklanıyor (`DocumentKind`: TRANSCRIPT, CONTENT).
- **Ne yapılması gerekiyor / karar:** "karar verildi, nasıl yapılacağı belli değil". Seçenekler: (a) ayrı bir sayfa; (b) kayıt formunda diğer kayıtların toplamını gösteren bir satır; (c) şimdiki hâliyle kalır (komisyon elle seçer). S15 (A-01) cevabıyla da bağlantılı, çünkü sınıf hesabı değişebilir.
- **Kimin işi:** Kullanıcının kararı.
- **Kaynak:** eslestirme-kurallari "Bir öğrencinin birden çok kaydı"; istek listesi bölüm 3.

### D-04  Sabit eşleşme listesi (Matematik 1 → Kalkülüs 1 gibi)
- **Ne bu?** İsimden doğrudan eşleştirilecek dersler için önceden hazırlanmış bir liste (istek listesinde örnek: Matematik 1 → Kalkülüs 1, Mantık, Ayrık Matematik, Olasılık-İstatistik, Mikroişlemci, Veri Tabanı).
- **Senaryo:** Gelen "Matematik 1" dersi, içerik bakmadan Yalova'daki "Kalkülüs 1"e önerilsin.
- **Şu an ne oluyor?** Kural 3 (Türk Dili, Atatürk) ve kural 4 (ad aynı) var; eş anlamlı sözlük (S19) ve isme göre öneri (puan 45 üstü) var; ama sabit eşleşme listesi yok.
- **Karar / seçenekler:** listeyi kim hazırlayacak (istek listesinde "birlikte çıkarılacak"); listedeki derslere içerik şartı uygulanacak mı (açık soru). (a) liste hazırlanıp bir Ayarlar sayfasına ya da sözlüğe konur; (b) mevcut eş anlamlı sözlük (A-10) yeterli sayılır.
- **Kimin işi:** Kullanıcının kararı.
- **Kaynak:** istek listesi bölüm 5a ve 12.

### D-05  Ders türüne göre içerik eşiği (~%50 / ~%80)
- **Ne bu?** İstek listesinde temel dersler için ~%50, teknik seçmeliler için ~%80 içerik benzerliği eşiği geçiyor.
- **Senaryo:** İçerik karşılaştırmasında karşılanan konu yüzdesi %60 çıkarsa "Mantık" dersi sayılsın, "Teknik Seçmeli" sayılmasın.
- **Şu an ne oluyor?** Karar kaydı var (23 Kasım): sabit eşik yok; sistem yüzdeyi gösterir, kabul kararını komisyon verir. Mevzuat özetindeki %75 (Senato 5/ğ) da uygulanmıyor ("Uygulanmayan öneriler" 3).
- **Karar / seçenekler:** (a) karar kaydı sürer; (b) tür bazlı uyarı eşiği eklenir (kırmızı / sarı; yine engel değil). Kesin değerler "deneyerek belirlenecek" deniyor.
- **Kimin işi:** Kullanıcının kararı.
- **Kaynak:** istek listesi bölüm 5d ve 12; eslestirme-kurallari kural 5 ve "Uygulanmayan öneriler 3"; mevzuat özeti 7.2, 7.6.

### D-06  PDF ders planı okuyucusu (roadmap A11)
- **Ne bu?** İstekte "Excel ve PDF tek düğmeden yüklensin" yazıyordu.
- **Senaryo:** Sekreter bölümün PDF öğretim planını yükler; sistem dersleri okuyup plana ekler.
- **Şu an ne oluyor?** Ders planı sadece Excel okuyor; düğme "Excel'den İçeri Aktar". PDF içerik belgesi (ders konuları) ise okunuyor; bu ayrı bir iş.
- **Ne yapılması gerekiyor:** PDF plan örneği gelince okuyucu yazılıp aynı pencereye eklenir. Örnek yoksa yapılamaz.
- **Kimin işi:** Kod işi; önce kullanıcı PDF örneği sağlar.
- **Kaynak:** roadmap A11; change-requests bölüm 3.

### D-07  İçerik kaynağı göstergesi, web'den çekme, eminlik yüzdesi
- **Ne bu?** İstek listesinde her eşleşme için "PDF'te bulundu, %70 eminim / Webten bulundu / Bulunamadı" göstergesi isteniyor; içerik PDF'te yoksa sistemin karşı okulun web sitesinden çekmeye çalışması ve bulamazsa açıkça söylemesi.
- **Senaryo:** Öğrenci içerik belgesi getirmedi; sistem üniversitenin bilgi paketi sayfasına bakar, bulursa "webten bulundu" der.
- **Şu an ne oluyor?** İçerik belgeden okunur ya da elle yazılır; Yalova dersinin içeriği yoksa kural 5b kırmızı ünlem verir. Eminlik yüzdesi (yapay zekâ gerektirir) ve web'den çekme yok.
- **Ne yapılması gerekiyor:** web'den çekme ve eminlik yüzdesi yerel model (G-02) sonrası düşünülür. Dışarıya öğrenci verisi gönderilmez; sadece kamuya açık ders sayfası okunur (bu ayrım belgelerde açıkça yazmıyor).
- **Kimin işi:** Kullanıcının kararı (kapsam); Tez dönemi.
- **Kaynak:** istek listesi bölüm 6, 7; roadmap bölüm 7.

### D-08  Başvurabilirlik (taban puan) kontrolü
- **Ne bu?** İstek listesinde öğrencinin yerleştiği yıldaki üniversite puanının ÖSYM taban puanlarıyla karşılaştırılması geçiyor.
- **Şu an ne oluyor?** Yok. Projede hiçbir karar ya da plan kaydı bulunamadı. Mevzuat özeti yatay geçiş kabul koşullarını (taban puan dahil) kapsam dışı sayıyor.
- **Karar / seçenekler:** (a) kapsam dışı bırakılır (mevzuat özetiyle uyumlu); (b) tez dönemi ek özelliği olarak düşünülür (ÖSYM PDF tablolarını bir kerelik veriyle yükleme gerekir).
- **Kimin işi:** Kullanıcının kararı.
- **Kaynak:** istek listesi bölüm 5g; mevzuat özeti 20. bölüm.

### D-09  Süreç görüşmesi, gerçek örnek belgeler, öğrenci dahil mi, eksik mevzuat belgeleri
- **Ne bu?** İstek listesinin "hemen yapılacaklar" ve "açık konular" bölümünden belgelerde karşılığı yazmayan maddeler.
- **Liste:**
  - Bölüm yetkilileriyle süreç görüşmesi (başvuru platformu var mı, belgeler nasıl geliyor, dosyalar nasıl dağıtılıyor): yapıldığına dair belgelerde kayıt yok.
  - Gerçek örnek belgeler (sorunlu ve karmaşık dosyalar, farklı geçiş türleri): projede iki uydurma transkript (27 ve 14 ders) ve test PDF'leri var; gerçek, karartılmamış belgeler KVKK nedeniyle (gerçek öğrenci verisi dış servislere gitmez, test verisi uydurmadır) kullanılmıyor. Bu iki çizginin nasıl bağdaşacağı belgelerde yazmıyor.
  - Öğrenci sisteme dahil olacak mı? Belgelerde karar yok; şimdilik 4 rol var, öğrenci rolü yok.
  - Mevzuat özetindeki "bulunacak belgeler": dikey geçiş yönetmeliği (2002), Üniversite Yönetim Kurulu'nun en az geçme notu kararı, ÜSD (üniversite seçmeli) listesi, anonimleştirilmiş örnek transkriptler.
- **Kimin işi:** Kullanıcının işi.
- **Kaynak:** istek listesi bölüm 1, 12; mevzuat özeti 23. bölüm; calisma-sureci bölüm 3 (KVKK).

### D-10  Mevzuat özetinde önerilip projede karşılığı olmayanlar
- **Ne bu?** Mevzuat özeti birçok ek özellik öneriyor. Projede hiçbir belgede bunların yapılacağına dair karar yok.
- **Liste:**
  - Kurul onayı adımı, süreler (başvuru 15 gün, komisyon 1 hafta, itiraz 3 iş günü) ve önerilen durum akışı (TASLAK … KESİNLEŞTİ); projede kayıt durumları farklı (oluşturuluyor / değiştiriliyor / Word'e aktarıldı / iptal).
  - Fark ders listesi ve AKTS açığı satırı ("teknik seçmeli havuzundan X AKTS daha alınmalı"); intibak sonrası AKTS yükü bilgisi (AGNO'ya göre 42 / 45 / sınırsız).
  - Ek doğrulama uyarıları: kaynak başarı durumu "Kaldı" iken harf eşiği geçiyorsa uyarı; Türkçe / İngilizce dışı ders için noter onaylı çeviri yoksa uyarı (5/e); plandaki her yılın AKTS toplamı 60 ve toplam 240 olmalı (admin veri girişi doğrulaması; 2025-2026 planı elle 240'a doğrulandı ama otomatik kontrol yok); not tablosunda olmayan sistem için "manuel dönüşüm gerekli" uyarısı.
  - "Ortalamaya girer mi" alanı (staj, bitirme gibi BL / BZ'li dersler).
  - Ders kodu ve dönemin, kaynak not sistemi ile harf çiftinin EK-1'de var olup olmadığının doğrulanması.
- **Karar:** hangilerinin yapılacağı kullanıcının kararı; öncelik düşüktür (mevzuat özeti kendisi çoğunu "Later / extras" sayıyor).
- **Kimin işi:** Kullanıcının kararı.
- **Kaynak:** mevzuat özeti 4.3, 4.2, 9.5, 9.8, 12, 18. bölümler.

### D-11  Ders adı üzerinde hızlı içerik penceresi
- **Ne bu?** İstek listesi: ders adına gelince / tıklayınca / sağ tıklayınca karşı dersin ve Yalova dersinin içeriği hızlıca görünsün.
- **Şu an ne oluyor?** İçerik karşılaştırma paneli satırdaki simgeyle açılıyor (kapalı başlar, ad farklıysa simge turuncu). Hover / sağ tık açılır penceresi yok; panel mi pop-up mı olması gerektiği belgelerde yazmıyor.
- **Karar:** mevcut panel yeterli sayılır ya da hover penceresi eklenir (görünüm işi).
- **Kimin işi:** Kullanıcının kararı.
- **Kaynak:** istek listesi bölüm 7; eslestirme-kurallari A5 ("içerik karşılaştırma simgesi").

### D-12  Girilen nota göre PT tablosu önerisi
- **Ne bu?** Not kutusuna "87" yazılınca PT1, "A-" yazılınca PT2, "B1" yazılınca PT3 önerilmesi.
- **Şu an ne oluyor?** Uygulanmıyor; kural belgesinde "Uygulanmayan öneriler 5": onaylanırsa eklenir.
- **Karar:** (a) eklenir (sekreter tabloyu elle seçmez); (b) elle seçim kalır.
- **Kimin işi:** Kullanıcının kararı.
- **Kaynak:** eslestirme-kurallari "Uygulanmayan öneriler 5".

### D-13  İsteklerden farklı verilmiş kararlar (bilgi)
Aşağıdakiler 28 Kasım isteklerinden bilinçli olarak farklı yapıldı; bu belgede "açık" sayılmaz ama bilinsin:

| İstek | Verilen karar |
|---|---|
| Ayarlar'da 5. sekme "Üniversite / Fakülte Ayarları", listede olmayan kayıt eklenebilir | Kullanıcı kararıyla sekme ve elle ekleme yok; liste sadece YÖK'ten gelir, formda yazılan ad listede yoksa olduğu gibi kabul edilir |
| Uyumsuz dersin eşleşmesine izin verilmez | S2: engellenmez, satır kırmızı olur, karar komisyonda |
| Aynı planda aynı kod ikinci kez girilemez | S9: uyarı verilir, kayıt engellenmez |
| Onay tiki elle girişte varsayılan işaretli | 5 Aralık: tik hiçbir zaman kendiliğinden işaretlenmez |
| İngilizce hazırlık alanı kalksın | Yapıldı (veritabanı kolonları kaldı, A-21) |

- **Kimin işi:** Bilgi; karar kullanıcıda, yeniden açmak isterse ilgili madde açılır.
- **Kaynak:** change-requests; roadmap S2, S9, 1.6, 3.3.

---

# E) Asıl siteye geçiş (5173 / 8080 / `intibak_sistemi`)

Bu ayrı bir iştir ve sadece kullanıcının açık onayıyla yapılır. Asıl site şu an `feature/icerik-karsilastirma` dalında ve
Flyway **V19**'dadır; testi geçen kod `feature/requirements-update` dalında ve test veritabanı **V28**'dedir.
**Asıl veritabanına yazma, silme ve migration yalnızca bu geçişte ve yedekten sonra yapılır; o zamana kadar asıl
veritabanında sadece okuma yapılır.** Playwright testi gerçek siteye karşı çalıştırılamaz.

### E-01 … E-07  Kontrol listesi (sırayla)
- **Ne bu?** İki sitenin birleştirilmesi.
- **Senaryo:** Komisyon sekreteri asıl sitede çalışırken yeni dalın özellikleri (Kayıt Türleri sayfası, yeni eşleştirme ekranı, Word kilidi) gelir; eski kayıtlar bozulmamalı.
- **Şu an ne oluyor?** Bu liste henüz çalıştırılmadı. Belgelerde tek kontrol listesi olarak "yedek, birleştirme (V20–V28), BSM800'ü silmek, Mobil Uygulama içeriğini kopyalamak" yazıyor.
- **Kimin işi:** Asıl siteye geçiş (kullanıcı onayı şart).

| Sıra | İş | Ayrıntı |
|---|---|---|
| E-01 | **Önce yedek** | Asıl veritabanının `pg_dump -Fc` yedeği alınır (`docs/veritabani-baglanti.md` yedek komutu: `docker exec intibak-sistemi-postgres-1 pg_dump -U intibak_sistemi -d intibak_sistemi -Fc -f /tmp/yedek.dump`), dışarı kopyalanır, geçici bir veritabanına geri yüklenip satır sayıları karşılaştırılır (test veritabanında denendi, asıl veritabanında denenmedi). |
| E-02 | **Karar ve onay** | PR #1 kararı (A-26); push ve dal birleştirme için kullanıcının açık onayı; son CI yeşil mi kontrolü. |
| E-03 | **Migration'lar V20–V28** | Birleştirme sonrası asıl sunucu ilk açılışta Flyway ile V20–V28'i uygular. Bilinenler: V20 Word kilidi tablosu; V21 `transfer_type` (asıl veritabanındaki tek kayıt "Yatay geçiş" yeni türüne bağlanır, eski metin sütunu kalkar); V22 seçmeli türü (asılda kolon yok, V22'deki kuralla doldurulur); V23 kayıt sürümü; V24 TC 11 hane kısıtı (asıl veritabanındaki tek kayıt kurala uyuyor; geçiş öncesi yeniden `select` ile kontrol edilmeli); V25 üniversite listesi (YÖK); V26 plan ve not tablosu sürümü; V27 Yalova yarıyıl / saat anlık görüntüsü (eski kayıtlarda bu değerler boş; Word plandan okur); V28 "elle boşaltıldı" işareti. Uygulanmış migration değiştirilmez; hata olursa tek işlem olarak geri alınır, yedek yine de şart. |
| E-04 | **BSM800'ü silmek** | 2025-2026 planındaki 3. yarıyıl "Mobil Uygulama Geliştirme" (BSM800, EN, içeriksiz) kaynağı bilinmiyor; test veritabanından silindi. Asıl sitede Ayarlar > Ders Plan ve İçerikleri'nden silinecek (159 → 158 ders). Silmeden önce hiçbir kaydın kullanmadığı kontrol edilir. |
| E-05 | **Mobil Uygulama Geliştirme'ye BSM332 içeriği** | 2025-2026'da kodsuz ve içeriksiz duran gerçek ders "Mobil Uygulama Geliştirme"ye, eski planlardaki aynı dersin (BSM332) içeriği kopyalanır (test veritabanında yapıldı). |
| E-06 | **Geçiş sonrası kontrol** | Plan toplamları: 2025-2026'da 1–7. yarıyıl kredi / AKTS 18/28, 21/32, 23/31, 23/29, 21/29, 20/31, 17/30; 8. yarıyılda iki İME grubu birlikte 60 AKTS görünür; toplam 240 AKTS. Üç planın içerikli ders sayıları (85 / 87 / 80, BSM800 öncesi) karşılaştırılır. Aktif yıl tablosu (3. ve 4. sınıf için 2022-2023 planı) ve Kayıt Türleri sayfası açılıp bakılır. Kayıt listesi, tek kayıt, Word. |
| E-07 | **Geri dönüş planı** | Bir sorun olursa yedekten geri yükleme komutu (`pg_restore`) ve eski dalın yeniden açılması. Belgelerde geri dönüş adımları ayrıca yazılı değil; yedek belgesindeki geri yükleme yönergesi kullanılır. |

- **Kaynak:** calisma-sureci "Sıradaki işler 3", bölüm 2, bölüm 4 (2 Aralık BSM800 notları, 1.5, 1.6); durum-raporu "Sıradaki işler 3" (orada "V20–V26" yazıyor, eskidir); roadmap 0.2, 1.5, 1.6; `docs/veritabani-baglanti.md`.
- **Not:** Üretim ayarları (oturum çerezi `Secure`, kurum sunucusu) ayrı bir iştir (G-06).

---

# F) Teslim ve sunum hazırlığı

Teslim yaklaşık 28–30 Aralık 2026; ürün işi ek test ve belge çoğaltmanın önündedir (calisma-sureci "Kapsam notları").

### F-01  Danışmanla görüşülecek karar listesi
- **Ne bu?** A grubundaki kararların danışmana götürülmesi (calisma-sureci "Kullanıcının yapacakları").
- **Senaryo:** Kullanıcı görüşmeye A-01…A-23'ün tek sayfalık özetini götürür; cevap gelince ilgili maddeler "Kod işi"ne döner.
- **Şu an ne oluyor?** Liste bu belgede hazır; görüşme tarihi belgelerde yazmıyor.
- **Kimin işi:** Kullanıcının işi.
- **Kaynak:** calisma-sureci "Kullanıcının yapacakları".

### F-02  Word çıktısına gözle bakma (W-08)
- C-08 ile aynı iş; teslimden önce yapılmalı. **Kimin işi:** Kullanıcının işi. **Kaynak:** roadmap 5.5.

### F-03  Sunum günü hazırlığı
- **Ne bu?** Sunumda "şu sorguyu göster", "şu düğmenin rengini değiştir" denebilir (istek listesi: kod hakimiyeti).
- **Senaryo:** Sunumda canlı veritabanı gösterilecek; DBeaver bağlantısı salt okunur olmalı; sunum için veritabanı yedeği hazır olmalı.
- **Şu an ne oluyor?** `docs/sunum-rehberi.md` ve `docs/veritabani-baglanti.md` yazılı; DBeaver kuruldu ve denendi. Rehberdeki satır numaraları 1 Aralık'taki koda göre; kod değiştikçe kaymış olabilir.
- **Ne yapılması gerekiyor:** rehberdeki dosya ve satır adresleri son kodla karşılaştırılır; sunum günü yedeği alınır; sunum sorguları son şemayla (V28) denenir; hangi veritabanı (test mi, asıl mı) gösterileceği kullanıcıca belirlenir (belgelerde yazmıyor).
- **Kimin işi:** Test / deneme + kullanıcının kararı.
- **Kaynak:** roadmap 5.2, 5.4; istek listesi bölüm 11 ("çalışan uygulama").

### F-04  Belgelerin son hali
- **Ne bu?** `calisma-sureci.md`, `durum-raporu.md`, `test-raporu.md` ve test planı satırlarının son sayılarla güncellenmesi (C-11'deki eskimiş satırlar dahil).
- **Şu an ne oluyor?** Durum raporu ve test raporu haftada bir güncelleniyor; sonuncusu 8 Aralık.
- **Kimin işi:** Kod işi (belge).
- **Kaynak:** calisma-sureci bölüm 3.

### F-05  Teslimin içeriği ve lisans
- **Ne bu?** Teslim edilecekler (kod, çalışan site, rapor, sunum) ve lisans dosyası.
- **Şu an ne oluyor?** Teslimin tam içeriği belgelerde yazmıyor; sadece tarih (28–30 Aralık) ve "tez dönemi sonra" yazıyor. Lisans A-25'te.
- **Kimin işi:** Kullanıcının işi / kararı.
- **Kaynak:** calisma-sureci "Kapsam notları"; istek listesi bölüm 10, 11.

### F-06  Çıkış kriterleri ve son kontrol
- **Ne bu?** Test planı "dönem sonu demo için" şunları istiyor: yüksek riskli testler geçiyor, `MatchCalculator` dal kapsamı ≥ %90, açık "engel" seviyeli hata yok, ana akış E2E geçiyor, CI yeşil.
- **Şu an ne oluyor?** E2E ve CI yeşil; genel dal kapsamı backend %80,4 (1 Aralık ölçümü); `MatchCalculator` için ayrı dal kapsamı ölçümü belgelerde yazmıyor (mutation %98 var).
- **Ne yapılması gerekiyor:** son ölçüm alınır; teslim öncesi son CI ve son E2E bir kez daha çalıştırılır.
- **Kimin işi:** Test / deneme.
- **Kaynak:** test-plan 2.4; test-kalite-analizi.

---

# G) Tez dönemi (Ocak–Nisan 2027) ve sonrası

28–30 Aralık teslimine kadar bunların hiçbirine başlanmaz. Hiçbiri henüz karar değil. Yapay zekâ olacaksa sadece **yerel model** (Qwen / Ollama; makinedeki modeller qwen2.5vl:7b, deepseek-ocr, bge-m3; 8 GB VRAM) kullanılır, öğrenci verisi dışarı gitmez (KVKK). **Sıra:** önce elle giriş kusursuz olur (adım 1–5), sonra yerel yapay zekâ ile transkript okuma, en son çok fakülte. Yapay zekâ sadece okur ve önerir; hesabı mevcut kurallar yapar, kararı komisyon verir. Tez çalışan uygulamayı anlatır; "%70 doğruluk" gibi bir iddia beklenmiyor.

### G-01  T1 (emsal hafızası; en güçlü aday)
- **Ne bu?** Komisyonun onayladığı her eşleşme emsal olarak saklanır; aynı üniversiteden yeni öğrenci gelince öneri, benzerlik ile geçmiş emsallerin birleşimidir ("bu ders daha önce 4 kez FZK151'e sayıldı").
- **Senaryo:** X Üniversitesi'nden üçüncü öğrenci geliyor; sistem önceki iki öğrencideki kararları hatırlayıp öneriyi güçlendirir.
- **Şu an ne oluyor?** Yok. Emsal verisi birikmiyor (S21'in "elle boşaltıldı" işareti sadece kayıt içinde).
- **Ne yapılması gerekiyor:** emsal tablosu ve öneriye katma; gerçek emsal azsa ölçüm için örnek veri gerekir. D-01 (içerik arşivi) bunun altyapısı.
- **Kimin işi:** Kullanıcının kararı (danışmanla); Tez dönemi.
- **Kaynak:** roadmap T1; istek listesi bölüm 8 ("reddedilen eşleşmeden öğrenme", ileri düzey).

### G-02  T2 (yerel modelle transkript okuma)
- **Ne bu?** Yerel görsel dil modeli ya da OCR + yerel LLM transkriptten ders satırlarını (kod, ad, yarıyıl, kredi, AKTS, dil, not), öğrencinin üniversite bilgisini ve not tablosunu çıkarır; satırlar kaydedilmez, forma taslak olarak dolar; emin olunmayan alanlar işaretlenir.
- **Senaryo:** Kayıt 13 gibi 27 derslik transkript PDF'i yüklenince sekreter ders satırlarını elle yazmak yerine taslağı kontrol edip düzeltir.
- **Şu an ne oluyor?** Yok; PDF sadece saklanıp "Belgede bul" ile aranıyor. Ollama kapalıyken elle giriş çalışmaya devam etmeli (şart).
- **Ne yapılması gerekiyor:** elle giriş kusursuz olduktan sonra başlanır; tek başına tezin katkısı sayılmaz (uygulamanın parçası).
- **Kimin işi:** Kullanıcının kararı; Tez dönemi.
- **Kaynak:** roadmap bölüm 6 ve T2; README yol haritası ("Transcript reading with a locally hosted ..."); calisma-sureci "Kapsam notları".

### G-03  T3 (anlam benzerliğiyle eşleştirme)
- **Ne bu?** Ders adları ve içerikleri yerel çok dilli gömme modeliyle vektöre çevrilir ve Yalova planıyla karşılaştırılır; ilk birkaç aday önerilir, konu karşılaştırmasında konular önceden işaretlenir ve gerekçe cümlesi yazılır.
- **Senaryo:** "Mobile Application Development" gelince sözlükte "mobil–mobile" çifti olmasa da model bunu yakalar.
- **Şu an ne oluyor?** Veritabanında vektör kolonu yok; öneri ad / kod / kredi puanı ve eş anlamlı sözlükle yapılıyor.
- **Ne yapılması gerekiyor:** pgvector ve yeni migration (V29 ya da sonrası); kural tabanlı öneriyle karşılaştırma. Benzerlik eşiği kalibrasyonu için komisyonun geçmiş kararlarına erişim gerekir.
- **Kimin işi:** Kullanıcının kararı; Tez dönemi.
- **Kaynak:** roadmap T3; README ("Semantic content similarity (local embeddings + pgvector)"); test-plan bölüm 16 (bilinen ders çiftleri).

### G-04  T4 (güven skoru ve seçici inceleme)
- **Ne bu?** Okunan alanlar (not, kredi) ve eşleşme önerileri için güven skoru; düşük güvenli satırlar ekranda vurgulanır. Yüksek güvenli satır da kendiliğinden onaylanmaz; tik hiçbir zaman otomatik konmaz.
- **Senaryo:** Transkriptten okunan bir not "A1" mi "AA" mı emin değilse satır sarı vurgulanır.
- **Şu an ne oluyor?** Yok; yalnız kesik çerçeveli "isme göre öneri" işareti var.
- **Ne yapılması gerekiyor:** G-02 sonrası. İnceleme süresi / kaçırılan hata ölçümü gerçek kullanıcıyla deneme ister.
- **Kimin işi:** Kullanıcının kararı; Tez dönemi.
- **Kaynak:** roadmap T4; istek listesi bölüm 6.

### G-05  Tez dönemi için danışmana sorulacaklar
- **Liste (roadmap bölüm 7):** ana katkı T1 olabilir mi; doğruluk veya süre ölçümü teze eklensin mi; ölçüm için gerçek geçmiş komisyon kararlarına erişilebilir mi. Olası araştırma sorusu: okuma aşamasındaki hatalar eşleştirme önerilerini ne kadar bozuyor ve araya giren insan onayı bunu ne kadar düzeltiyor. İçerik karşılaştırma kısmının testi isteğe bağlı (istek listesi bölüm 11).
- **Kimin işi:** Kullanıcının kararı, danışman görüşmesinde. **Kaynak:** roadmap bölüm 7; istek listesi bölüm 11.

### G-06  Canlıya alma sertleştirmesi (README: "Deployment hardening")
- **Ne bu?** Üniversite sunucusunda, alt alan adıyla, iç ağda çalıştırma; API anahtarlarının korunması; belki kurumun kimlik doğrulaması (UBS); oturum çerezinin `Secure` olması.
- **Şu an ne oluyor?** Giriş denemesi sınırı yapıldı (SEC-02); çerez `HttpOnly` ve `SameSite=Lax`; `Secure` "canlı ortam ayarı" olarak not edilmiş (SEC-05). İstek listesinde "başta gerekmiyor, sonra" yazıyor; "proje sonunda çalışan hali gösterilecek". Kurum sunucusu ve kimlik doğrulama için karar yok.
- **Karar:** ne zaman ve nerede yayına alınacağı (belgelerde yazmıyor).
- **Kimin işi:** Kullanıcının kararı; Tez dönemi sonrası.
- **Kaynak:** README yol haritası; test-plan SEC-05; istek listesi bölüm 10.


### G-07  PR #1'deki tez dönemi işlerini ayrı dala almak
- **Ne bu?** PR'ın son commit'i (`aced3bc`) tez dönemine bırakılan işleri şimdiden yapmış: geçmiş kayıtlardan emsal önerisi (G-01 ile aynı fikir), komisyon için istatistik özeti, kapalı başlayan yerel model (Ollama) bağlantısı (G-02 / G-03 ile örtüşüyor).
- **Senaryo:** Ocak'ta tez dönemine başlanınca bu kod sıfırdan yazılmak yerine ayrı bir dala alınıp incelenir.
- **Şu an ne oluyor?** Hiçbiri alınmadı; PR açık ve silinmeyecek.
- **Ne yapılması gerekiyor:** teslimden sonra ayrı bir dal açılır, bu kısımlar oraya alınıp kurallara (KVKK, sadece yerel model, insan onayı) göre gözden geçirilir.
- **Kimin işi:** Kod işi, en son.
- **Kaynak:** PR #1 `aced3bc`; roadmap bölüm 7.

---

# H) En son

### H-01  Çok fakülte desteği
En sona bırakıldı, şimdilik planlanmıyor.

---

## 9. Önerilen sıra (8 Aralık → 30 Aralık)

Bu sıra bir öneridir; kararlar kullanıcınındır. İlke: teslimden önce çalışan siteyi, Word çıktısını ve karar bekleyen soruları sağlama almak; tez dönemi işlerine dokunmamak; asıl siteye geçişi son hafta yapmak.

**1. hafta (8–13 Aralık)**
- Danışmanla görüşme için karar listesini çıkarmak (F-01): önce Şart olanlar A-01, A-02, A-03, A-14, A-26; sonra A-04…A-13.
- B grubundaki onayları almak (B-01, B-07 Şart; diğerleri); küçük görünüm işleri B-03, B-04, B-05 (bir saatlik işler).
- Kullanıcı W-08 için Word'de bir çıktı açıp bakar (C-08).
- Asıl veritabanı yedeğini ve geri yükleme denemesini hazırlamak (E-01), henüz geçiş yapmadan.

**2. hafta (14–20 Aralık)**
- Gelen kararların koda yansıması (A-01, A-02, A-03; ardından A-04, A-05, A-09…A-13): her biri ayrı commit, testle birlikte.
- Gerekirse D-01 (içerik arşivi) ve D-02 (not alanı) için kapsam kararı; kapsam küçük tutulursa uygulama.
- Test planını PR testleriyle güncellemek (C-11), sonra eksik testler: C-01, C-03, C-04, C-05 (kısa olanlar); A-06 sonrası C-07.

**3. hafta (21–27 Aralık)**
- Son E2E ve CI kontrolü (F-06), belge güncellemeleri (F-04, C-11), sunum rehberinin satır adreslerinin yenilenmesi (F-03).
- Asıl siteye geçiş (E-01…E-07) kullanıcının onayıyla; geçişin ilk günü sunum günü olmamalı (arada bir gün boşluk).
- Lisans kararı varsa dosyanın eklenmesi (A-25).

**4. hafta (28–30 Aralık)**
- Teslim. Yeni özellik eklenmez; sadece son hata düzeltmeleri. Sunum provası (F-03).

**Tez dönemi (Ocak–Nisan 2027):** G-05'teki danışman görüşmesi sonrası G-01 (T1) ve G-02 (T2); ardından G-03, G-04; D-07, D-08, D-10; G-06 en sonda. H-01 hepsinden sonra.

---

## 10. Kaynak kontrol listesi

Her kaynak dosyadaki açık maddeler ve bu belgede nerede geçtikleri. "Bitti" olarak işaretlenenler bölüm 0'da.

| Kaynak | Açık madde sayısı | Belgede karşılığı |
|---|---|---|
| `docs/calisma-sureci.md` ("Sıradaki işler", "Karar bekleyenler", "Bulunanlar", "Denenmeyenler", "Kullanıcının yapacakları", bölüm 7) | Sıradaki işler 3; karar bekleyen 22 (S15, S1, boş not tablosu, S8, CB-06/07, PT1-05, tekrarlanan ders, NM-06 (bitti), NM-08…10, kayıt 11 Word, A17, ST-12, SEC-03, A7, A15, PR #1, S16, S17, S18, S19); bulunan 7; denenmeyen 3; kullanıcının yapacağı 3; bilinen sınır 1 | Sıradaki işler 1 → B-01…B-07; 2 → C-01…C-06; 3 → E. Karar bekleyenler → A-01…A-26. Bulunanlar → B-01…B-07. Denenmeyenler → C-05, C-08, C-09. Kullanıcının yapacağı → C-08, F-01, A-25. Bilinen sınır → B-08 |
| `docs/roadmap.md` | Açık kalanlar 7 (A7, A10, A11, A14, A15, A16, A17); açık sorular 8 (S1, S5, S8, S15, S16, S17, S18, S19); yarım adımlar 2 (1.3, 5.5); tez dönemi T1…T4; "Sonra" 3 | A7 → A-19; A10 → A-20; A11 → D-06; A14, A16 → C-09; A15 → A-21; A17 → A-15; S1 → A-02; S5 → A-24; S8 → A-03; S15 → A-01; S16 → A-11; S17 → A-12; S18 → A-13; S19 → A-10; 1.3 → A-03; 5.5 → C-08; T1…T4 → G-01…G-04; "Sonra" (transkript okuma, property-based, erişilebilirlik) → G-02, C-10 |
| `docs/durum-raporu.md` | "Yapılmayanlar" 3, cevap bekleyen 2, sonraya bırakılan 5, açık kalanlar 9 (A5 ve A12 bitti) | C-08, C-05, A-01, A-02, A-24, A-03, A-11…A-13, A-10, A-19…A-21, A-15, D-06, C-09; eskimiş satırlar → C-11, bölüm 0 |
| `docs/testing/test-plan.md` | ⬜ 38: TC-14, PT1-14, PT1-15, LEN-10, UP-03, 04, 05, 07, 08, 09, 10, 12, 13, 15, 18, 19, ST-01…06, 08, 09, 10, 13, 14, LG-05, LG-06, IT-08, CC-02, FE-C-01, 02, 03, 10, 22, 23, W-08. ❓ 15 (dosyanın kendi özeti 14 diyor; satır satır sayınca 15): PT1-05, PT1-14, PT1-15, PT2-05, NM-08, NM-09, NM-10, CB-06, CB-07, GT-09, GT-10, ST-12, IT-08, SEC-03, UP-19. ⚠️ / 🟡 5: KU-05, KU-08, KU-27, R9, R10. 🔶 2: E2E-05, W-07. ❗: NM-06 (bitti), NM-08, NM-09, GT-09. Durumu yazılmamış: E2E-01, 02, 04, 06, 09, NF-01…06. Hata listesi B1…B12: B7 (bitti), B8, B9, B10, B12 açık; B1…B6, B11 kapalı | C-01 (UP-*), C-03 (LG-05, LG-06, CC-02), C-04 (FE-C-03, 10, 22), C-05 (E2E-*), C-06 (NF-*, R10, B12), C-07 (PT1-14, PT1-15), C-08 (W-07, W-08). Yazılmış ama ⬜ kalanlar (TC-14, LEN-10, ST-*, FE-C-01, 02, 23) → C-11. Kararlar: A-04 (CB-06/07), A-05 (PT1-05, B9), A-06 (PT1-14, 15, PT2-05, GT-10), A-03 (GT-09, B10), A-09 (NM-08, 09, 10, B8), A-16 (ST-12), A-17 (SEC-03), A-18 (IT-08), A-19 (KU-08; KU-05 bitti), C-01 (UP-19), C-11 (KU-27, eskimiş satırlar). Çelişkiler: Ç2 → A-02, Ç7 → A-22 |
| `docs/testing/test-raporu.md` | Bölüm 5: karar bekleyen 6 grup (PT1-05, CB-06/07, NM-08/09/10, DP-09 ve FE-C-20 bitti, ST-12, SEC-03); bilinen risk 3 (SC-15, NM-06, SEC-02; üçü de bitti); yapılmayan test türleri 3 (E2E, non-functional, kapsam) | A-05, A-04, A-09, A-16, A-17; C-05, C-06, C-10 |
| `docs/change-requests-2026-11-28.md` | Kontrol edildi: açık kalan 1 (Excel ve PDF tek düğmeden, PDF yok); bilinçli farklı karar 5 | D-06; D-13; A-03 (BL, YT, M, YZ, BZ) |
| `docs/eslestirme-kurallari.md` | Teyit 3 (DGS, PT2 / PT3, DC / DD); uygulanmayan öneri 2 (kredi kuralı, PT önerisi) + eşik; birden çok kayıt toplama 1 | A-22, A-12, A-02, D-12, D-05, D-03 |
| `README.md` | Roadmap'te işaretsiz 3: transkript okuma, anlam benzerliği, deployment hardening | G-02, G-03, G-06 |
| İstek listesi (Downloads, bitirme projesi) | Açık maddeler: içerik arşivi, satır notu, birden çok transkript, sabit eşleşme listesi, tür bazlı eşik, içerik kaynağı göstergesi / web'den çekme, eminlik yüzdesi, taban puan, süreç görüşmesi, gerçek örnek belgeler, öğrenci dahil mi, deployment, çok fakülte, 5 açık konu | D-01…D-11, G-02, G-04, G-06, H-01 |
| Mevzuat özeti (Downloads) | 22. bölümde 13 soru + 5 "önceki liste" sorusu; 23. bölümde 4 belge; 4.3, 9.5, 9.8, 12, 18'de önerilen ek özellikler | A-23 (tablo: 13 sorunun hepsi), A-01, A-02, A-12, A-13, D-09, D-10 |

Önemli: "Bitti sayıldı" maddeleri (S20, S21, A5, A12, V27, Word silme, SEC-02, SC-15, S9, CI düzeltmeleri, NM-06 / Roma rakamı) bu belgede açık madde olarak yazılmadı; bölüm 0'da listelendi. İptal edilmiş bir madde belge dışında bırakıldı (kullanıcı talimatı).

### Kontrolde netleşenler ve hâlâ çıkarım olanlar
Bu belge yazıldıktan sonra kod, test dosyaları ve test veritabanıyla karşılaştırıldı.

1. **Netleşti:** A-14 (kayıt 11'in Yalova satırlarında yarıyıl veritabanında boş, Word plana düşüyor), A-19 / C-07
   (KU-05 ve LEN-10 8 Aralık'ta düzeldi), B-07 (havuz dersinin planda yarıyılı yok), C-02 ve C-04'ün bir kısmı (PR
   testleriyle yazıldı), test planı B5 (`733ec30` ile giderildi).
2. **Hâlâ çıkarım:** A-07 (tekrarlanan ders) ve A-08 (kayıt 12'de kredi 0) için seçenekler belgelerde yok; maddelerde
   "çıkarım" diye yazıldı. A-23 madde 5 (çoğa-bir ortalaması üst harfe yuvarlanıyor) kodda ve CB-03 testinde böyle,
   ama bir karar olarak kaydedilmemiş. E-03'te asıl veritabanındaki eski kayıt sayısı geçiş günü yeniden sayılmalı.
