package tr.edu.yalova.intibak.record;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.SplittableRandom;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;

import jakarta.persistence.EntityManagerFactory;
import tools.jackson.databind.ObjectMapper;
import tr.edu.yalova.intibak.PostgresTestConfig;
import tr.edu.yalova.intibak.curriculum.CourseLanguage;
import tr.edu.yalova.intibak.record.RecordService.CourseInput;
import tr.edu.yalova.intibak.record.RecordService.MatchInput;
import tr.edu.yalova.intibak.record.RecordService.ScaleInput;
import tr.edu.yalova.intibak.record.RecordService.SourceCourseInput;
import tr.edu.yalova.intibak.record.RecordService.TopicInput;

/**
 * Performans testleri (test planı 12.1, NF-01, NF-03..NF-06): büyük veriyle tek isteğin hızı. Süre sınırları plandaki
 * hedefin 3 katıdır (CI makineleri yavaş olabilir); ölçülen değerler "NF-xx" önekiyle yazdırılır, gerçek sayılar
 * oradan alınır. Eklenen her şey testin sonunda silinir; paylaşılan veritabanı başkalarını etkilemez.
 */
@SpringBootTest(properties = "spring.jpa.properties.hibernate.generate_statistics=true")
@AutoConfigureMockMvc
@Import(PostgresTestConfig.class)
class PerformanceTest {

    private static final String PREFIX = "PERF ";
    // NF-04 planı hep bu yıla yazar; başka testlerin kullanmadığı bir yıl.
    private static final int PLAN_YEAR = 2099;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private RecordService records;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private ObjectMapper json;

    @Autowired
    private EntityManagerFactory entityManagerFactory;

    @AfterEach
    void cleanUp() {
        jdbc.update("DELETE FROM intibak_document WHERE record_id IN (SELECT id FROM intibak_record WHERE full_name LIKE ?)",
                PREFIX + "%");
        jdbc.update("DELETE FROM intibak_record WHERE full_name LIKE ?", PREFIX + "%");
        jdbc.update("DELETE FROM curriculum_plan WHERE start_year = ?", PLAN_YEAR);
    }

    // ---- Yardımcılar ----

    private Long gradeTableId() {
        return jdbc.queryForObject("SELECT id FROM grade_table WHERE code = 'PT1'", Long.class);
    }

    /** n dersli, m eşleştirme satırlı kayıt gövdesi (satır i, i. dersi karşılar). */
    private RecordService.Input input(String fullName, int courses, int matchRows) {
        List<SourceCourseInput> sources = new ArrayList<>();
        for (int i = 0; i < courses; i++) {
            sources.add(new SourceCourseInput("SRC" + i, "Kaynak ders " + i, String.valueOf(1 + i % 8),
                    new BigDecimal("4"), new BigDecimal("6"), CourseLanguage.TR, "BA", null, null));
        }
        List<MatchInput> matches = new ArrayList<>();
        for (int i = 0; i < matchRows; i++) {
            matches.add(new MatchInput(true,
                    List.of(new CourseInput(null, null, null, null, null, null, null, null, i)),
                    List.of(new CourseInput("BSM" + (100 + i), "Yalova ders " + i, new BigDecimal("4"),
                            new BigDecimal("5"), CourseLanguage.TR, null,
                            List.of(new TopicInput("Konu A " + i, true), new TopicInput("Konu B " + i, true))))));
        }
        return new RecordService.Input("10000000146", fullName, 1L, "Deneme Üniversitesi", "Deneme Bölümü",
                LocalDate.of(2026, 9, 15), null, null, gradeTableId(), null, matches, null, null, true, sources, null,
                List.of(new ScaleInput("BA", new BigDecimal("85"), new BigDecimal("90"))), null, null);
    }

    private long createRecord(String fullName, int courses, int matchRows) {
        return records.create(input(fullName, courses, matchRows), "Üye 1").id();
    }

    private static long medianMillis(int runs, Runnable action) {
        long[] times = new long[runs];
        for (int i = 0; i < runs; i++) {
            long start = System.nanoTime();
            action.run();
            times[i] = (System.nanoTime() - start) / 1_000_000;
        }
        Arrays.sort(times);
        return times[runs / 2];
    }

    private static long millisOf(Runnable action) {
        long start = System.nanoTime();
        action.run();
        return (System.nanoTime() - start) / 1_000_000;
    }

    private void getOk(String url) {
        try {
            mockMvc.perform(get(url).with(user("UYE_1"))).andExpect(status().isOk());
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    // ---- NF-01 ----

    /** NF-01: 200 dersli, 100 satırlı kayıtta önizleme hesabı 300 ms altında. Sınır: hedef x3 = 900 ms (ısınma + 5 ölçümün ortancası). */
    @Test
    @DisplayName("NF-01: 200 ders, 100 satır /evaluate")
    void evaluateWith200CoursesAnd100Rows() throws Exception {
        String body = json.writeValueAsString(input(PREFIX + "NF-01", 200, 100));
        Runnable call = () -> {
            try {
                mockMvc.perform(post("/api/records/evaluate").with(user("UYE_1")).with(csrf())
                                .contentType(MediaType.APPLICATION_JSON).content(body))
                        .andExpect(status().isOk())
                        .andExpect(jsonPath("$.matches.length()").value(100));
            } catch (Exception e) {
                throw new IllegalStateException(e);
            }
        };
        call.run(); // ısınma

        long median = medianMillis(5, call);

        System.out.println("NF-01 evaluate (200 ders, 100 satır) ortanca: " + median + " ms (hedef 300 ms)");
        assertThat(median).isLessThan(900);
    }

    // ---- NF-03 ----

    /**
     * NF-03: 500 sayfalık, sayfası dolu yazılı bir içerik belgesi (bir bölümün bütün ders içeriklerinden uzun) yüklenir,
     * "Belgede bul" bölümleri okunur. Sınır: hedef 10 sn x3 = 30 sn (yükleme + okuma birlikte).
     * Not: sayfa başına ~100 KB yazı sıkıştırılmış 29 MB'lık yapay PDF'te okuma ~47 sn sürdü (9 Aralık ölçümü; süre
     * PDFBox metin okumasında). Gerçek belgelerde o yoğunluk yok; o durum test planında not olarak duruyor.
     */
    @Test
    @DisplayName("NF-03: 500 sayfalık içerik PDF'i yükle + Belgede bul")
    void largeTextPdfUploadAndSections() throws Exception {
        long id = createRecord(PREFIX + "NF-03", 1, 1);
        byte[] pdf = bigTextPdf(500);
        MockMultipartFile file = new MockMultipartFile("file", "icerik.pdf", "application/pdf", pdf);

        long uploadMs = millisOf(() -> {
            try {
                mockMvc.perform(multipart(HttpMethod.PUT, "/api/records/" + id + "/documents/CONTENT").file(file)
                        .with(user("UYE_1")).with(csrf())).andExpect(status().isOk());
            } catch (Exception e) {
                throw new IllegalStateException(e);
            }
        });
        long sectionsMs = millisOf(() -> {
            try {
                mockMvc.perform(get("/api/records/" + id + "/documents/sections").with(user("UYE_1")))
                        .andExpect(status().isOk()).andExpect(jsonPath("$.fileName").value("icerik.pdf"));
            } catch (Exception e) {
                throw new IllegalStateException(e);
            }
        });

        System.out.println("NF-03 PDF 500 sayfa, " + pdf.length / 1024 + " KB: yükleme " + uploadMs
                + " ms, Belgede bul " + sectionsMs + " ms, toplam " + (uploadMs + sectionsMs) + " ms (hedef 10 000 ms)");
        assertThat(uploadMs + sectionsMs).isLessThan(30_000);
    }

    /** Sayfası dolu (60 satır, ~90 karakter) yazılı PDF; her 20 satırda bir ders kodu başlığı vardır ki bölümlere ayrılsın. */
    private static byte[] bigTextPdf(int pages) throws IOException {
        SplittableRandom random = new SplittableRandom(42);
        try (PDDocument document = new PDDocument()) {
            PDType1Font font = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            for (int page = 0; page < pages; page++) {
                PDPage pdPage = new PDPage(PDRectangle.A4);
                document.addPage(pdPage);
                try (PDPageContentStream out = new PDPageContentStream(document, pdPage)) {
                    out.beginText();
                    out.setFont(font, 9);
                    out.setLeading(12);
                    out.newLineAtOffset(40, 800);
                    for (int line = 0; line < 60; line++) {
                        out.showText(line % 20 == 0 ? "BSM" + (100 + (page * 3 + line / 20) % 400) + " Ders icerigi"
                                : words(random, 90));
                        out.newLine();
                    }
                    out.endText();
                }
            }
            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
            document.save(bytes);
            return bytes.toByteArray();
        }
    }

    private static String words(SplittableRandom random, int length) {
        StringBuilder text = new StringBuilder(length + 10);
        while (text.length() < length) {
            int wordLength = 3 + random.nextInt(7);
            for (int i = 0; i < wordLength; i++) {
                text.append((char) ('a' + random.nextInt(26)));
            }
            text.append(' ');
        }
        return text.toString().trim();
    }

    // ---- NF-04 ----

    /** NF-04: 1000 satırlık plan Excel'i 5 sn altında içe aktarılır. Sınır: hedef x3 = 15 sn (Excel üretimi ölçüme girmez). */
    @Test
    @DisplayName("NF-04: 1000 satırlık plan Excel içe aktarma")
    void thousandRowPlanImport() throws Exception {
        byte[] excel = planWorkbook(1000);
        MockMultipartFile file = new MockMultipartFile("file", "plan.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", excel);

        long ms = millisOf(() -> {
            try {
                mockMvc.perform(multipart("/api/plans/import").file(file).param("startYear", String.valueOf(PLAN_YEAR))
                        .with(user("UYE_1")).with(csrf())).andExpect(status().isOk());
            } catch (Exception e) {
                throw new IllegalStateException(e);
            }
        });

        System.out.println("NF-04 plan içe aktarma (1000 satır): " + ms + " ms (hedef 5000 ms)");
        assertThat(jdbc.queryForObject("SELECT count(*) FROM plan_course WHERE plan_id = "
                + "(SELECT id FROM curriculum_plan WHERE start_year = ?)", Integer.class, PLAN_YEAR)).isEqualTo(1000);
        assertThat(ms).isLessThan(15_000);
    }

    private static byte[] planWorkbook(int rows) throws IOException {
        try (XSSFWorkbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet();
            Row header = sheet.createRow(0);
            String[] headers = {"Yarıyıl", "Grup", "Kod", "Ders adı", "Z/S", "Dil", "T", "U", "Kredi", "AKTS"};
            for (int c = 0; c < headers.length; c++) {
                header.createCell(c).setCellValue(headers[c]);
            }
            for (int i = 0; i < rows; i++) {
                String[] values = {String.valueOf(1 + i % 8), "", "PRF" + (1000 + i), "Performans dersi " + i,
                    "Z", "TR", "3", "1", "3,5", "4"};
                Row row = sheet.createRow(i + 1);
                for (int c = 0; c < values.length; c++) {
                    row.createCell(c).setCellValue(values[c]);
                }
            }
            workbook.write(out);
            return out.toByteArray();
        }
    }

    // ---- NF-05 ----

    /** NF-05: 1000 kayıtta liste ve durum sayıları 1 sn altında. Sınır: hedef x3 = 3 sn (ısınma + 3 ölçümün ortancası). */
    @Test
    @DisplayName("NF-05: 1000 kayıtta liste ve durum sayıları")
    void listAndStatusCountsWith1000Records() throws Exception {
        long baseId = createRecord(PREFIX + "NF-05 taban", 3, 2);
        seedClones(baseId, 999);
        int total = jdbc.queryForObject("SELECT count(*) FROM intibak_record WHERE full_name LIKE ?", Integer.class,
                PREFIX + "%");
        assertThat(total).isEqualTo(1000);

        getOk("/api/records");
        getOk("/api/records/status-counts");
        long listMs = medianMillis(3, () -> getOk("/api/records"));
        long countsMs = medianMillis(3, () -> getOk("/api/records/status-counts"));

        System.out.println("NF-05 GET /api/records (1000 kayıt) ortanca: " + listMs + " ms (hedef 1000 ms)");
        System.out.println("NF-05 GET /api/records/status-counts (1000 kayıt) ortanca: " + countsMs + " ms (hedef 1000 ms)");
        assertThat(listMs).isLessThan(3000);
        assertThat(countsMs).isLessThan(3000);
    }

    /** Tabandaki kaydın satırını çoğaltır (sadece kayıt satırı; derslerine gerek yok). TC'ler 10 000 000 000 + sıra, ilk hane 1. */
    private void seedClones(long baseId, int count) {
        List<String> columns = jdbc.queryForList("""
                SELECT column_name FROM information_schema.columns
                WHERE table_name = 'intibak_record' AND column_name NOT IN ('id', 'tc_no', 'full_name')
                ORDER BY ordinal_position""", String.class);
        String list = String.join(", ", columns);
        jdbc.update("INSERT INTO intibak_record (tc_no, full_name, " + list + ") "
                + "SELECT (20000000000 + g)::text, ? || g, " + list
                + " FROM intibak_record, generate_series(1, ?) AS g WHERE id = ?", PREFIX + "NF-05 klon ", count, baseId);
    }

    // ---- NF-06 ----

    /**
     * NF-06: kaydı açarken atılan SQL sayısı ders sayısıyla artmamalı. Karşılaştırma: 5 ve 100 dersli kayıt, ikisinde de
     * satır sayısı ders sayısı kadar. Hibernate istatistikleriyle {@code getPrepareStatementCount()} sayılır.
     */
    @Test
    @DisplayName("NF-06: kayıt açarken SQL sayısı ders sayısıyla artmaz")
    void openingARecordDoesNotIssueNPlusOneQueries() {
        long small = createRecord(PREFIX + "NF-06 küçük", 5, 5);
        long large = createRecord(PREFIX + "NF-06 büyük", 100, 100);
        Statistics statistics = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
        getOk("/api/records/" + small); // ısınma

        long smallCount = statementsOf(statistics, () -> getOk("/api/records/" + small));
        long largeCount = statementsOf(statistics, () -> getOk("/api/records/" + large));

        System.out.println("NF-06 GET /api/records/{id} SQL sayısı: 5 ders = " + smallCount + ", 100 ders = " + largeCount);
        // BULGU: sayı ders sayısıyla doğrusal artmıyor (100 ders için 100'er sorgu yok) ama sabit de değil: Hibernate
        // default_batch_fetch_size=50 yüzünden 50'yi aşan satırlar ikinci bir toplu sorguyla okunuyor (5 ders: 9, 100
        // ders: 13 sorgu). Bu yüzden "aynı sayı" yerine "N+1 yok" sınırı denetlenir: fark küçük, 100'den çok uzak.
        assertThat(largeCount).as("100 dersli kayıtta SQL sayısı (5 dersli: %d)", smallCount)
                .isLessThanOrEqualTo(smallCount + 6).isLessThan(30);
    }

    private static long statementsOf(Statistics statistics, Runnable action) {
        statistics.clear();
        action.run();
        return statistics.getPrepareStatementCount();
    }
}
