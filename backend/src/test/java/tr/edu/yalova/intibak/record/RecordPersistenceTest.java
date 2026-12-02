package tr.edu.yalova.intibak.record;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import org.apache.poi.xwpf.extractor.XWPFWordExtractor;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

import tr.edu.yalova.intibak.PostgresTestConfig;
import tr.edu.yalova.intibak.common.BadRequestException;
import tr.edu.yalova.intibak.curriculum.CourseLanguage;
import tr.edu.yalova.intibak.grade.YalovaGrade;
import tr.edu.yalova.intibak.record.RecordService.CourseInput;
import tr.edu.yalova.intibak.record.RecordService.MatchInput;
import tr.edu.yalova.intibak.record.RecordService.ScaleInput;
import tr.edu.yalova.intibak.record.RecordService.SourceCourseInput;
import tr.edu.yalova.intibak.record.RecordService.TopicInput;

/**
 * Kaydın tamamı gerçek veritabanında (test kalite analizi, öneri 1): öğrencinin dersleri, eşleştirme satırları
 * (çoğa-bir dahil), satırların öğrencinin derslerine bağlantısı, Yalova dersinin konuları ve öğrencinin not tablosu
 * yazılır, yeni bir işlemde okunur, sonra dersler silinip sırası değiştirilerek güncellenir. RecordServiceTest aynı
 * kuralları sahte bir repository ile sınar; burada kısıtlar, yabancı anahtarlar, silinen satırlar ve sürüm
 * numarası gerçek PostgreSQL'de çalışır.
 */
@SpringBootTest
@Import(PostgresTestConfig.class)
class RecordPersistenceTest {

    private static final long YATAY_ID = 1L;
    private static final String VALID_TC = "10000000146";

    @Autowired
    private RecordService records;

    @Autowired
    private RecordWordService word;

    @Autowired
    private JdbcTemplate jdbc;

    private long pt1() {
        return jdbc.queryForObject("SELECT id FROM grade_table WHERE code = 'PT1'", Long.class);
    }

    private static CourseInput fromList(int index) {
        return new CourseInput(null, null, null, null, null, null, null, null, index);
    }

    private static CourseInput yalova(String code, String name, String credit, List<TopicInput> topics) {
        return new CourseInput(code, name, new BigDecimal(credit), null, CourseLanguage.TR, null, topics);
    }

    private static SourceCourseInput source(String name, String semester, String credit, String grade, Long id) {
        return new SourceCourseInput(null, name, semester, new BigDecimal(credit), null, CourseLanguage.TR, grade, id);
    }

    private RecordService.Input input(List<SourceCourseInput> sources, List<MatchInput> matches, Long version) {
        // Öğrencinin not tablosu: BA 85-90, CC 65-70. Harf notu tablonun üst puanına çevrilir, sonra PT1'e.
        List<ScaleInput> scale = List.of(new ScaleInput("BA", new BigDecimal("85"), new BigDecimal("90")),
                new ScaleInput("CC", new BigDecimal("65"), new BigDecimal("70")));
        return new RecordService.Input(VALID_TC, "Deneme Öğrenci", YATAY_ID, "Deneme Üniversitesi", "Deneme Bölümü",
                LocalDate.of(2026, 9, 15), null, null, pt1(), null, matches, null, null, true, sources, null, scale,
                null, version);
    }

    /**
     * Fizik I (BA) → BSM103 Fizik (konuları: Kuvvet karşılanıyor, Enerji karşılanmıyor);
     * Kimya (72) + Biyoloji (CC) → BSM105 Genel Kimya (çoğa-bir).
     */
    private RecordService.Detail createFullRecord() {
        List<SourceCourseInput> sources = List.of(source("Fizik I", "1", "4", "BA", null),
                source("Kimya", "1", "3", "72", null), source("Biyoloji", "2", "2", "CC", null));
        List<MatchInput> matches = List.of(
                new MatchInput(true, List.of(fromList(0)), List.of(yalova("BSM103", "Fizik", "4",
                        List.of(new TopicInput("Kuvvet", true), new TopicInput("Enerji", false))))),
                new MatchInput(true, List.of(fromList(1), fromList(2)), List.of(yalova("BSM105", "Genel Kimya", "3",
                        null))));
        return records.create(input(sources, matches, null), "Üye 1");
    }

    private List<Map<String, Object>> sourceRows(long recordId) {
        return jdbc.queryForList("SELECT id, name, position FROM intibak_source_course WHERE record_id = ?"
                + " ORDER BY position", recordId);
    }

    /** Eşleştirme satırlarındaki öğrenci derslerinin bağlandığı intibak_source_course.id'ler, satır sırasıyla. */
    private List<Long> linkedSourceIds(long recordId) {
        return jdbc.queryForList("""
                SELECT mc.source_course_id FROM intibak_match_course mc JOIN intibak_match m ON m.id = mc.match_id
                WHERE m.record_id = ? AND mc.side = 'INCOMING' ORDER BY m.position, mc.position""", Long.class,
                recordId);
    }

    private int count(String sql, long recordId) {
        return jdbc.queryForObject(sql, Integer.class, recordId);
    }

    @Test
    void fullRecordIsWrittenToTheDatabaseAndReadBackTheSame() {
        long id = createFullRecord().id();

        // Veritabanındaki satırlar.
        List<Map<String, Object>> sources = sourceRows(id);
        assertThat(sources).extracting(r -> r.get("name")).containsExactly("Fizik I", "Kimya", "Biyoloji");
        List<Long> sourceIds = sources.stream().map(r -> ((Number) r.get("id")).longValue()).toList();
        assertThat(linkedSourceIds(id)).containsExactly(sourceIds.get(0), sourceIds.get(1), sourceIds.get(2));
        assertThat(count("SELECT count(*) FROM intibak_match WHERE record_id = ?", id)).isEqualTo(2);
        assertThat(count("""
                SELECT count(*) FROM intibak_match_course mc JOIN intibak_match m ON m.id = mc.match_id
                WHERE m.record_id = ?""", id)).isEqualTo(5);
        assertThat(jdbc.queryForList("""
                SELECT t.text || ':' || t.covered FROM intibak_match_topic t
                JOIN intibak_match_course mc ON mc.id = t.course_id JOIN intibak_match m ON m.id = mc.match_id
                WHERE m.record_id = ? ORDER BY t.position""", String.class, id))
                .containsExactly("Kuvvet:true", "Enerji:false");
        assertThat(jdbc.queryForList("SELECT letter FROM intibak_grade_scale WHERE record_id = ? ORDER BY position",
                String.class, id)).containsExactly("BA", "CC");

        // Yeni bir işlemde okunur: her şey kaydedildiği gibi gelir ve aynı kurallarla yeniden hesap aynı sonucu verir.
        RecordService.Detail read = records.get(id);
        assertThat(read.sourceCourses()).extracting(RecordService.SourceCourseView::id).containsExactlyElementsOf(sourceIds);
        assertThat(read.gradeScale()).extracting(RecordService.ScaleView::letter).containsExactly("BA", "CC");
        assertThat(read.resultOutdated()).isFalse();

        RecordService.MatchView physics = read.evaluation().matches().get(0);
        // BA → öğrencinin tablosunda üst puan 90 → PT1 90-100 → AA.
        assertThat(physics.grade()).isEqualTo(YalovaGrade.AA);
        assertThat(physics.incoming()).extracting(RecordService.CourseView::source).containsExactly(0);
        assertThat(physics.yalova().get(0).topics()).containsExactly(new RecordService.TopicView("Kuvvet", true),
                new RecordService.TopicView("Enerji", false));
        assertThat(physics.contentPercent()).isEqualTo(50);

        RecordService.MatchView chemistry = read.evaluation().matches().get(1);
        // Kimya 72 → CC; Biyoloji CC → üst puan 70 → CC; birleşik not CC.
        assertThat(chemistry.incoming()).extracting(RecordService.CourseView::source).containsExactly(1, 2);
        assertThat(chemistry.incoming()).extracting(RecordService.CourseView::convertedGrade)
                .containsExactly(YalovaGrade.CC, YalovaGrade.CC);
        assertThat(chemistry.grade()).isEqualTo(YalovaGrade.CC);

        // Sayılan kredi Yalova kredilerinin toplamı: 4 + 3 = 7 < 30 → 1. sınıf, 1. dönem.
        assertThat(read.evaluation().placement().countedCredit()).isEqualByComparingTo("7");
        assertThat(read.evaluation().placement().classLevel()).isEqualTo(1);
    }

    @Test
    void removingAndReorderingCoursesKeepsIdentitiesAndLinksInTheDatabase() {
        RecordService.Detail created = createFullRecord();
        long id = created.id();
        List<Long> before = sourceRows(id).stream().map(r -> ((Number) r.get("id")).longValue()).toList();
        long physicsId = before.get(0);
        long chemistryId = before.get(1);
        long biologyId = before.get(2);

        // Fizik I listeden çıkar, Biyoloji başa geçer, Kimya'nın notu değişir, yeni Matematik eklenir. Fizik satırı
        // silinir; kalan satır Kimya'ya (artık listede 2. sırada) bağlıdır.
        List<SourceCourseInput> sources = List.of(source("Biyoloji", "2", "2", "CC", biologyId),
                source("Kimya", "1", "3", "86", chemistryId), source("Matematik", "1", "5", "BA", null));
        List<MatchInput> matches = List.of(new MatchInput(true, List.of(fromList(1)),
                List.of(yalova("BSM105", "Genel Kimya", "3", null))));
        RecordService.Detail updated = records.update(id, input(sources, matches, created.version()), "Üye 2");

        assertThat(updated.version()).isGreaterThan(created.version());
        assertThat(jdbc.queryForObject("SELECT version FROM intibak_record WHERE id = ?", Long.class, id))
                .isEqualTo(updated.version());

        // Kalan dersler kimliklerini korur, yeni sırayla durur; Fizik satırı veritabanından silinmiştir.
        List<Map<String, Object>> after = sourceRows(id);
        assertThat(after).extracting(r -> r.get("name")).containsExactly("Biyoloji", "Kimya", "Matematik");
        assertThat(after).extracting(r -> ((Number) r.get("position")).intValue()).containsExactly(0, 1, 2);
        assertThat(after.get(0).get("id")).isEqualTo(biologyId);
        assertThat(after.get(1).get("id")).isEqualTo(chemistryId);
        assertThat(count("SELECT count(*) FROM intibak_source_course WHERE id = " + physicsId + " AND record_id = ?",
                id)).isZero();
        assertThat(jdbc.queryForObject("SELECT grade FROM intibak_source_course WHERE id = ?", String.class,
                chemistryId)).isEqualTo("86");

        // Eski satırlar ve konuları artık yok; tek satır Kimya'ya bağlı.
        assertThat(count("SELECT count(*) FROM intibak_match WHERE record_id = ?", id)).isEqualTo(1);
        assertThat(linkedSourceIds(id)).containsExactly(chemistryId);
        assertThat(count("""
                SELECT count(*) FROM intibak_match_topic t JOIN intibak_match_course mc ON mc.id = t.course_id
                JOIN intibak_match m ON m.id = mc.match_id WHERE m.record_id = ?""", id)).isZero();

        // Okununca: Kimya'nın yeni notu (86 → BA) ve yeni yerleşim (3 kredi).
        RecordService.Detail read = records.get(id);
        assertThat(read.resultOutdated()).isFalse();
        RecordService.MatchView chemistry = read.evaluation().matches().get(0);
        assertThat(chemistry.incoming()).extracting(RecordService.CourseView::source).containsExactly(1);
        assertThat(chemistry.grade()).isEqualTo(YalovaGrade.BA);
        assertThat(read.evaluation().placement().countedCredit()).isEqualByComparingTo("3");
    }

    /** IT-06: "sayıldı" satırında not yoksa hiçbir şey kaydedilmez; yeni kayıt da değişiklik de yarım kalmaz. */
    @Test
    void invalidRowSavesNothing() {
        RecordService.Detail created = createFullRecord();
        long id = created.id();
        int recordsBefore = jdbc.queryForObject("SELECT count(*) FROM intibak_record", Integer.class);
        List<SourceCourseInput> noGrade = List.of(source("Fizik I", "1", "4", "BA", null),
                new SourceCourseInput(null, "Matematik", "1", new BigDecimal("5"), null, CourseLanguage.TR, null,
                        null));
        List<MatchInput> matches = List.of(new MatchInput(true, List.of(fromList(1)),
                List.of(yalova("BSM101", "Matematik", "5", null))));

        assertThatThrownBy(() -> records.create(input(noGrade, matches, null), "Üye 1"))
                .isInstanceOf(BadRequestException.class);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM intibak_record", Integer.class)).isEqualTo(recordsBefore);

        assertThatThrownBy(() -> records.update(id, input(noGrade, matches, created.version()), "Üye 2"))
                .isInstanceOf(BadRequestException.class);
        // Kayıt, dersleri, satırları ve sürümü olduğu gibi.
        assertThat(sourceRows(id)).extracting(r -> r.get("name")).containsExactly("Fizik I", "Kimya", "Biyoloji");
        assertThat(count("SELECT count(*) FROM intibak_match WHERE record_id = ?", id)).isEqualTo(2);
        assertThat(jdbc.queryForObject("SELECT version FROM intibak_record WHERE id = ?", Long.class, id))
                .isEqualTo(created.version());
        assertThat(jdbc.queryForObject("SELECT updated_by_name FROM intibak_record WHERE id = ?", String.class, id))
                .isNull();
    }

    /** IT-15: her durum listelenir, kaydı olmayan durum 0 ile; sayılar veritabanındakiyle aynı. */
    @Test
    void statusCountsListEveryStatusIncludingZero() {
        createFullRecord();

        List<RecordService.StatusCount> counts = records.statusCounts();

        assertThat(counts).extracting(RecordService.StatusCount::status).containsExactly(RecordStatus.values());
        for (RecordService.StatusCount c : counts) {
            assertThat(c.count()).as(c.status().name()).isEqualTo(jdbc.queryForObject(
                    "SELECT count(*) FROM intibak_record WHERE status = ?", Long.class, c.status().name()));
        }
    }

    @Test
    void wordIsProducedFromAFullRecordInTheDatabase() throws Exception {
        long id = createFullRecord().id();

        RecordWordService.Export export = word.export(id, "Üye 1");

        try (XWPFDocument doc = new XWPFDocument(new ByteArrayInputStream(export.data()));
                XWPFWordExtractor text = new XWPFWordExtractor(doc)) {
            // Öğrenci bilgileri şablonda "büyük harf" biçimli; ders satırları değil. Satırlar veritabanından gelir:
            // Fizik I → BSM103 (AA), Kimya + Biyoloji → BSM105 (CC).
            assertThat(text.getText()).contains("Fizik I", "BSM103", "Kimya", "Biyoloji", "BSM105", "Genel Kimya");
        }
        assertThat(count("SELECT count(*) FROM intibak_export WHERE record_id = ?", id)).isEqualTo(1);
        assertThat(records.get(id).locked()).isTrue();
    }
}
