package tr.edu.yalova.intibak.record;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;

import org.apache.poi.util.LocaleUtil;
import org.apache.poi.xwpf.extractor.XWPFWordExtractor;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFTable;
import org.apache.poi.xwpf.usermodel.XWPFTableCell;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

import tr.edu.yalova.intibak.PostgresTestConfig;
import tr.edu.yalova.intibak.curriculum.CourseLanguage;
import tr.edu.yalova.intibak.curriculum.CurriculumPlan;
import tr.edu.yalova.intibak.curriculum.CurriculumPlanRepository;
import tr.edu.yalova.intibak.curriculum.PlanCourse;
import tr.edu.yalova.intibak.record.RecordService.CourseInput;
import tr.edu.yalova.intibak.record.RecordService.MatchInput;
import tr.edu.yalova.intibak.record.RecordService.SourceCourseInput;
import tr.edu.yalova.intibak.setting.ActiveYearService;
import tr.edu.yalova.intibak.user.AppUser;
import tr.edu.yalova.intibak.user.AppUserRepository;
import tr.edu.yalova.intibak.user.Role;

/**
 * Word çıktısı gerçek veritabanındaki kayıttan (test planı bölüm 11 ve IT-05): sadece sayılan satırlar, kaydın kendi
 * eğitim yılı, Yalova dersinin yarıyılı ve T / U+L saatleri plandan, imzada çıktı anındaki adlar ve not tablosu sonradan
 * değişse de saklanan not. Üretilen .docx yeniden açılıp hücreler okunur.
 */
@SpringBootTest
@Import(PostgresTestConfig.class)
class RecordWordOutputTest {

    private static final long YATAY_ID = 1L;
    // Şablonun ders tablosunda ders satırından önceki satırlar ve Yalova tarafının hücreleri.
    private static final int HEADER_ROWS = 3;
    private static final int Y_SEMESTER = 9;
    private static final int Y_NAME = 10;
    private static final int Y_T = 11;
    private static final int Y_U = 12;
    private static final int Y_GRADE = 15;
    private static final Locale TR = Locale.forLanguageTag("tr");
    // Başka testlerin planlarıyla karışmasın diye kullanılmayan bir yıl.
    private static final int PLAN_YEAR = 2093;
    private static final int RECORD_YEAR = 2021;

    @Autowired
    private RecordService records;

    @Autowired
    private RecordWordService word;

    @Autowired
    private CurriculumPlanRepository plans;

    @Autowired
    private AppUserRepository users;

    @Autowired
    private ActiveYearService activeYear;

    @Autowired
    private JdbcTemplate jdbc;

    private long pt1() {
        return jdbc.queryForObject("SELECT id FROM grade_table WHERE code = 'PT1'", Long.class);
    }

    /** Planda Fizik (2. yarıyıl, T 3, U+L 2) ve Kimya (1. yarıyıl, T 2, U+L 1). */
    private long plan() {
        return plans.findByStartYear(PLAN_YEAR).orElseGet(() -> {
            CurriculumPlan p = new CurriculumPlan(PLAN_YEAR, "Test", Instant.now());
            p.replaceCourses(List.of(
                    new PlanCourse(0, 2, null, "BSM103", "Fizik", true, CourseLanguage.TR, new BigDecimal("3"),
                            new BigDecimal("2"), new BigDecimal("4"), new BigDecimal("5")),
                    new PlanCourse(1, 1, null, "BSM105", "Genel Kimya", true, CourseLanguage.TR, new BigDecimal("2"),
                            new BigDecimal("1"), new BigDecimal("3"), new BigDecimal("4"))), null, null);
            return plans.save(p);
        }).getId();
    }

    private static CourseInput fromList(int index) {
        return new CourseInput(null, null, null, null, null, null, null, null, index);
    }

    private static CourseInput yalova(String code, String name, String credit) {
        return new CourseInput(code, name, new BigDecimal(credit), null, CourseLanguage.TR, null, null);
    }

    private static SourceCourseInput source(String name, String grade) {
        return new SourceCourseInput(null, name, "1", new BigDecimal("4"), null, CourseLanguage.TR, grade, null);
    }

    /** Fizik I (95) → BSM103 sayıldı; Seramik (80) → BSM105 sayılmadı. Kaydın yılı aktif yıl değil. */
    private long createRecord() {
        List<SourceCourseInput> sources = List.of(source("Fizik I", "95"), source("Seramik", "80"));
        List<MatchInput> matches = List.of(
                new MatchInput(true, List.of(fromList(0)), List.of(yalova("BSM103", "Fizik", "4"))),
                new MatchInput(false, List.of(fromList(1)), List.of(yalova("BSM105", "Genel Kimya", "3"))));
        RecordService.Input input = new RecordService.Input("10000000146", "Deneme Öğrenci", YATAY_ID,
                "Deneme Üniversitesi", "Deneme Bölümü", LocalDate.of(2021, 9, 15), null, null, pt1(), plan(),
                matches, null, null, true, sources, RECORD_YEAR, null, null, null);
        return records.create(input, "Üye 1").id();
    }

    private static XWPFDocument open(byte[] data) throws IOException {
        return new XWPFDocument(new ByteArrayInputStream(data));
    }

    // Üst bilgi "büyük harf" biçimli; okuyucu onu Türkçe kuralıyla büyütsün (WordFormExporterTest.text ile aynı).
    private static String text(XWPFDocument doc) throws IOException {
        Locale before = LocaleUtil.getUserLocale();
        LocaleUtil.setUserLocale(TR);
        try (XWPFWordExtractor extractor = new XWPFWordExtractor(doc)) {
            return extractor.getText().toUpperCase(TR);
        } finally {
            LocaleUtil.setUserLocale(before);
        }
    }

    private static List<XWPFTableCell> courseRow(XWPFDocument doc, int index) {
        return doc.getTables().get(0).getRow(HEADER_ROWS + index).getTableCells();
    }

    @Test
    void wordHasOnlyCountedRowsRecordYearAndPlanSemesterAndHours() throws IOException {
        assertThat(activeYear.startYear()).isNotEqualTo(RECORD_YEAR);
        long id = createRecord();

        try (XWPFDocument doc = open(word.export(id, "Üye 1").data())) {
            XWPFTable table = doc.getTables().get(0);
            // W-03: sayılmayan satır (Seramik → Genel Kimya) Word'e girmez.
            assertThat(table.getRows()).hasSize(HEADER_ROWS + 1);
            String text = text(doc);
            assertThat(text).contains("FİZİK I").doesNotContain("SERAMİK", "GENEL KİMYA");

            List<XWPFTableCell> row = courseRow(doc, 0);
            assertThat(row.get(2).getText()).isEqualTo("Fizik I");
            assertThat(row.get(Y_NAME).getText()).isEqualTo("Fizik");
            // W-12: yarıyıl ve T / U+L kayıtta yok, plandan gelir.
            assertThat(row.get(Y_SEMESTER).getText()).isEqualTo("2");
            assertThat(row.get(Y_T).getText()).isEqualTo("3");
            assertThat(row.get(Y_U).getText()).isEqualTo("2");
            assertThat(row.get(Y_GRADE).getText()).isEqualTo("AA");
            // W-11: eğitim yılı kaydın kendi yılı, ayarlardaki aktif yıl değil.
            assertThat(text).contains("2021 - 2022");
        }
    }

    @Test
    void signatureNamesAreThoseAtExportTimeAndArchivedFileDoesNotChange() throws IOException {
        AppUser chair = users.findByRole(Role.KOMISYON_BASKANI).orElseThrow();
        String original = chair.getDisplayName();
        try {
            chair.setDisplayName("Prof. Dr. Eski Başkan");
            users.save(chair);
            long id = createRecord();
            long firstExport;
            try (XWPFDocument doc = open(word.export(id, "Üye 1").data())) {
                assertThat(text(doc)).contains("PROF. DR. ESKİ BAŞKAN");
            }
            firstExport = jdbc.queryForObject("SELECT id FROM intibak_export WHERE record_id = ? AND version = 1",
                    Long.class, id);

            // W-10: ad sonradan değişince yeni çıktıda yeni ad, arşivdeki eski dosyada eski ad kalır.
            chair.setDisplayName("Prof. Dr. Yeni Başkan");
            users.save(chair);
            try (XWPFDocument doc = open(word.export(id, "Üye 1").data())) {
                assertThat(text(doc)).contains("PROF. DR. YENİ BAŞKAN").doesNotContain("ESKİ BAŞKAN");
            }
            try (XWPFDocument archived = open(word.exportFile(id, firstExport).getData())) {
                assertThat(text(archived)).contains("PROF. DR. ESKİ BAŞKAN").doesNotContain("YENİ BAŞKAN");
            }
        } finally {
            chair.setDisplayName(original);
            users.save(chair);
        }
    }

    @Test
    void wordUsesTheStoredGradeAfterTheGradeTableChanges() throws IOException {
        long id = createRecord();
        long pt1 = pt1();
        // IT-05: kayıt 95 → AA ile saklandı; sonra PT1'de 90-100 BA yapılır.
        jdbc.update("UPDATE grade_table_row SET target_letter = 'BA' WHERE grade_table_id = ? AND position = 0", pt1);
        try {
            assertThat(records.get(id).resultOutdated()).isTrue();
            try (XWPFDocument doc = open(word.export(id, "Üye 1").data())) {
                assertThat(courseRow(doc, 0).get(Y_GRADE).getText()).isEqualTo("AA");
            }
        } finally {
            jdbc.update("UPDATE grade_table_row SET target_letter = 'AA' WHERE grade_table_id = ? AND position = 0",
                    pt1);
        }
    }
}
