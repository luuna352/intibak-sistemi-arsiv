package tr.edu.yalova.intibak;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

/**
 * 0.3, test planı 6.2 (DB-01…07): boş bir veritabanında migration'lar ve veritabanı kısıtları. Her test kendi
 * işleminde çalışır ve sonunda geri alınır (@Transactional); testler birbirinin verisini görmez.
 */
@SpringBootTest
@Import(PostgresTestConfig.class)
@Transactional
class SchemaMigrationTest {

    @Autowired
    private JdbcTemplate jdbc;

    // Kayıt tablosuna zorunlu sütunlarla doğrudan SQL ile satır ekler (uygulamanın denetimlerini atlayarak).
    private long insertRecord(String tc, int year, Integer suggestedClass) {
        return jdbc.queryForObject("""
                INSERT INTO intibak_record (tc_no, full_name, status, created_by_name, created_at,
                    academic_start_year, transfer_type_id, suggested_class_level)
                VALUES (?, 'Deneme Öğrenci', 'OLUSTURULUYOR', 'Üye 1', now(), ?, 1, ?) RETURNING id""",
                Long.class, tc, year, suggestedClass);
    }

    @Test
    void allMigrationsRunOnAnEmptyDatabase() {
        // DB-01: uygulama açıldı (Flyway + Hibernate validate geçti). Bütün migration'lar başarılı, sonuncusu V28.
        Map<String, Object> history = jdbc.queryForMap(
                "SELECT max(version::int) AS last, bool_and(success) AS ok, count(*) AS n FROM flyway_schema_history"
                        + " WHERE version IS NOT NULL");
        assertThat(history.get("last")).isEqualTo(28);
        assertThat(history.get("ok")).isEqualTo(true);
        assertThat(((Number) history.get("n")).intValue()).isEqualTo(28);
    }

    @Test
    void seedDataIsInPlace() {
        // DB-02: dört rol hesabı, hepsi şifresiz (ilk girişte şifre konur).
        List<Map<String, Object>> users = jdbc.queryForList(
                "SELECT role, password_hash FROM app_user ORDER BY role");
        assertThat(users).extracting(u -> u.get("role"))
                .containsExactly("KOMISYON_BASKANI", "SEKRETER", "UYE_1", "UYE_2");
        assertThat(users).allSatisfy(u -> assertThat(u.get("password_hash")).isNull());
        // PT1–PT3 (Senato EK-1) satır sayıları ve PT1'in en üst satırı.
        List<Map<String, Object>> counts = jdbc.queryForList("""
                SELECT g.code, count(*) AS n FROM grade_table g JOIN grade_table_row r ON r.grade_table_id = g.id
                GROUP BY g.code ORDER BY g.code""");
        assertThat(counts).extracting(c -> c.get("code") + "=" + c.get("n"))
                .containsExactly("PT1=10", "PT2=12", "PT3=11");
        Map<String, Object> top = jdbc.queryForMap("""
                SELECT r.source_min, r.source_max, r.target_letter FROM grade_table_row r
                JOIN grade_table g ON g.id = r.grade_table_id
                WHERE g.code = 'PT1' AND r.source_max IS NOT NULL ORDER BY r.source_max DESC LIMIT 1""");
        assertThat(top.get("source_min").toString()).isEqualTo("90.00");
        assertThat(top.get("target_letter")).isEqualTo("AA");
        // Kayıt türleri (V21): beş tür hazır gelir.
        assertThat(jdbc.queryForObject("SELECT count(*) FROM transfer_type", Integer.class)).isEqualTo(5);
    }

    @Test
    void tcNoMustBeElevenDigitsNotStartingWithZero() {
        // DB-03 (V24): 10 haneli ya da 0 ile başlayan TC doğrudan SQL ile de girilemez.
        insertRecord("10000000146", 2026, null);
        assertThatThrownBy(() -> insertRecord("1000000014", 2026, null))
                .isInstanceOf(DataIntegrityViolationException.class).hasMessageContaining("chk_intibak_record_tc_no");
    }

    @Test
    void tcNoStartingWithZeroIsRejected() {
        assertThatThrownBy(() -> insertRecord("01234567890", 2026, null))
                .isInstanceOf(DataIntegrityViolationException.class).hasMessageContaining("chk_intibak_record_tc_no");
    }

    @Test
    void academicYearOutsideRangeIsRejected() {
        // DB-04: 2000–2100 dışı yıl.
        assertThatThrownBy(() -> insertRecord("10000000146", 1999, null))
                .isInstanceOf(DataIntegrityViolationException.class)
                .hasMessageContaining("intibak_record_academic_start_year_check");
    }

    @Test
    void suggestedClassAboveFourIsRejected() {
        // DB-05: önerilen sınıf 1–4.
        assertThatThrownBy(() -> insertRecord("10000000146", 2026, 5))
                .isInstanceOf(DataIntegrityViolationException.class)
                .hasMessageContaining("intibak_record_suggested_class_level_check");
    }

    @Test
    void oneTranscriptPerRecord() {
        // DB-06: aynı kayda ikinci transkript eklenemez.
        long id = insertRecord("10000000146", 2026, null);
        String sql = """
                INSERT INTO intibak_document (record_id, kind, file_name, content_type, size_bytes, data,
                    uploaded_by_name, uploaded_at) VALUES (?, 'TRANSCRIPT', 'transkript.pdf', 'application/pdf', 1,
                    '\\x00'::bytea, 'Üye 1', now())""";
        jdbc.update(sql, id);
        assertThatThrownBy(() -> jdbc.update(sql, id))
                .isInstanceOf(DataIntegrityViolationException.class).hasMessageContaining("uq_intibak_document_kind");
    }

    @Test
    void exportVersionIsUniquePerRecord() {
        // DB-07: aynı kayda aynı sürüm numarasıyla ikinci Word çıktısı yazılamaz.
        long id = insertRecord("10000000146", 2026, null);
        String sql = """
                INSERT INTO intibak_export (record_id, version, file_name, size_bytes, data, created_by_name,
                    created_at) VALUES (?, 1, 'Intibak.docx', 1, '\\x00'::bytea, 'Üye 1', now())""";
        jdbc.update(sql, id);
        assertThatThrownBy(() -> jdbc.update(sql, id))
                .isInstanceOf(DataIntegrityViolationException.class).hasMessageContaining("uq_intibak_export_version");
    }
}
