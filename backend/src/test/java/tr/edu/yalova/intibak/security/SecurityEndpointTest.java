package tr.edu.yalova.intibak.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import tr.edu.yalova.intibak.common.ClockConfig;
import tr.edu.yalova.intibak.curriculum.CurriculumPlanRepository;
import tr.edu.yalova.intibak.curriculum.CurriculumService;
import tr.edu.yalova.intibak.curriculum.PlanController;
import tr.edu.yalova.intibak.grade.GradeTableController;
import tr.edu.yalova.intibak.grade.GradeTableRepository;
import tr.edu.yalova.intibak.grade.GradeTableService;
import tr.edu.yalova.intibak.institution.InstitutionController;
import tr.edu.yalova.intibak.institution.InstitutionService;
import org.springframework.test.util.ReflectionTestUtils;
import tr.edu.yalova.intibak.record.DocumentKind;
import tr.edu.yalova.intibak.record.IntibakDocument;
import tr.edu.yalova.intibak.record.IntibakRecord;
import tr.edu.yalova.intibak.record.IntibakRecordRepository;
import tr.edu.yalova.intibak.record.RecordController;
import tr.edu.yalova.intibak.record.RecordDocumentController;
import tr.edu.yalova.intibak.record.RecordDocumentService;
import tr.edu.yalova.intibak.record.RecordService;
import tr.edu.yalova.intibak.record.RecordWordService;
import tr.edu.yalova.intibak.setting.ActiveYearController;
import tr.edu.yalova.intibak.setting.ActiveYearService;
import tr.edu.yalova.intibak.system.HealthController;
import tr.edu.yalova.intibak.transfer.TransferTypeController;
import tr.edu.yalova.intibak.transfer.TransferTypeFixtures;
import tr.edu.yalova.intibak.transfer.TransferTypeRepository;
import tr.edu.yalova.intibak.transfer.TransferTypeService;
import tr.edu.yalova.intibak.user.AppUser;
import tr.edu.yalova.intibak.user.Role;
import tr.edu.yalova.intibak.user.UserController;
import tr.edu.yalova.intibak.user.UserResponse;
import tr.edu.yalova.intibak.user.UserService;

/**
 * Güvenlik ve API sözleşme testleri (test planı SEC-01, API-02/03/05/06/14/16/17/18).
 * Gerçek SecurityConfig + ApiExceptionHandler + RecordService ile veritabanı gerekmeden çalışır.
 */
@WebMvcTest({
        AuthController.class,
        UserController.class,
        HealthController.class,
        RecordController.class,
        RecordDocumentController.class,
        PlanController.class,
        GradeTableController.class,
        TransferTypeController.class,
        ActiveYearController.class,
        InstitutionController.class
})
@Import({SecurityConfig.class, RecordService.class, ClockConfig.class})
class SecurityEndpointTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private LoginService loginService;

    @MockitoBean
    private UserService userService;

    @MockitoBean
    private JdbcTemplate jdbcTemplate;

    @MockitoBean
    private IntibakRecordRepository recordRepository;

    @MockitoBean
    private GradeTableRepository gradeTableRepository;

    @MockitoBean
    private CurriculumPlanRepository curriculumPlanRepository;

    @MockitoBean
    private TransferTypeRepository transferTypeRepository;

    @MockitoBean
    private RecordWordService recordWordService;

    @MockitoBean
    private RecordDocumentService recordDocumentService;

    @MockitoBean
    private CurriculumService curriculumService;

    @MockitoBean
    private GradeTableService gradeTableService;

    @MockitoBean
    private TransferTypeService transferTypeService;

    @MockitoBean
    private ActiveYearService activeYearService;

    @MockitoBean
    private InstitutionService institutionService;

    /** SEC-01: korumalı bütün GET uç noktaları giriş olmadan 401 döner. */
    @ParameterizedTest(name = "GET {0} -> 401 (girişsiz)")
    @ValueSource(strings = {
            "/api/records",
            "/api/plans",
            "/api/grade-tables",
            "/api/transfer-types",
            "/api/users",
            "/api/settings/active-year",
            "/api/universities",
            "/api/auth/me"
    })
    void protectedGetEndpointsRequireAuthentication(String path) throws Exception {
        mockMvc.perform(get(path)).andExpect(status().isUnauthorized());
    }

    /** SEC-01, API-18: açık uç noktalar (/api/health, /api/auth/roles, /api/auth/csrf) girişsiz çalışır. */
    @Test
    void publicEndpointsAreAccessibleWithoutLogin() throws Exception {
        when(jdbcTemplate.queryForObject(anyString(), eq(String.class))).thenReturn("17.6");

        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));

        mockMvc.perform(get("/api/auth/roles"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(4));

        mockMvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isNoContent());
    }

    /** API-18: veritabanı hatasında /api/health 500 döner ve iç hata ayrıntısı sızdırmaz. */
    @Test
    void healthEndpointHidesInternalErrorWhenDatabaseIsUnavailable() throws Exception {
        when(jdbcTemplate.queryForObject(anyString(), eq(String.class)))
                .thenThrow(new DataAccessResourceFailureException("Connection refused: postgres:5432"));

        mockMvc.perform(get("/api/health"))
                .andExpect(status().isInternalServerError())
                .andExpect(content().string(not(containsString("postgres:5432"))))
                .andExpect(content().string(not(containsString("Connection refused"))));
    }

    /** API-02: giriş yapılmışken GET /api/auth/me kullanıcının görünen adını döner. */
    @Test
    void authMeReturnsDisplayNameWhenAuthenticated() throws Exception {
        when(userService.get(Role.KOMISYON_BASKANI))
                .thenReturn(new UserResponse(Role.KOMISYON_BASKANI, "Komisyon Başkanı", "Prof. Dr. Başkan", true));

        mockMvc.perform(get("/api/auth/me").with(user("KOMISYON_BASKANI")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("KOMISYON_BASKANI"))
                .andExpect(jsonPath("$.displayName").value("Prof. Dr. Başkan"));
    }

    /** API-03: POST /api/auth/logout 204 döner ve oturumu geçersiz kılar; sonraki istekler 401 alır. */
    @Test
    void logoutReturns204AndInvalidatesSession() throws Exception {
        AppUser appUser = mock(AppUser.class);
        when(appUser.getRole()).thenReturn(Role.UYE_1);
        when(appUser.getDisplayName()).thenReturn("Dr. Öğr. Üyesi Bir");
        when(appUser.hasPassword()).thenReturn(true);
        when(loginService.login(eq(Role.UYE_1), eq("dogru-sifre"), anyString())).thenReturn(new LoginService.LoginResult(appUser, false));
        when(userService.get(Role.UYE_1))
                .thenReturn(new UserResponse(Role.UYE_1, "Üye 1", "Dr. Öğr. Üyesi Bir", true));
        when(recordRepository.findByStatusNotOrderByCreatedAtDesc(any())).thenReturn(List.of());

        MvcResult login = mockMvc.perform(post("/api/auth/login").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"UYE_1\",\"password\":\"dogru-sifre\"}"))
                .andExpect(status().isOk())
                .andReturn();
        MockHttpSession session = (MockHttpSession) login.getRequest().getSession(false);
        assertThat(session).isNotNull();

        mockMvc.perform(get("/api/records").session(session)).andExpect(status().isOk());

        mockMvc.perform(post("/api/auth/logout").session(session).with(csrf()))
                .andExpect(status().isNoContent());

        assertThat(session.isInvalid()).isTrue();
        mockMvc.perform(get("/api/records").session(session)).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/auth/me").session(session)).andExpect(status().isUnauthorized());
    }

    /** API-05: POST /api/records/evaluate yarım/eksik satırlarla hata vermez (200) ve kayıt oluşturmaz. */
    @Test
    void evaluateAcceptsIncompleteRowsLenientlyWithoutSaving() throws Exception {
        String body = """
                {
                  "matches": [
                    {
                      "counted": true,
                      "incoming": [{"name": "Fizik", "language": "TR", "grade": ""}],
                      "yalova": [{"code": "BSM103", "name": "Fizik 1", "credit": 4, "language": "TR"}]
                    }
                  ]
                }
                """;

        mockMvc.perform(post("/api/records/evaluate").with(user("UYE_1")).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.matches.length()").value(1))
                .andExpect(jsonPath("$.matches[0].problems").isNotEmpty())
                .andExpect(jsonPath("$.placement.classLevel").value(1));

        verify(recordRepository, never()).save(any());
    }

    /** API-06: POST /api/records confirmed=false ile 400 döner ve kayıt oluşturmaz. */
    @Test
    void createRecordRequiresConfirmationCheckbox() throws Exception {
        when(userService.displayNameOf(any())).thenReturn("Üye 1");
        when(transferTypeRepository.findById(TransferTypeFixtures.YATAY_ID))
                .thenReturn(Optional.of(TransferTypeFixtures.yatay()));

        String body = """
                {
                  "tcNo": "10000000146",
                  "fullName": "Deneme Öğrenci",
                  "transferTypeId": 1,
                  "university": "Ankara Üniversitesi",
                  "facultyDepartment": "Mühendislik Fakültesi",
                  "registrationDate": "2026-09-15",
                  "matches": [],
                  "confirmed": false
                }
                """;

        mockMvc.perform(post("/api/records").with(user("UYE_1")).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value(containsString("Onaylıyorum")));

        verify(recordRepository, never()).save(any());
    }

    /** API-14: POST /api/plans/import boş ya da eksik dosya ile 400 döner. */
    @Test
    void planImportRejectsEmptyOrMissingFile() throws Exception {
        MockMultipartFile emptyFile = new MockMultipartFile(
                "file", "plan.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                new byte[0]);

        mockMvc.perform(multipart("/api/plans/import").file(emptyFile)
                        .param("startYear", "2026")
                        .with(user("UYE_1")).with(csrf()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Dosya seçilmedi ya da dosya boş."));

        mockMvc.perform(multipart("/api/plans/import")
                        .param("startYear", "2026")
                        .with(user("UYE_1")).with(csrf()))
                .andExpect(status().isBadRequest());
    }

    /** API-16: geçersiz rol enum değeri (/api/users/ADMIN/display-name) 400 ve Türkçe mesaj döner. */
    @ParameterizedTest
    @ValueSource(strings = {"ADMIN", "uye_2"})
    void invalidRoleEnumReturns400WithTurkishMessage(String invalidRole) throws Exception {
        mockMvc.perform(put("/api/users/" + invalidRole + "/display-name")
                        .with(user("UYE_1")).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"displayName\":\"Dr. Deneme\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Adresteki \"role\" değeri geçersiz."));

        verify(userService, never()).updateDisplayName(any(), any());
    }

    /** API-17 (karar S7): kullanıcı kendi rolünün şifresini sıfırlayabilir (204). */
    @Test
    void userCanResetOwnPassword() throws Exception {
        mockMvc.perform(post("/api/users/UYE_1/reset-password")
                        .with(user("UYE_1")).with(csrf()))
                .andExpect(status().isNoContent());

        verify(userService).resetPassword(Role.UYE_1);
    }

    /** KVKK: same-student ham TC Kimlik No'yu query string yerine POST JSON gövdesinden alır. */
    @Test
    void sameStudentUsesPostJsonBodyInsteadOfQueryParam() throws Exception {
        Instant now = Instant.parse("2026-12-01T10:00:00Z");
        IntibakRecord kept = new IntibakRecord(new IntibakRecord.StudentInfo("10000000146", "Deneme Öğrenci",
                TransferTypeFixtures.yatay(), "Ankara Üniversitesi", "Mühendislik Fakültesi",
                LocalDate.of(2026, 9, 15), tr.edu.yalova.intibak.record.PrepStatus.UNKNOWN,
                tr.edu.yalova.intibak.record.DepartmentLanguage.UNKNOWN), "Üye 1", now);
        ReflectionTestUtils.setField(kept, "id", 3L);
        IntibakRecord excluded = new IntibakRecord(new IntibakRecord.StudentInfo("10000000146", "Deneme Öğrenci",
                TransferTypeFixtures.yatay(), "Ege Üniversitesi", "Mühendislik Fakültesi",
                LocalDate.of(2026, 9, 15), tr.edu.yalova.intibak.record.PrepStatus.UNKNOWN,
                tr.edu.yalova.intibak.record.DepartmentLanguage.UNKNOWN), "Üye 1", now);
        ReflectionTestUtils.setField(excluded, "id", 5L);
        when(recordRepository.findByTcNoOrderByCreatedAtAsc("10000000146")).thenReturn(List.of(kept, excluded));

        mockMvc.perform(post("/api/records/same-student")
                        .with(user("UYE_1")).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"tcNo\":\"10000000146\",\"excludeId\":5}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(3))
                .andExpect(jsonPath("$[0].tcMasked").value("100•••••146"))
                .andExpect(jsonPath("$[0].university").value("Ankara Üniversitesi"));

        // Boş gövde ya da geçersiz/boş TC boş liste döner.
        mockMvc.perform(post("/api/records/same-student")
                        .with(user("UYE_1")).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"tcNo\":\"   \",\"excludeId\":null}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        // Eski GET uç noktası artık çalışmaz.
        mockMvc.perform(get("/api/records/same-student?tc=10000000146").with(user("UYE_1")))
                .andExpect(status().is4xxClientError());
    }

    /** Satır içi PDF yanıtlarında Content-Security-Policy: sandbox başlığı eklenir. */
    @Test
    void inlinePdfDocumentResponseIncludesSandboxCspHeader() throws Exception {
        byte[] pdf = "%PDF-1.7 test".getBytes(java.nio.charset.StandardCharsets.US_ASCII);
        IntibakDocument doc = new IntibakDocument(1L, DocumentKind.TRANSCRIPT, "transkript.pdf", "application/pdf",
                pdf, "Üye 1", Instant.parse("2026-12-01T10:00:00Z"));
        when(recordDocumentService.file(1L, DocumentKind.TRANSCRIPT)).thenReturn(doc);

        mockMvc.perform(get("/api/records/1/documents/TRANSCRIPT/file").with(user("UYE_1")))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andExpect(header().string("Content-Security-Policy", "sandbox"));
    }
}
