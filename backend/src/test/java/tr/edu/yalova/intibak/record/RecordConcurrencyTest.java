package tr.edu.yalova.intibak.record;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

import tr.edu.yalova.intibak.PostgresTestConfig;
import tr.edu.yalova.intibak.common.ConflictException;

/**
 * 0.3: gerçek veritabanıyla aynı anda çalışma (CC-01, CC-03) ve veritabanı kısıtına gelmeden yakalanan geçersiz değer
 * (DB-08). Testler gerçek işlemlerle (transaction) çalışır; her test kendi kaydını açar.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(PostgresTestConfig.class)
class RecordConcurrencyTest {

    private static final long YATAY_ID = 1L;

    @Autowired
    private RecordService records;

    @Autowired
    private RecordWordService word;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private MockMvc mockMvc;

    private static RecordService.Input input(String name, Long version) {
        return new RecordService.Input("10000000146", name, YATAY_ID, "Deneme Üniversitesi", "Deneme Bölümü",
                LocalDate.of(2026, 9, 15), null, null, null, null, List.of(), null, null, true, List.of(), null,
                List.of(), null, version);
    }

    @Test
    void secondSaveWithAnOldVersionIsRejectedAndTheFirstChangeStays() {
        // CC-01: iki kişi kaydı aynı sürümde açtı; biri kaydetti, diğeri eski sürümle kaydedemez.
        RecordService.Detail created = records.create(input("Deneme Öğrenci", null), "Üye 1");
        long opened = created.version();

        RecordService.Detail first = records.update(created.id(), input("Birinci Değişiklik", opened), "Üye 1");
        assertThat(first.version()).isGreaterThan(opened);
        // Ekrana dönen sürüm veritabanındakiyle aynı: aynı ekrandan art arda kaydetmek yanlış uyarı vermez.
        assertThat(jdbc.queryForObject("SELECT version FROM intibak_record WHERE id = ?", Long.class, created.id()))
                .isEqualTo(first.version());

        assertThatThrownBy(() -> records.update(created.id(), input("İkinci Değişiklik", opened), "Üye 2"))
                .isInstanceOf(ConflictException.class).hasMessageContaining("Üye 1 tarafından değiştirildi");
        assertThat(records.get(created.id()).fullName()).isEqualTo("Birinci Değişiklik");

        RecordService.Detail again = records.update(created.id(), input("Üçüncü Değişiklik", first.version()), "Üye 1");
        assertThat(again.fullName()).isEqualTo("Üçüncü Değişiklik");
    }

    @Test
    void twoWordExportsAtTheSameTimeGetDifferentVersions() throws Exception {
        // CC-03: aynı kayda aynı anda iki Word çıktısı. Kayıt satırı kilitlendiği için ikisi de başarılı olur ve
        // çıktılar 1, 2 diye sırayla numaralanır (UNIQUE hatası / 500 olmaz).
        long id = records.create(input("Deneme Word", null), "Üye 1").id();
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<RecordWordService.Export>> results = new ArrayList<>();
        try {
            for (String actor : List.of("Üye 1", "Üye 2")) {
                results.add(pool.submit(() -> {
                    start.await();
                    return word.export(id, actor);
                }));
            }
            start.countDown();
            for (Future<RecordWordService.Export> result : results) {
                assertThat(result.get(60, TimeUnit.SECONDS).data()).isNotEmpty();
            }
        } finally {
            pool.shutdownNow();
        }
        assertThat(jdbc.queryForList("SELECT version FROM intibak_export WHERE record_id = ? ORDER BY version",
                Integer.class, id)).containsExactly(1, 2);
    }

    @Test
    void invalidTcFromTheApiIsA400NotADatabaseError() throws Exception {
        // DB-08: 10 haneli TC API'den gelince uygulama veritabanına gitmeden 400 ve Türkçe mesaj verir.
        String body = """
                {"tcNo":"1000000014","fullName":"Deneme","transferTypeId":1,"university":"Deneme Üniversitesi",
                 "facultyDepartment":"Deneme Bölümü","registrationDate":"2026-09-15","matches":[],
                 "sourceCourses":[],"confirmed":true}""";
        mockMvc.perform(post("/api/records").with(user("UYE_1")).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").exists());
    }
}
