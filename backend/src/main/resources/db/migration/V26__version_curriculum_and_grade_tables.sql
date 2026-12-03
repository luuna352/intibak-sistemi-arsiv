-- Açık ekranlardaki eski verinin başka bir kullanıcının değişikliklerini ezmesini önler.
-- Mevcut planlar ve tablolar ilk sürümle başlar; derslere ve notlara dokunulmaz.
ALTER TABLE curriculum_plan ADD COLUMN version BIGINT NOT NULL DEFAULT 0;
ALTER TABLE grade_table ADD COLUMN version BIGINT NOT NULL DEFAULT 0;
