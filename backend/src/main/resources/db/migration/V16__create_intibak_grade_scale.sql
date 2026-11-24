-- Öğrencinin geldiği üniversitenin not tablosu (harf -> puan aralığı), kayda ait. Transkriptten okunur: şimdilik
-- komisyon elle girer, ileride yerel model doldurur; her zaman komisyon kontrol eder. Ayarlar'daki EK-1 tabloları
-- (grade_table) değişmez; bu tablo kayıtlar arasında paylaşılmaz (docs/eslestirme-kurallari.md "Not çevirme").
-- Çeviri: öğrencinin harfi -> buradaki aralığın üst sınırı (öğrenci lehine) -> seçilen PT tablosu -> Yalova harfi.
CREATE TABLE intibak_grade_scale (
    id        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    record_id BIGINT        NOT NULL REFERENCES intibak_record (id) ON DELETE CASCADE,
    -- Tablodaki sıra (0'dan), ekranda aynı sırayla görünsün.
    position  INT           NOT NULL,
    -- Karşı üniversitenin harf notu ("BB", "A-", "B1" ...).
    letter    VARCHAR(10)   NOT NULL,
    -- Puan aralığı. Alt sınır bilgi içindir (boş olabilir); hesapta üst sınır kullanılır.
    min_score NUMERIC(5, 2) CHECK (min_score >= 0),
    max_score NUMERIC(5, 2) NOT NULL CHECK (max_score >= 0),
    CHECK (min_score IS NULL OR min_score <= max_score)
);

CREATE INDEX idx_intibak_grade_scale_record ON intibak_grade_scale (record_id);
