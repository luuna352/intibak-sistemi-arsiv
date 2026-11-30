-- 4.3 (CC-01): kaydın değişiklik sayacı. İki kişi aynı kaydı aynı anda açıp değiştirirse ikinci kaydeden, birincinin
-- değişikliğini sessizce silmesin diye her kaydetmede bir artar (JPA @Version). Ekran kaydederken açtığı sürümü geri
-- gönderir; sürüm bu arada artmışsa kayıt reddedilir (409). Var olan kayıtlar 0'dan başlar.
ALTER TABLE intibak_record ADD COLUMN version BIGINT NOT NULL DEFAULT 0;
