-- Eşleştirmedeki karşı ders, öğrencinin ders listesindeki derse artık sıra numarasıyla (source_position) değil, o
-- dersin kimliğiyle (intibak_source_course.id) bağlanır. Sıra numarası liste değişince (satır silinince, sıralanınca,
-- ileride transkript yeniden okununca) başka bir derse kayabilirdi; kimlik değişmez. Ders listesi de artık her
-- kayıtta silinip yeniden yazılmaz: var olan satırlar kimliğiyle güncellenir.
ALTER TABLE intibak_match_course ADD COLUMN source_course_id BIGINT
    REFERENCES intibak_source_course (id) ON DELETE SET NULL;

-- Eski bağlantılar taşınır: aynı kaydın listesinde aynı sıradaki ders.
UPDATE intibak_match_course c
SET source_course_id = s.id
FROM intibak_match m, intibak_source_course s
WHERE c.match_id = m.id
  AND s.record_id = m.record_id
  AND s.position = c.source_position;

ALTER TABLE intibak_match_course DROP COLUMN source_position;

CREATE INDEX idx_intibak_match_course_source ON intibak_match_course (source_course_id);
