-- Yalova dersinin Word çıktısında kullanılan teorik (T) ve uygulama+laboratuvar (U+L) saatleri kaydetme anında
-- saklanır (anlık görüntü): ders planı sonradan değiştirilse ya da silinse bile mevcut kaydın Word çıktısı bozulmaz.
-- Yarıyıl için mevcut semester (VARCHAR(20)) sütunu kullanılır.
ALTER TABLE intibak_match_course
    ADD COLUMN theory_hours NUMERIC(4, 1) CHECK (theory_hours >= 0),
    ADD COLUMN practice_hours NUMERIC(4, 1) CHECK (practice_hours >= 0);
