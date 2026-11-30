package tr.edu.yalova.intibak.common;

import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import tr.edu.yalova.intibak.security.SecurityConfig;
import tr.edu.yalova.intibak.setting.ActiveYearController;
import tr.edu.yalova.intibak.setting.ActiveYearService;
import tr.edu.yalova.intibak.user.UserService;

/**
 * 0.5: bozuk istek ve beklenmeyen hata için Türkçe mesaj (A1, NUM-09, AY-07, API-19). Aktif yıl adresi örnek olarak
 * kullanılır; hata cevapları bütün adreslerde aynı yerden (ApiExceptionHandler) gelir.
 */
@WebMvcTest(ActiveYearController.class)
@Import(SecurityConfig.class)
class ApiErrorsTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ActiveYearService activeYearService;

    @MockitoBean
    private UserService userService;

    private org.springframework.test.web.servlet.ResultActions putYear(String body) throws Exception {
        return mockMvc.perform(put("/api/settings/active-year").with(user("UYE_1")).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    @Test
    void textInsteadOfNumberNamesTheField() throws Exception {
        putYear("{\"startYear\":\"abc\"}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("\"Yıl\" geçersiz: tam sayı olmalı."));
    }

    @Test
    void tooLargeNumberIsRejectedInTurkish() throws Exception {
        putYear("{\"startYear\":99999999999}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("\"Yıl\" geçersiz: sayı çok büyük."));
    }

    @Test
    void brokenJsonAndEmptyBodyGetTurkishMessages() throws Exception {
        putYear("{\"startYear\":").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value(containsString("İstek okunamadı")));
        putYear("").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("İstek boş geldi; gönderilecek bilgi yok."));
    }

    @Test
    void unexpectedErrorHidesInternalDetails() throws Exception {
        when(userService.displayNameOf(any())).thenReturn("Üye 1");
        when(activeYearService.set(anyInt(), any())).thenThrow(new IllegalStateException("SQL bağlantısı koptu: gizli"));
        putYear("{\"startYear\":2027}").andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.detail").value(ApiExceptionHandler.UNEXPECTED))
                .andExpect(content().string(not(containsString("gizli"))))
                .andExpect(content().string(not(containsString("at tr.edu"))));
    }

    @Test
    void wrongPathValueAndUnknownAddressStayClientErrors() throws Exception {
        mockMvc.perform(put("/api/settings/yok").with(user("UYE_1")).with(csrf()))
                .andExpect(status().is4xxClientError());
    }
}
