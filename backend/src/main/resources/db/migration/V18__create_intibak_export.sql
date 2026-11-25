-- Word arşivi: her "Word'e aktar" ile üretilen dosya kayıtla birlikte saklanır. Böylece komisyonun imzaya gönderdiği
-- form sonradan da aynen indirilebilir; kayıt değiştirilip yeniden aktarılırsa eski çıktı silinmez, yeni sürüm eklenir.
-- Dosyalar sadece bu veritabanında durur (KVKK: dış servise gitmez).
CREATE TABLE intibak_export (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    record_id       BIGINT       NOT NULL REFERENCES intibak_record (id),
    -- Kaydın kaçıncı Word çıktısı (1, 2, 3 ...).
    version         INT          NOT NULL CHECK (version >= 1),
    file_name       VARCHAR(255) NOT NULL,
    size_bytes      BIGINT       NOT NULL CHECK (size_bytes > 0),
    -- .docx dosyasının kendisi (bayt olarak).
    data            BYTEA        NOT NULL,
    -- "Fiş mantığı": aktaranın o anki görünen adı metin olarak kopyalanır.
    created_by_name VARCHAR(200) NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL,
    CONSTRAINT uq_intibak_export_version UNIQUE (record_id, version)
);
