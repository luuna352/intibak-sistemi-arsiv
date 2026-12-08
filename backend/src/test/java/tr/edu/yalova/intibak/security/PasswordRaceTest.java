package tr.edu.yalova.intibak.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

import tr.edu.yalova.intibak.PostgresTestConfig;
import tr.edu.yalova.intibak.common.BadRequestException;
import tr.edu.yalova.intibak.common.LoginFailedException;
import tr.edu.yalova.intibak.user.Role;
import tr.edu.yalova.intibak.user.UserService;

/**
 * Şifre sıfırlama ve ilk şifre belirleme gerçek veritabanıyla (LG-05, LG-06, CC-02). Testler gerçek işlemlerle
 * çalışır; paylaşılan veritabanında UYE_2 satırı her testten sonra şifresiz hâle döndürülür.
 */
@SpringBootTest
@Import(PostgresTestConfig.class)
class PasswordRaceTest {

    private static final Role ROLE = Role.UYE_2;

    @Autowired
    private LoginService loginService;

    @Autowired
    private UserService userService;

    @Autowired
    private JdbcTemplate jdbc;

    @AfterEach
    void clearPassword() {
        jdbc.update("UPDATE app_user SET password_hash = NULL WHERE role = ?", ROLE.name());
    }

    private String hash() {
        return jdbc.queryForObject("SELECT password_hash FROM app_user WHERE role = ?", String.class, ROLE.name());
    }

    /** LG-05: şifresi olan hesabı başka üye sıfırlar; şifre silinir, sonraki girişte yazılan yeni şifre olur (en az 8 karakter). */
    @Test
    void resetClearsThePasswordAndTheNextLoginSetsTheNewOne() {
        assertThat(loginService.login(ROLE, "eski-sifre-1", "10.0.0.1").passwordCreated()).isTrue();
        assertThat(hash()).isNotNull();
        assertThat(loginService.login(ROLE, "eski-sifre-1", "10.0.0.1").passwordCreated()).isFalse();

        userService.resetPassword(ROLE);

        assertThat(hash()).isNull();
        // Eski şifre artık geçmez: yazılan değer yeni şifre sayılır, 8 karakterden kısaysa reddedilir ve şifre boş kalır.
        assertThatThrownBy(() -> loginService.login(ROLE, "kisa", "10.0.0.1")).isInstanceOf(BadRequestException.class);
        assertThat(hash()).isNull();

        assertThat(loginService.login(ROLE, "yeni-sifre-2", "10.0.0.1").passwordCreated()).isTrue();
        assertThat(hash()).isNotNull();
        assertThat(loginService.login(ROLE, "yeni-sifre-2", "10.0.0.1").passwordCreated()).isFalse();
        assertThatThrownBy(() -> loginService.login(ROLE, "eski-sifre-1", "10.0.0.1"))
                .isInstanceOf(LoginFailedException.class);
    }

    /** LG-06, CC-02: şifresiz hesaba aynı anda farklı şifrelerle iki giriş; yalnız biri şifreyi belirler, diğeri 401 (LoginFailedException) alır. */
    @Test
    void twoSimultaneousFirstLoginsSetOnlyOnePassword() throws Exception {
        assertThat(hash()).isNull();
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Boolean>> results = new ArrayList<>();
        try {
            for (String password : List.of("birinci-sifre", "ikinci-sifre")) {
                results.add(pool.submit(() -> {
                    start.await();
                    try {
                        return loginService.login(ROLE, password, "10.0.0." + password.length() + password.charAt(0))
                                .passwordCreated();
                    } catch (LoginFailedException e) {
                        return null;
                    }
                }));
            }
            start.countDown();
            List<Boolean> outcomes = new ArrayList<>();
            for (Future<Boolean> result : results) {
                outcomes.add(result.get(30, TimeUnit.SECONDS));
            }
            assertThat(outcomes).containsExactlyInAnyOrder(true, null);
        } finally {
            pool.shutdownNow();
        }
        // Kazanan şifre kayıtlı kalır; kaybedenin şifresi geçmez.
        String winner = results.get(0).get() != null ? "birinci-sifre" : "ikinci-sifre";
        String loser = winner.equals("birinci-sifre") ? "ikinci-sifre" : "birinci-sifre";
        assertThat(loginService.login(ROLE, winner, "10.0.0.9").passwordCreated()).isFalse();
        assertThatThrownBy(() -> loginService.login(ROLE, loser, "10.0.0.9")).isInstanceOf(LoginFailedException.class);
    }
}
