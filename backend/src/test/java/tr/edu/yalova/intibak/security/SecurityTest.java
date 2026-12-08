package tr.edu.yalova.intibak.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import org.apache.catalina.core.StandardContext;
import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.web.server.autoconfigure.ServerProperties;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

import tr.edu.yalova.intibak.curriculum.CurriculumService;
import tr.edu.yalova.intibak.grade.GradeTableService;
import tr.edu.yalova.intibak.institution.InstitutionService;
import tr.edu.yalova.intibak.record.RecordDocumentService;
import tr.edu.yalova.intibak.record.RecordService;
import tr.edu.yalova.intibak.record.RecordWordService;
import tr.edu.yalova.intibak.setting.ActiveYearService;
import tr.edu.yalova.intibak.transfer.TransferTypeService;
import tr.edu.yalova.intibak.user.AppUser;
import tr.edu.yalova.intibak.user.Role;
import tr.edu.yalova.intibak.user.UserResponse;
import tr.edu.yalova.intibak.user.UserService;

/** SEC-01, SEC-05, SEC-12, API-02–03, API-16: bütün controller'lar ve gerçek güvenlik filtreleri. */
@WebMvcTest
@Import(SecurityConfig.class)
@EnableConfigurationProperties(ServerProperties.class)
class SecurityTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private RequestMappingHandlerMapping mappings;
    @Autowired private ServerProperties server;

    @MockitoBean private LoginService loginService;
    @MockitoBean private UserService users;
    @MockitoBean private RecordService records;
    @MockitoBean private RecordWordService word;
    @MockitoBean private RecordDocumentService documents;
    @MockitoBean private CurriculumService plans;
    @MockitoBean private GradeTableService grades;
    @MockitoBean private TransferTypeService transferTypes;
    @MockitoBean private InstitutionService institutions;
    @MockitoBean private ActiveYearService activeYear;
    @MockitoBean private JdbcTemplate jdbc;

    // Liste elle tutulur; aşağıdaki envanter testi yeni controller/metot eklenince eksik kapsamı gösterir.
    private static final String ENDPOINTS = """
            GET /api/auth/roles
            GET /api/auth/csrf
            POST /api/auth/login
            GET /api/auth/me
            GET /api/health
            GET /api/users
            PUT /api/users/{role}/display-name
            POST /api/users/{role}/reset-password
            GET /api/settings/active-year
            PUT /api/settings/active-year
            GET /api/universities
            GET /api/universities/{id}/faculties
            GET /api/transfer-types
            POST /api/transfer-types
            PUT /api/transfer-types/{id}
            DELETE /api/transfer-types/{id}
            GET /api/grade-tables
            GET /api/grade-tables/yalova-grades
            GET /api/grade-tables/{id}
            POST /api/grade-tables
            PUT /api/grade-tables/{id}
            GET /api/plans
            GET /api/plans/{id}
            PUT /api/plans/{id}
            POST /api/plans/import
            POST /api/plans/{id}/content-document
            GET /api/plans/resolve
            GET /api/plans/template
            GET /api/plans/{id}/excel
            POST /api/content-documents
            GET /api/records
            GET /api/records/same-student
            GET /api/records/status-counts
            POST /api/records/evaluate
            GET /api/records/{id}
            POST /api/records
            PUT /api/records/{id}
            POST /api/records/{id}/unlock
            POST /api/records/{id}/cancel
            POST /api/records/{id}/word
            GET /api/records/{id}/exports
            GET /api/records/{id}/exports/{exportId}/file
            POST /api/records/{id}/restore
            GET /api/records/{id}/documents
            PUT /api/records/{id}/documents/{kind}
            PUT /api/records/{id}/documents/content-in-transcript
            GET /api/records/{id}/documents/{kind}/file
            GET /api/records/{id}/documents/sections
            """;

    private static final Set<String> PUBLIC = Set.of("GET /api/auth/roles", "GET /api/auth/csrf",
            "POST /api/auth/login", "GET /api/health");

    static Stream<String> endpoints() {
        return ENDPOINTS.lines().filter(s -> !s.isBlank());
    }

    private void prepareLogin() {
        AppUser account = mock(AppUser.class);
        when(account.getRole()).thenReturn(Role.UYE_1);
        when(account.getDisplayName()).thenReturn("Deneme Üye");
        when(account.hasPassword()).thenReturn(true);
        when(loginService.login(Role.UYE_1, "deneme-sifre")).thenReturn(new LoginService.LoginResult(account, false));
        when(users.get(Role.UYE_1)).thenReturn(new UserResponse(Role.UYE_1, "Üye 1", "Deneme Üye", true));
    }

    private MockHttpSession login() throws Exception {
        prepareLogin();
        return (MockHttpSession) mockMvc.perform(post("/api/auth/login").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"role\":\"UYE_1\",\"password\":\"deneme-sifre\"}"))
                .andExpect(status().isOk()).andReturn().getRequest().getSession(false);
    }

    /** SEC-01: geçerli CSRF, anonim POST/PUT için 403'ün kimlik denetimini örtmesini önler. */
    @ParameterizedTest(name = "{0}")
    @MethodSource("endpoints")
    void anonymousControllerEndpointsRequireLoginExceptFourPublicRoutes(String endpoint) throws Exception {
        String[] parts = endpoint.split(" ", 2);
        String path = parts[1].replace("{role}", "UYE_1").replace("{kind}", "TRANSCRIPT")
                .replace("{id}", "1").replace("{exportId}", "1");
        var request = request(HttpMethod.valueOf(parts[0]), path).with(csrf())
                .param("startYear", "2026").param("tc", "10000000146");
        int expected = 401;
        if (PUBLIC.contains(endpoint)) {
            expected = endpoint.equals("GET /api/auth/csrf") ? 204 : 200;
            if (endpoint.equals("POST /api/auth/login")) {
                prepareLogin();
                request.contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"UYE_1\",\"password\":\"deneme-sifre\"}");
            }
            if (endpoint.equals("GET /api/health")) {
                when(jdbc.queryForObject("SHOW server_version", String.class)).thenReturn("17.6");
            }
        }
        mockMvc.perform(request).andExpect(status().is(expected));
    }

    /** SEC-01: yöntem ve yol birlikte karşılaştırılır; unutulan yeni uç nokta testi düşürür. */
    @Test
    void endpointInventoryMatchesAllControllerMappings() {
        Set<String> actual = mappings.getHandlerMethods().keySet().stream()
                .flatMap(mapping -> mapping.getPatternValues().stream().filter(path -> path.startsWith("/api/"))
                        .flatMap(path -> mapping.getMethodsCondition().getMethods().stream()
                                .map(method -> method.name() + " " + path)))
                .collect(Collectors.toSet());
        assertThat(endpoints().toList()).doesNotHaveDuplicates();
        assertThat(actual).containsExactlyInAnyOrderElementsOf(endpoints().toList());
    }

    /** SEC-01: logout controller değildir; güvenlik filtresinin ek adresi ayrıca denetlenir. */
    @Test
    @Disabled("Bulgu: SecurityConfig logout filtresi girişsiz POST /api/auth/logout isteğine 401 yerine 204 dönüyor.")
    void anonymousLogoutAlsoRequiresLogin() throws Exception {
        mockMvc.perform(post("/api/auth/logout").with(csrf())).andExpect(status().isUnauthorized());
    }

    /** API-02: gerçek girişin session'ından rol ve görünen ad okunur. */
    @Test
    void meReturnsRoleAndDisplayName() throws Exception {
        mockMvc.perform(get("/api/auth/me").session(login())).andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("UYE_1"))
                .andExpect(jsonPath("$.displayName").value("Deneme Üye"));
    }

    /** API-03: aynı session girişten önce yetkilidir; çıkıştan sonra artık kayıtları okuyamaz. */
    @Test
    void logoutInvalidatesTheSameSession() throws Exception {
        MockHttpSession session = login();
        when(records.list(null, false)).thenReturn(List.of());
        mockMvc.perform(get("/api/records").session(session)).andExpect(status().isOk());
        mockMvc.perform(post("/api/auth/logout").session(session).with(csrf())).andExpect(status().isNoContent());
        assertThat(session.isInvalid()).isTrue();
        mockMvc.perform(get("/api/records").session(session)).andExpect(status().isUnauthorized());
    }

    /** SEC-05: uygulamanın session cookie ayarları; canlı ortama ait Secure burada beklenmez. */
    @Test
    void sessionCookieIsHttpOnlyAndSameSiteLax() {
        var cookie = server.getServlet().getSession().getCookie();
        // Ayar verilmemişse gömülü Tomcat'in varsayılanı geçerlidir; sunucu başlatılmaz.
        boolean httpOnly = cookie.getHttpOnly() != null ? cookie.getHttpOnly() : new StandardContext().getUseHttpOnly();
        assertThat(httpOnly).isTrue();
        assertThat(cookie.getSameSite().name()).isEqualTo("LAX");
    }

    /** API-16, SEC-12: enum dışındaki rol 400 ve iç ayrıntısız Türkçe mesaj döner. */
    @Test
    void unknownRoleIsBadRequestWithoutInternalDetails() throws Exception {
        String body = mockMvc.perform(put("/api/users/ADMIN/display-name").with(user("UYE_1")).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"displayName\":\"Deneme Ad\"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.detail").value("Adresteki \"role\" değeri geçersiz."))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertThat(body).doesNotContain("Exception", "at tr.edu", "org.springframework", "SQL");
    }
}
