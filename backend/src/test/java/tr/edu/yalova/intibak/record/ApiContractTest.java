package tr.edu.yalova.intibak.record;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.poi.util.LocaleUtil;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import tools.jackson.databind.ObjectMapper;
import tr.edu.yalova.intibak.PostgresTestConfig;
import tr.edu.yalova.intibak.curriculum.CurriculumPlan;
import tr.edu.yalova.intibak.curriculum.CurriculumPlanRepository;
import tr.edu.yalova.intibak.setting.ActiveYearService;

/** API-05–08, API-11, API-14–15, SEC-07–11, KVKK-02: gerçek PostgreSQL ve HTTP sözleşmesi. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(PostgresTestConfig.class)
@Transactional
@ExtendWith(OutputCaptureExtension.class)
class ApiContractTest {

    private static final String TC = "10000000146";

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper json;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private CurriculumPlanRepository plans;
    @Autowired private ActiveYearService activeYear;

    // Her test kendi kaydını açar; test işlemi bitince yalnız container'daki değişiklikler geri alınır.
    private String input(String fullName, boolean confirmed) {
        return json.writeValueAsString(Map.of("tcNo", TC, "fullName", fullName, "transferTypeId", 1,
                "university", "Deneme Üniversitesi", "facultyDepartment", "Deneme Bölümü",
                "registrationDate", "2025-09-15", "confirmed", confirmed));
    }

    private long createRecord(String name) throws Exception {
        String body = mockMvc.perform(post("/api/records").with(user("UYE_1")).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(input(name, true)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        return json.readTree(body).get("id").asLong();
    }

    private ResultActions getAs(String path) throws Exception {
        return mockMvc.perform(get(path).with(user("UYE_1")));
    }

    private ResultActions action(long id, String action) throws Exception {
        return mockMvc.perform(post("/api/records/" + id + "/" + action).with(user("UYE_1")).with(csrf()));
    }

    private ResultActions upload(long id, String kind, String name, byte[] bytes) throws Exception {
        return mockMvc.perform(multipart(HttpMethod.PUT, "/api/records/" + id + "/documents/" + kind)
                .file(new MockMultipartFile("file", name, "application/octet-stream", bytes))
                .with(user("UYE_1")).with(csrf()));
    }

    private byte[] pdf() throws IOException {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            document.addPage(new PDPage());
            document.save(out);
            return out.toByteArray();
        }
    }

    /** API-05: boş Yalova dersi, boş not ve tamamen boş satır önizlenir; kayıt sayısı değişmez. */
    @ParameterizedTest
    @ValueSource(strings = {
            "{\"incoming\":[{\"name\":\"Fizik\",\"credit\":4,\"grade\":\"85\"}],\"yalova\":[]}",
            "{\"incoming\":[{\"name\":\"Fizik\",\"credit\":4,\"grade\":\"\"}],\"yalova\":[{\"name\":\"Fizik\",\"credit\":4}]}",
            "{\"incoming\":[{}],\"yalova\":[{}]}"
    })
    void incompleteEvaluationDoesNotPersistRecords(String row) throws Exception {
        createRecord("Önizleme Öncesi");
        Long before = jdbc.queryForObject("SELECT count(*) FROM intibak_record", Long.class);
        mockMvc.perform(post("/api/records/evaluate").with(user("UYE_1")).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"matches\":[" + row + "]}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.matches.length()").value(1));
        assertThat(jdbc.queryForObject("SELECT count(*) FROM intibak_record", Long.class)).isEqualTo(before);
    }

    /** API-06: diğer alanlar geçerliyken yalnız eksik onay 400 üretir. */
    @Test
    void unconfirmedRecordIsRejectedInTurkish() throws Exception {
        mockMvc.perform(post("/api/records").with(user("UYE_1")).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(input("Onaysız Öğrenci", false)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Kaydetmek için \"Kontrol ettim / Onaylıyorum\" kutusu işaretlenmeli."));
    }

    /** API-07: güncel sürüm gönderilir; reddin nedeni eksik sürüm değil iptal durumudur. */
    @Test
    void cancelledRecordCannotBeUpdated() throws Exception {
        long id = createRecord("İptal Güncelleme");
        String cancelled = action(id, "cancel").andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        var body = json.readTree(input("Değişmiş Ad", true)).deepCopy();
        ((tools.jackson.databind.node.ObjectNode) body).put("version", json.readTree(cancelled).get("version").asLong());
        mockMvc.perform(put("/api/records/" + id).with(user("UYE_1")).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("İptal edilmiş kayıt değiştirilemez. Önce iptali geri alın."));
    }

    /** API-08: hem yeni hem Word'e aktarılmış kayıt iptalden önceki durumuna döner. */
    @ParameterizedTest
    @ValueSource(booleans = {false, true})
    void cancelHidesRecordAndRestoreReturnsPreviousStatus(boolean exported) throws Exception {
        long id = createRecord("İptal Geri Alma");
        if (exported) {
            action(id, "word").andExpect(status().isOk());
        }
        String previous = exported ? "WORDE_AKTARILDI" : "OLUSTURULUYOR";
        action(id, "cancel").andExpect(status().isOk()).andExpect(jsonPath("$.status").value("IPTAL"));
        getAs("/api/records?includeCancelled=false").andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == " + id + ")]").isEmpty());
        getAs("/api/records?includeCancelled=true").andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == " + id + ")].status").value("IPTAL"));
        action(id, "restore").andExpect(status().isOk()).andExpect(jsonPath("$.status").value(previous));
        getAs("/api/records?includeCancelled=false").andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == " + id + ")].status").value(previous));
    }

    /** API-11: multipart isteğinde geçersiz belge türü 500'e dönüşmez. */
    @Test
    void unknownDocumentKindIsBadRequest() throws Exception {
        upload(createRecord("Belge Türü"), "XYZ", "belge.pdf", "%PDF-1.4".getBytes(StandardCharsets.US_ASCII))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Adresteki \"kind\" değeri geçersiz."));
    }

    /** API-14: yıl mevcut ama dosya parçası yok. */
    @Test
    void planImportWithoutFileIsBadRequest() throws Exception {
        mockMvc.perform(multipart("/api/plans/import").param("startYear", "2026")
                        .with(user("UYE_1")).with(csrf()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("İstek geçersiz (HTTP 400)."));
    }

    /** API-15: istemci aktif yılı startYear ile yollar; tam yıl yoksa en yakın eski plan seçilir. */
    @Test
    void resolveUsesRequestedActiveYearAndNearestOlderPlan() throws Exception {
        plans.saveAndFlush(new CurriculumPlan(2071, "Üye 1", Instant.now()));
        long expected = plans.saveAndFlush(new CurriculumPlan(2073, "Üye 1", Instant.now())).getId();
        plans.saveAndFlush(new CurriculumPlan(2075, "Üye 1", Instant.now()));
        activeYear.set(2074, "Üye 1");
        String year = getAs("/api/settings/active-year").andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        getAs("/api/plans/resolve?startYear=" + json.readTree(year).get("startYear").asInt())
                .andExpect(status().isOk()).andExpect(jsonPath("$.requestedYear").value(2074))
                .andExpect(jsonPath("$.planId").value(expected)).andExpect(jsonPath("$.planStartYear").value(2073))
                .andExpect(jsonPath("$.exact").value(false));
        getAs("/api/plans/resolve?startYear=2073").andExpect(status().isOk())
                .andExpect(jsonPath("$.planId").value(expected)).andExpect(jsonPath("$.exact").value(true));
    }

    /** API ortak 404, SEC-12: var olmayan nesneler Türkçe ProblemDetail döner. */
    @ParameterizedTest
    @CsvSource({
            "GET, /api/records/9223372036854775807, Kayıt bulunamadı.",
            "GET, /api/plans/9223372036854775807, Ders planı bulunamadı.",
            "GET, /api/grade-tables/9223372036854775807, Not tablosu bulunamadı.",
            "DELETE, /api/transfer-types/9223372036854775807, Kayıt türü bulunamadı."
    })
    void missingResourceReturnsTurkish404(String method, String path, String detail) throws Exception {
        String body = mockMvc.perform(request(HttpMethod.valueOf(method), path).with(user("UYE_1")).with(csrf()))
                .andExpect(status().isNotFound()).andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value(detail)).andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertThat(body).doesNotContain("Exception", "at tr.edu", "org.springframework", "SQL");
    }

    /** SEC-07: önce aramada görünen gerçek bir kayıt vardır; SQL metni bütün kayıtları getirmez. */
    @Test
    void sqlInjectionTextDoesNotMatchOtherRecords() throws Exception {
        long id = createRecord("Arama Kontrol");
        getAs("/api/records?q=Arama Kontrol").andExpect(jsonPath("$[?(@.id == " + id + ")]").isNotEmpty());
        mockMvc.perform(get("/api/records").param("q", "' OR 1=1 --").with(user("UYE_1")))
                .andExpect(status().isOk()).andExpect(content().json("[]"));
    }

    /**
     * SEC-08, SEC-09: API'de kullanıcı metni aynen döner; Word'de ad-soyad büyük harfe çevrilir (Türkçe kurallarla) ama
     * metin olduğu gibi kalır, etiket gibi işlenmez.
     */
    @ParameterizedTest
    @ValueSource(strings = {"<img src=x onerror=alert(1)>", "{{tcNo}}"})
    void studentNameRemainsLiteralInApiAndWord(String name) throws Exception {
        long id = createRecord(name);
        getAs("/api/records/" + id).andExpect(status().isOk()).andExpect(jsonPath("$.fullName").value(name));
        byte[] bytes = action(id, "word").andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        // Ad şablondaki "büyük harf" biçimiyle görünür; POI bu biçimi bilgisayarın diliyle uygular (İngilizce makinede
        // i -> I). Word belgeyi Türkçe gösterdiği için test de Türkçe okur; yoksa CI'da kalır, yerelde geçer.
        java.util.Locale previous = LocaleUtil.getUserLocale();
        LocaleUtil.setUserLocale(java.util.Locale.forLanguageTag("tr"));
        try (XWPFDocument doc = new XWPFDocument(new ByteArrayInputStream(bytes))) {
            assertThat(doc.getTables().stream().flatMap(t -> t.getRows().stream())
                    .flatMap(r -> r.getTableCells().stream()).map(c -> c.getText()).toList())
                    .anySatisfy(text -> assertThat(text).contains(name.toUpperCase(java.util.Locale.forLanguageTag("tr"))));
        } finally {
            LocaleUtil.setUserLocale(previous);
        }
    }

    /** SEC-10 / UP-03–04: ZIP/PDF imzaları uzantıyla çelişirse 400 ve Türkçe açıklama. */
    @ParameterizedTest
    @ValueSource(strings = {"belge.pdf", "belge.docx"})
    void mismatchedZipAndPdfUploadsAreRejected(String name) throws Exception {
        byte[] bytes;
        if (name.endsWith(".pdf")) {
            try (ByteArrayOutputStream out = new ByteArrayOutputStream(); ZipOutputStream zip = new ZipOutputStream(out)) {
                zip.putNextEntry(new ZipEntry("deneme.txt"));
                zip.write("deneme".getBytes(StandardCharsets.UTF_8));
                zip.closeEntry();
                zip.finish();
                bytes = out.toByteArray();
            }
        } else {
            bytes = pdf();
        }
        long id = createRecord("Uzantı Kontrol");
        upload(id, "TRANSCRIPT", name, bytes).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail", containsString("Sadece PDF ya da DOCX")));
        getAs("/api/records/" + id + "/documents").andExpect(jsonPath("$.documents").isEmpty());
    }

    /** SEC-10 / UP-14, UP-16: açılamayan PDF (yarım inmiş ya da açılış şifreli) saklanmaz, yüklerken 400 döner. */
    @ParameterizedTest
    @ValueSource(strings = {"kesik", "sifreli"})
    void pdfThatCannotBeOpenedIsRejected(String which) throws Exception {
        byte[] bytes = which.equals("kesik") ? "%PDF-1.4\n1 0 obj\n<<".getBytes(StandardCharsets.US_ASCII)
                : TestPdfs.passwordProtected();
        long id = createRecord("Açılmayan PDF");
        upload(id, "TRANSCRIPT", which + ".pdf", bytes)
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.detail", containsString("Dosya okunamadı")));
        getAs("/api/records/" + id + "/documents").andExpect(jsonPath("$.documents").isEmpty());
    }

    /** SEC-11: hem saklanan hem indirilen dosya adından dizinler çıkarılır. */
    @Test
    void uploadedFileNameCannotContainDirectoryTraversal() throws Exception {
        long id = createRecord("Dosya Adı");
        upload(id, "TRANSCRIPT", "../../etc/passwd.pdf", pdf())
                .andExpect(status().isOk()).andExpect(jsonPath("$.documents[0].fileName").value("passwd.pdf"));
        assertThat(jdbc.queryForObject("SELECT file_name FROM intibak_document WHERE record_id = ?", String.class, id))
                .isEqualTo("passwd.pdf");
        String disposition = getAs("/api/records/" + id + "/documents/TRANSCRIPT/file").andExpect(status().isOk())
                .andReturn().getResponse().getHeader("Content-Disposition");
        assertThat(ContentDisposition.parse(disposition).getFilename()).isEqualTo("passwd.pdf");
    }

    /** KVKK-02: oluşturma ve listelemede, SQL açıkken bile tam TC günlüğe yazılmaz. */
    @Test
    void creationAndListingDoNotLogFullTc(CapturedOutput output) throws Exception {
        createRecord("Günlük Kontrol");
        getAs("/api/records").andExpect(status().isOk());
        assertThat(output.getAll()).doesNotContain(TC);
    }
}
