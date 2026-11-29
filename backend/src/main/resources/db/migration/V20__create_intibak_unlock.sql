-- Word kilidi: Word çıktısı alınmış kayıt kilitlidir (status = WORDE_AKTARILDI); değiştirmek için "Düzenlemeyi Aç"
-- ile açılır. Her açma burada iz bırakır: kimin (o anki görünen adı, fiş mantığı) ve ne zaman açtığı. Satırlar
-- silinmez ve değiştirilmez.
CREATE TABLE intibak_unlock (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    record_id        BIGINT       NOT NULL REFERENCES intibak_record (id),
    unlocked_by_name VARCHAR(200) NOT NULL,
    unlocked_at      TIMESTAMPTZ  NOT NULL
);

CREATE INDEX ix_intibak_unlock_record ON intibak_unlock (record_id);
