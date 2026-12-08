-- Komisyonun bir öğrenci dersinin Yalova karşılığını bilerek boşalttığı ya da elle seçtiği bilgisi (S21).
-- Kayıt yeniden açıldığında bu derse kendiliğinden öneri yazılmaz. Önceki kayıtların dersleri için işaret yoktur
-- (false): onlara açılışta öneri gelebilir, öneri formu "değişti" yapmaz (S20).
ALTER TABLE intibak_source_course
    ADD COLUMN match_dismissed BOOLEAN NOT NULL DEFAULT FALSE;
