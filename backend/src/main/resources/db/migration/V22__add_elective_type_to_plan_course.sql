-- Seçmeli havuzu dersleri iki sabit türe ayrılır: Teknik ve Sosyal (28 Kasım değişiklik listesi, Ders planı listesi /
-- Seçmeli havuzu). Ders planı ekranında iki ayrı sekmede gösterilir.
-- Tür sadece havuz derslerinde (semester boş) olur; yarıyıl derslerinde (zorunlu dersler ve "BSM4XX Teknik Seçmeli
-- Ders" gibi yer tutucular) boştur.
ALTER TABLE plan_course
    ADD COLUMN elective_type VARCHAR(6) CHECK (elective_type IN ('TEKNIK', 'SOSYAL'));

-- Mevcut havuz dersleri grup adından doldurulur: adında "teknik" geçen havuz ("5-6. yarıyıl teknik seçmeli",
-- "7-8. yarıyıl teknik seçmeli") teknik, diğerleri ("sosyal seçmeli", 2025-2026 planındaki "üniversite seçmeli"; aynı
-- SSD dersleri) sosyal. Excel yüklenirken de aynı kural uygulanır (ElectiveType.of).
UPDATE plan_course
SET elective_type = CASE
        WHEN lower(group_name) LIKE '%teknik%' OR group_name LIKE '%TEKNİK%' THEN 'TEKNIK'
        ELSE 'SOSYAL'
    END
WHERE semester IS NULL;

-- Havuz dersinin türü olmalı, yarıyıl dersinin türü olmamalı. (Adı "..._elective_type_check" olamaz: PostgreSQL
-- yukarıdaki kolon CHECK'ine o adı kendisi veriyor.)
ALTER TABLE plan_course
    ADD CONSTRAINT plan_course_elective_type_place_check CHECK ((semester IS NULL) = (elective_type IS NOT NULL));
