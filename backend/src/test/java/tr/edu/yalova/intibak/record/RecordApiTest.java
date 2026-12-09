package tr.edu.yalova.intibak.record;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;

import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import tr.edu.yalova.intibak.PostgresTestConfig;
import tr.edu.yalova.intibak.curriculum.CourseLanguage;
import tr.edu.yalova.intibak.record.RecordService.CourseInput;
import tr.edu.yalova.intibak.record.RecordService.MatchInput;
import tr.edu.yalova.intibak.record.RecordService.ScaleInput;
import tr.edu.yalova.intibak.record.RecordService.SourceCourseInput;
import tr.edu.yalova.intibak.record.RecordService.TopicInput;

/**
 * Kayıt API'si gerçek veritabanıyla, HTTP üzerinden (test kalite analizi, öneri 2 ve 5): ekranın okuduğu JSON alan
 * adları (records.ts, RecordFormPage), Word indirme ve arşivden indirme, belge yükleme ve geri indirme. Sunucuda bir
 * alanın adı değişirse ekran sessizce boş gösterirdi; bu test onu yakalar.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(PostgresTestConfig.class)
class RecordApiTest {

    private static final String DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private RecordService records;

    @Autowired
    private JdbcTemplate jdbc;

    private long createRecord(String fullName) {
        List<SourceCourseInput> sources = List.of(new SourceCourseInput("FIZ101", "Fizik I", "1",
                new BigDecimal("4"), new BigDecimal("6"), CourseLanguage.TR, "BA", null, true));
        List<MatchInput> matches = List.of(new MatchInput(true,
                List.of(new CourseInput(null, null, null, null, null, null, null, null, 0)),
                List.of(new CourseInput("BSM103", "Fizik", new BigDecimal("4"), new BigDecimal("5"), CourseLanguage.TR,
                        null, List.of(new TopicInput("Kuvvet", true))))));
        RecordService.Input input = new RecordService.Input("10000000146", fullName, 1L, "Deneme Üniversitesi",
                "Deneme Bölümü", LocalDate.of(2026, 9, 15), null, null,
                jdbc.queryForObject("SELECT id FROM grade_table WHERE code = 'PT1'", Long.class), null, matches, null, null, true, sources,
                null, List.of(new ScaleInput("BA", new BigDecimal("85"), new BigDecimal("90"))), null, null);
        return records.create(input, "Üye 1").id();
    }

    private ResultActions getAs(String url) throws Exception {
        return mockMvc.perform(get(url).with(user("UYE_1")));
    }

    @Test
    void recordDetailHasTheFieldNamesTheScreenReads() throws Exception {
        long id = createRecord("Sözleşme Öğrenci");

        getAs("/api/records/" + id).andExpect(status().isOk())
                // Öğrenci bilgileri ve durum (RecordDetail).
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.tcNo").value("10000000146"))
                .andExpect(jsonPath("$.fullName").value("Sözleşme Öğrenci"))
                .andExpect(jsonPath("$.transferTypeId").value(1))
                .andExpect(jsonPath("$.transferTypeLabel").isString())
                .andExpect(jsonPath("$.university").value("Deneme Üniversitesi"))
                .andExpect(jsonPath("$.facultyDepartment").value("Deneme Bölümü"))
                .andExpect(jsonPath("$.registrationDate").value("2026-09-15"))
                .andExpect(jsonPath("$.prepStatus").exists())
                .andExpect(jsonPath("$.departmentLanguage").exists())
                .andExpect(jsonPath("$.status").value("OLUSTURULUYOR"))
                .andExpect(jsonPath("$.statusLabel").isString())
                .andExpect(jsonPath("$.createdByName").value("Üye 1"))
                .andExpect(jsonPath("$.createdAt").isString())
                // Formun geri kalanı (RecordFormPage Detail).
                .andExpect(jsonPath("$.gradeTableId").hasJsonPath())
                .andExpect(jsonPath("$.planId").hasJsonPath())
                .andExpect(jsonPath("$.placementClassLevel").hasJsonPath())
                .andExpect(jsonPath("$.placementSemester").hasJsonPath())
                .andExpect(jsonPath("$.academicStartYear").isNumber())
                .andExpect(jsonPath("$.academicYearLabel").isString())
                .andExpect(jsonPath("$.resultOutdated").value(false))
                .andExpect(jsonPath("$.locked").value(false))
                .andExpect(jsonPath("$.unlocks").isArray())
                .andExpect(jsonPath("$.version").isNumber())
                // Öğrencinin ders listesi ve not tablosu.
                .andExpect(jsonPath("$.sourceCourses[0].id").isNumber())
                .andExpect(jsonPath("$.sourceCourses[0].code").value("FIZ101"))
                .andExpect(jsonPath("$.sourceCourses[0].name").value("Fizik I"))
                .andExpect(jsonPath("$.sourceCourses[0].semester").value("1"))
                .andExpect(jsonPath("$.sourceCourses[0].credit").value(4))
                .andExpect(jsonPath("$.sourceCourses[0].ects").value(6))
                .andExpect(jsonPath("$.sourceCourses[0].language").value("TR"))
                .andExpect(jsonPath("$.sourceCourses[0].grade").value("BA"))
                // S21: elle seçildi/boşaltıldı işareti veritabanına yazılıp geri okunur (V28).
                .andExpect(jsonPath("$.sourceCourses[0].matchDismissed").value(true))
                .andExpect(jsonPath("$.gradeScale[0].letter").value("BA"))
                .andExpect(jsonPath("$.gradeScale[0].minScore").value(85))
                .andExpect(jsonPath("$.gradeScale[0].maxScore").value(90))
                // Eşleştirme satırı (MatchView, CourseView) ve yerleşim (Placement).
                .andExpect(jsonPath("$.evaluation.matches[0].counted").value(true))
                .andExpect(jsonPath("$.evaluation.matches[0].grade").isString())
                .andExpect(jsonPath("$.evaluation.matches[0].yalovaCredit").value(4))
                .andExpect(jsonPath("$.evaluation.matches[0].problems").isArray())
                .andExpect(jsonPath("$.evaluation.matches[0].warnings").isArray())
                .andExpect(jsonPath("$.evaluation.matches[0].suggestCounted").isBoolean())
                .andExpect(jsonPath("$.evaluation.matches[0].basis").hasJsonPath())
                .andExpect(jsonPath("$.evaluation.matches[0].basisLabel").hasJsonPath())
                .andExpect(jsonPath("$.evaluation.matches[0].contentPercent").hasJsonPath())
                .andExpect(jsonPath("$.evaluation.matches[0].creditWarning").hasJsonPath())
                .andExpect(jsonPath("$.evaluation.matches[0].incoming[0].name").value("Fizik I"))
                .andExpect(jsonPath("$.evaluation.matches[0].incoming[0].code").value("FIZ101"))
                .andExpect(jsonPath("$.evaluation.matches[0].incoming[0].credit").value(4))
                .andExpect(jsonPath("$.evaluation.matches[0].incoming[0].ects").value(6))
                .andExpect(jsonPath("$.evaluation.matches[0].incoming[0].language").value("TR"))
                .andExpect(jsonPath("$.evaluation.matches[0].incoming[0].grade").value("BA"))
                .andExpect(jsonPath("$.evaluation.matches[0].incoming[0].convertedGrade").isString())
                .andExpect(jsonPath("$.evaluation.matches[0].incoming[0].source").value(0))
                .andExpect(jsonPath("$.evaluation.matches[0].incoming[0].semester").value("1"))
                .andExpect(jsonPath("$.evaluation.matches[0].yalova[0].code").value("BSM103"))
                .andExpect(jsonPath("$.evaluation.matches[0].yalova[0].topics[0].text").value("Kuvvet"))
                .andExpect(jsonPath("$.evaluation.matches[0].yalova[0].topics[0].covered").value(true))
                .andExpect(jsonPath("$.evaluation.placement.countedCredit").value(4))
                .andExpect(jsonPath("$.evaluation.placement.classLevel").value(1))
                .andExpect(jsonPath("$.evaluation.placement.semester").value(1))
                .andExpect(jsonPath("$.evaluation.placement.reason").isString());
    }

    /** API-04, KVKK-01: listede maske bulunur; JSON'un hiçbir yerinde tam TC bulunmaz. */
    @Test
    void recordListAndStatusCountsHaveTheFieldNamesTheScreenReads() throws Exception {
        long id = createRecord("Liste Öğrenci");

        getAs("/api/records?q=Liste Öğrenci&includeCancelled=false").andExpect(status().isOk())
                .andExpect(content().string(Matchers.not(Matchers.containsString("10000000146"))))
                .andExpect(jsonPath("$[?(@.id == " + id + ")].tcMasked").value("100•••••146"))
                .andExpect(jsonPath("$[?(@.id == " + id + ")].fullName").value("Liste Öğrenci"))
                .andExpect(jsonPath("$[?(@.id == " + id + ")].transferTypeId").value(1))
                .andExpect(jsonPath("$[?(@.id == " + id + ")].transferTypeLabel").exists())
                .andExpect(jsonPath("$[?(@.id == " + id + ")].university").value("Deneme Üniversitesi"))
                .andExpect(jsonPath("$[?(@.id == " + id + ")].createdByName").value("Üye 1"))
                .andExpect(jsonPath("$[?(@.id == " + id + ")].createdAt").exists())
                .andExpect(jsonPath("$[?(@.id == " + id + ")].status").value("OLUSTURULUYOR"))
                .andExpect(jsonPath("$[?(@.id == " + id + ")].statusLabel").exists());
        getAs("/api/records/status-counts").andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(RecordStatus.values().length))
                .andExpect(jsonPath("$[0].status").isString())
                .andExpect(jsonPath("$[0].label").isString())
                .andExpect(jsonPath("$[0].count").isNumber());
    }

    /** API-09, API-10: UTF-8 Word indirme, durum değişimi ve başka kaydın arşivine erişimin reddi. */
    @Test
    void wordIsDownloadedArchivedAndDownloadedAgainFromTheArchive() throws Exception {
        long id = createRecord("Şükrü Öğrenci");

        // CSRF jetonu olmadan durum değiştiren istek reddedilir.
        mockMvc.perform(post("/api/records/" + id + "/word").with(user("UYE_1")))
                .andExpect(status().isForbidden());

        byte[] word = mockMvc.perform(post("/api/records/" + id + "/word").with(user("UYE_1")).with(csrf()))
                .andExpect(status().isOk())
                .andExpect(content().contentType(DOCX))
                // Türkçe harfli dosya adı UTF-8 ile yazılır.
                .andExpect(header().string("Content-Disposition", Matchers.containsString("attachment")))
                .andExpect(header().string("Content-Disposition",
                        Matchers.containsString("filename*=UTF-8''Intibak%20-%20%C5%9E%C3%BCkr%C3%BC%20%C3%96%C4%9Frenci.docx")))
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(new String(word, 0, 2, StandardCharsets.ISO_8859_1)).isEqualTo("PK");

        // Kayıt kilitlendi; arşivde 1. sürüm, onu indiren kişi Üye 1'in görünen adı.
        getAs("/api/records/" + id).andExpect(jsonPath("$.status").value("WORDE_AKTARILDI"))
                .andExpect(jsonPath("$.locked").value(true));
        String exports = getAs("/api/records/" + id + "/exports").andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].version").value(1))
                .andExpect(jsonPath("$[0].fileName").value("Intibak - Şükrü Öğrenci.docx"))
                .andExpect(jsonPath("$[0].sizeBytes").value(word.length))
                .andExpect(jsonPath("$[0].createdByName").isString())
                .andExpect(jsonPath("$[0].createdAt").isString())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        long exportId = Long.parseLong(exports.replaceAll("(?s).*\"id\":(\\d+).*", "$1"));

        byte[] archived = getAs("/api/records/" + id + "/exports/" + exportId + "/file")
                .andExpect(status().isOk()).andExpect(content().contentType(DOCX))
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(archived).isEqualTo(word);
        // Arşivdeki dosya başka kaydın adresinden indirilemez.
        long other = createRecord("Başka Öğrenci");
        getAs("/api/records/" + other + "/exports/" + exportId + "/file").andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Word çıktısı bulunamadı."));
    }

    @Test
    void cancelledRecordIsNotExportedToWord() throws Exception {
        long id = createRecord("İptal Öğrenci");
        mockMvc.perform(post("/api/records/" + id + "/cancel").with(user("UYE_1")).with(csrf()))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/records/" + id + "/word").with(user("UYE_1")).with(csrf()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail", Matchers.containsString("İptal edilmiş")));
    }

    /** API-12: indirilen belgenin baytları yüklenenle birebir aynı kalır. */
    @Test
    void transcriptIsUploadedAndDownloadedBackTheSame() throws Exception {
        long id = createRecord("Belge Öğrenci");
        byte[] pdf = TestPdfs.onePage("deneme");

        mockMvc.perform(multipart(HttpMethod.PUT, "/api/records/" + id + "/documents/TRANSCRIPT")
                        .file(new MockMultipartFile("file", "Transkript Ömer.pdf", "application/pdf", pdf))
                        .with(user("UYE_1")).with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.contentInTranscript").isBoolean())
                .andExpect(jsonPath("$.documents[0].kind").value("TRANSCRIPT"))
                .andExpect(jsonPath("$.documents[0].fileName").value("Transkript Ömer.pdf"))
                .andExpect(jsonPath("$.documents[0].sizeBytes").value(pdf.length))
                .andExpect(jsonPath("$.documents[0].uploadedByName").isString())
                .andExpect(jsonPath("$.documents[0].uploadedAt").isString());

        byte[] back = getAs("/api/records/" + id + "/documents/TRANSCRIPT/file").andExpect(status().isOk())
                .andExpect(content().contentType("application/pdf"))
                .andExpect(header().string("Content-Disposition", Matchers.startsWith("inline")))
                .andExpect(header().string("Content-Security-Policy", "sandbox"))
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(back).isEqualTo(pdf);
    }

    /** UP-13: Türkçe harfli dosya adı indirme başlığında UTF-8 olarak bozulmadan döner. */
    @Test
    void downloadedDocumentKeepsTurkishFileName() throws Exception {
        long id = createRecord("Türkçe Ad Öğrenci");

        mockMvc.perform(multipart(HttpMethod.PUT, "/api/records/" + id + "/documents/CONTENT")
                        .file(new MockMultipartFile("file", "İçerik Belgesi Ğ.pdf", "application/pdf",
                                TestPdfs.onePage("içerik")))
                        .with(user("UYE_1")).with(csrf()))
                .andExpect(status().isOk());

        getAs("/api/records/" + id + "/documents/CONTENT/file").andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition",
                        Matchers.containsString("filename*=UTF-8''%C4%B0%C3%A7erik%20Belgesi%20%C4%9E.pdf")));
    }

    /** SEC-10: PDF uzantılı düz metin reddedilir. */
    @Test
    void uploadWhoseContentDoesNotMatchItsExtensionIsRejected() throws Exception {
        long id = createRecord("Sahte Belge");

        mockMvc.perform(multipart(HttpMethod.PUT, "/api/records/" + id + "/documents/TRANSCRIPT")
                        .file(new MockMultipartFile("file", "transkript.pdf", "application/pdf",
                                "bu bir PDF değil".getBytes(StandardCharsets.UTF_8)))
                        .with(user("UYE_1")).with(csrf()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail", Matchers.containsString("Sadece PDF ya da DOCX")));
        getAs("/api/records/" + id + "/documents").andExpect(jsonPath("$.documents.length()").value(0));
    }

    @Test
    void sameStudentEndpointAcceptsPostJsonBody() throws Exception {
        long first = createRecord("Aynı Öğrenci Bir");
        long second = createRecord("Aynı Öğrenci İki");

        mockMvc.perform(post("/api/records/same-student")
                        .with(user("UYE_1")).with(csrf())
                        .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                        .content("{\"tcNo\":\"10000000146\",\"excludeId\":" + second + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == " + first + ")].tcMasked").value("100•••••146"))
                .andExpect(jsonPath("$[?(@.id == " + second + ")]").isEmpty());
    }
}
