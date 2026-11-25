-- Komisyonun onayladığı sonuç kayıtla birlikte saklanır. Önceden kayıt her açılışta o anki not tablosu ve kurallarla
-- yeniden hesaplanıyordu: Ayarlar'da tablo düzeltilince eski kaydın Yalova notu ve sınıfı da sessizce değişirdi.
-- Artık "Kaydet" anında ekranda görülen hesap buraya yazılır; kayıt açılınca ve Word'e aktarılınca bu değerler
-- kullanılır. Değerler bir sonraki "Kaydet"e kadar değişmez.

-- Eşleştirme satırının birleşik Yalova notu ve satırdaki Yalova derslerinin kredi toplamı (hesaplanamadıysa boş).
ALTER TABLE intibak_match ADD COLUMN yalova_grade VARCHAR(2)
    CHECK (yalova_grade IN ('AA', 'BA', 'BB', 'CB', 'CC', 'DC', 'DD', 'FD', 'FF', 'DZ'));
ALTER TABLE intibak_match ADD COLUMN yalova_credit NUMERIC(5, 1) CHECK (yalova_credit >= 0);

-- Karşı dersin notunun Yalova karşılığı (sadece karşı kurum derslerinde; çevrilemediyse boş).
ALTER TABLE intibak_match_course ADD COLUMN converted_grade VARCHAR(2)
    CHECK (converted_grade IN ('AA', 'BA', 'BB', 'CB', 'CC', 'DC', 'DD', 'FD', 'FF', 'DZ'));

-- Sistemin yerleşim önerisi: sayılan toplam kredi, önerilen sınıf/dönem ve gerekçe metni. Komisyonun kendi kararı
-- (placement_class_level / placement_semester, V8) ayrı durur. counted_credit boşsa kayıt V17'den önce kaydedilmiştir:
-- saklanmış sonuç yoktur, ekranda o anki kurallarla hesaplanan gösterilir (bir sonraki "Kaydet" sonucu saklar).
ALTER TABLE intibak_record ADD COLUMN counted_credit NUMERIC(6, 1) CHECK (counted_credit >= 0);
ALTER TABLE intibak_record ADD COLUMN suggested_class_level INT CHECK (suggested_class_level BETWEEN 1 AND 4);
ALTER TABLE intibak_record ADD COLUMN suggested_semester INT CHECK (suggested_semester BETWEEN 1 AND 8);
ALTER TABLE intibak_record ADD COLUMN placement_reason VARCHAR(300);
