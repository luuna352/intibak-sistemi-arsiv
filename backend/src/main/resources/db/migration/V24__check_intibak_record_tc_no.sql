-- 0.3 (DB-03): TC Kimlik No veritabanında da denetlenir: 11 hane, ilk hane 0 olamaz. Uygulama bunu (ve TC
-- algoritmasını) kaydetmeden önce zaten denetliyor (TcNo); bu kısıt doğrudan SQL ile ya da ileride yazılacak başka
-- bir yoldan bozuk numara girilmesini engeller. Algoritma (10. ve 11. hane) SQL'de denetlenmez, sadece biçim.
ALTER TABLE intibak_record
    ADD CONSTRAINT chk_intibak_record_tc_no CHECK (tc_no ~ '^[1-9][0-9]{10}$');
