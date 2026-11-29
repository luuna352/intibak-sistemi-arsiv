-- Kayıt (geçiş) türleri Ayarlar > Kayıt Türleri'nden eklenir ve düzenlenir (S11). Önceden kodda sabit bir listeydi
-- (YATAY, DGS, AF, YOS, OSYS) ve intibak_record.transfer_type sütununda CHECK kısıtıyla tutuluyordu.
--
-- class_rule: sınıf/dönem önerisinin nasıl yapıldığı.
--   BY_CREDIT = sayılan Yalova kredisine göre: 30'dan az 1. sınıf (1. dönem), 30-60 arası 2. sınıf (3. dönem),
--               60'tan fazla 3. sınıf (5. dönem)
--   FIXED     = kredi ne olursa olsun aynı sınıf/dönem (ör. DGS: 3. sınıf, 5. dönem); dönem o sınıfın dönemidir
-- Kayıtlarda kullanılan tür silinmez, pasif yapılır (active = false): yeni kayıtta seçilemez, eski kayıtta kalır.
CREATE TABLE transfer_type (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name              VARCHAR(100) NOT NULL,
    class_rule        VARCHAR(20)  NOT NULL CHECK (class_rule IN ('BY_CREDIT', 'FIXED')),
    fixed_class_level INT,
    fixed_semester    INT,
    active            BOOLEAN      NOT NULL DEFAULT TRUE,
    created_by_name   VARCHAR(200) NOT NULL,
    created_at        TIMESTAMPTZ  NOT NULL,
    updated_by_name   VARCHAR(200),
    updated_at        TIMESTAMPTZ,
    CONSTRAINT chk_transfer_type_class CHECK (
        (class_rule = 'BY_CREDIT' AND fixed_class_level IS NULL AND fixed_semester IS NULL)
        OR (class_rule = 'FIXED' AND fixed_class_level BETWEEN 1 AND 4
            AND fixed_semester IN (fixed_class_level * 2 - 1, fixed_class_level * 2)))
);

-- Aynı ad iki kez olmaz (büyük/küçük harf farkı sayılmaz; servis de Türkçe kurala göre denetler).
CREATE UNIQUE INDEX ux_transfer_type_name ON transfer_type (lower(name));

-- Eski sabit listenin aynısı, aynı sırada ve aynı adlarla. Sadece DGS sabit sınıflıdır (önceki kural).
INSERT INTO transfer_type (name, class_rule, fixed_class_level, fixed_semester, created_by_name, created_at) VALUES
    ('Yatay geçiş', 'BY_CREDIT', NULL, NULL, 'Sistem (hazır tür)', now()),
    ('Dikey geçiş (DGS)', 'FIXED', 3, 5, 'Sistem (hazır tür)', now()),
    ('Af', 'BY_CREDIT', NULL, NULL, 'Sistem (hazır tür)', now()),
    ('YÖS', 'BY_CREDIT', NULL, NULL, 'Sistem (hazır tür)', now()),
    ('ÖSYS', 'BY_CREDIT', NULL, NULL, 'Sistem (hazır tür)', now());

-- Kayıtlar türe kimlikle bağlanır; eski metin sütunu (ve CHECK kısıtı) kaldırılır.
ALTER TABLE intibak_record ADD COLUMN transfer_type_id BIGINT REFERENCES transfer_type (id);

UPDATE intibak_record r SET transfer_type_id = t.id
FROM transfer_type t
WHERE t.name = CASE r.transfer_type
    WHEN 'YATAY' THEN 'Yatay geçiş'
    WHEN 'DGS' THEN 'Dikey geçiş (DGS)'
    WHEN 'AF' THEN 'Af'
    WHEN 'YOS' THEN 'YÖS'
    WHEN 'OSYS' THEN 'ÖSYS' END;

ALTER TABLE intibak_record ALTER COLUMN transfer_type_id SET NOT NULL;
ALTER TABLE intibak_record DROP COLUMN transfer_type;

CREATE INDEX ix_intibak_record_transfer_type ON intibak_record (transfer_type_id);
