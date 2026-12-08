package tr.edu.yalova.intibak.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.lang.reflect.Constructor;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import tr.edu.yalova.intibak.common.BadRequestException;
import tr.edu.yalova.intibak.common.LoginFailedException;
import tr.edu.yalova.intibak.common.TooManyRequestsException;
import tr.edu.yalova.intibak.user.AppUser;
import tr.edu.yalova.intibak.user.AppUserRepository;
import tr.edu.yalova.intibak.user.Role;

/**
 * LoginService'in giriş kuralı. Veritabanı yerine sahte (mock) repository kullanılır; BCrypt gerçektir.
 */
class LoginServiceTest {

    private AppUserRepository repository;
    private final PasswordEncoder encoder = new BCryptPasswordEncoder();
    private LoginService service;
    private MutableClock clock;

    // İstek adresleri (iki ayrı bilgisayar).
    private static final String PC = "10.0.0.5";
    private static final String OTHER_PC = "10.0.0.9";

    @BeforeEach
    void setUp() {
        repository = mock(AppUserRepository.class);
        clock = new MutableClock(Instant.parse("2026-12-08T10:00:00Z"));
        service = new LoginService(repository, encoder, new LoginRateLimiter(clock));
    }

    @Test
    void correctPasswordLogsIn() {
        AppUser user = user(Role.UYE_1, encoder.encode("dogru-sifre"));
        when(repository.findByRole(Role.UYE_1)).thenReturn(Optional.of(user));

        LoginService.LoginResult result = service.login(Role.UYE_1, "dogru-sifre", PC);

        assertThat(result.user()).isSameAs(user);
        assertThat(result.passwordCreated()).isFalse();
    }

    @Test
    void wrongPasswordIsRejected() {
        when(repository.findByRole(Role.UYE_1)).thenReturn(Optional.of(user(Role.UYE_1, encoder.encode("dogru-sifre"))));

        assertThatThrownBy(() -> service.login(Role.UYE_1, "yanlis-sifre", PC)).isInstanceOf(LoginFailedException.class);
    }

    @Test
    void emptyPasswordAccountTakesTypedPasswordAsNewPassword() {
        AppUser empty = user(Role.SEKRETER, null);
        when(repository.findByRole(Role.SEKRETER)).thenReturn(Optional.of(empty));
        when(repository.setPasswordIfEmpty(eq(Role.SEKRETER), anyString())).thenReturn(1);

        LoginService.LoginResult result = service.login(Role.SEKRETER, "yeni-sifre-123", PC);

        assertThat(result.passwordCreated()).isTrue();
        // Veritabanına düz şifre değil, BCrypt hash'i yazılır ve hash yazılan şifreyle eşleşir.
        verify(repository).setPasswordIfEmpty(eq(Role.SEKRETER),
                org.mockito.ArgumentMatchers.argThat(hash -> !hash.equals("yeni-sifre-123")
                        && encoder.matches("yeni-sifre-123", hash)));
    }

    @Test
    void shortNewPasswordIsRejected() {
        when(repository.findByRole(Role.SEKRETER)).thenReturn(Optional.of(user(Role.SEKRETER, null)));

        assertThatThrownBy(() -> service.login(Role.SEKRETER, "kisa", PC))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("en az 8");
        verify(repository, never()).setPasswordIfEmpty(any(), anyString());
    }

    /** LEN-16: yeni şifrenin sınırı 8 karakter; 7 reddedilir, 8 kabul edilir. */
    @Test
    void newPasswordBoundaryIsEightCharacters() {
        when(repository.findByRole(Role.SEKRETER)).thenReturn(Optional.of(user(Role.SEKRETER, null)));
        when(repository.setPasswordIfEmpty(eq(Role.SEKRETER), anyString())).thenReturn(1);

        assertThatThrownBy(() -> service.login(Role.SEKRETER, "1234567", PC))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("en az 8");
        assertThat(service.login(Role.SEKRETER, "12345678", PC).passwordCreated()).isTrue();
    }

    @Test
    void ifSomeoneElseSetThePasswordFirstTheTypedPasswordIsChecked() {
        // İlk okumada şifre boş, ama UPDATE 0 satır değiştirir (başka bir giriş önce davrandı).
        when(repository.findByRole(Role.UYE_2)).thenReturn(
                Optional.of(user(Role.UYE_2, null)),
                Optional.of(user(Role.UYE_2, encoder.encode("digerinin-sifresi"))));
        when(repository.setPasswordIfEmpty(eq(Role.UYE_2), anyString())).thenReturn(0);

        assertThatThrownBy(() -> service.login(Role.UYE_2, "benim-sifrem-123", PC)).isInstanceOf(LoginFailedException.class);
    }

    @Test
    void missingPasswordIsRejected() {
        assertThatThrownBy(() -> service.login(Role.UYE_1, "", PC)).isInstanceOf(BadRequestException.class);
    }

    /**
     * SEC-02: aynı bilgisayardan 5 yanlış denemeden sonra o bilgisayar o rol için bekler (doğru şifre de 429 alır);
     * başka bilgisayardaki gerçek kullanıcı girebilir.
     */
    @Test
    void fiveWrongPasswordsLockOnlyThatComputerForThatRole() {
        when(repository.findByRole(Role.UYE_1)).thenReturn(Optional.of(user(Role.UYE_1, encoder.encode("dogru-sifre"))));
        for (int i = 0; i < LoginRateLimiter.MAX_ATTEMPTS; i++) {
            assertThatThrownBy(() -> service.login(Role.UYE_1, "yanlis", PC)).isInstanceOf(LoginFailedException.class);
        }

        assertThatThrownBy(() -> service.login(Role.UYE_1, "dogru-sifre", PC))
                .isInstanceOf(TooManyRequestsException.class)
                .hasMessage("Çok fazla başarısız giriş denemesi. Lütfen 5 dakika bekleyip tekrar deneyin.");
        assertThat(service.login(Role.UYE_1, "dogru-sifre", OTHER_PC).user().getRole()).isEqualTo(Role.UYE_1);
        // Aynı bilgisayardan başka role giriş etkilenmez.
        when(repository.findByRole(Role.UYE_2)).thenReturn(Optional.of(user(Role.UYE_2, encoder.encode("ikinci-sifre"))));
        assertThat(service.login(Role.UYE_2, "ikinci-sifre", PC).user().getRole()).isEqualTo(Role.UYE_2);
    }

    /** SEC-02: bekleme ilk yanlış denemeden 5 dakika sonra biter. */
    @Test
    void lockEndsAfterTheWindow() {
        when(repository.findByRole(Role.UYE_1)).thenReturn(Optional.of(user(Role.UYE_1, encoder.encode("dogru-sifre"))));
        for (int i = 0; i < LoginRateLimiter.MAX_ATTEMPTS; i++) {
            assertThatThrownBy(() -> service.login(Role.UYE_1, "yanlis", PC)).isInstanceOf(LoginFailedException.class);
        }
        clock.advance(LoginRateLimiter.WINDOW.minusSeconds(1));
        assertThatThrownBy(() -> service.login(Role.UYE_1, "dogru-sifre", PC))
                .isInstanceOf(TooManyRequestsException.class).hasMessageContaining("1 dakika");

        clock.advance(Duration.ofSeconds(1));
        assertThat(service.login(Role.UYE_1, "dogru-sifre", PC).passwordCreated()).isFalse();
    }

    /** SEC-02: başarılı giriş o bilgisayarın sayacını sıfırlar; 4 yanlış + doğru + 4 yanlış kilitlemez. */
    @Test
    void successfulLoginResetsTheCounter() {
        when(repository.findByRole(Role.UYE_1)).thenReturn(Optional.of(user(Role.UYE_1, encoder.encode("dogru-sifre"))));
        for (int round = 0; round < 2; round++) {
            for (int i = 0; i < LoginRateLimiter.MAX_ATTEMPTS - 1; i++) {
                assertThatThrownBy(() -> service.login(Role.UYE_1, "yanlis", PC))
                        .isInstanceOf(LoginFailedException.class);
            }
            assertThat(service.login(Role.UYE_1, "dogru-sifre", PC).user().getRole()).isEqualTo(Role.UYE_1);
        }
    }

    /** Testte zamanı elle ilerletmek için. */
    static final class MutableClock extends Clock {
        private Instant now;

        MutableClock(Instant now) {
            this.now = now;
        }

        void advance(Duration duration) {
            now = now.plus(duration);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }

    // AppUser'ın constructor'ı protected (satırları JPA üretir); testte nesneyi reflection ile kuruyoruz.
    private static AppUser user(Role role, String passwordHash) {
        try {
            Constructor<AppUser> constructor = AppUser.class.getDeclaredConstructor();
            constructor.setAccessible(true);
            AppUser user = constructor.newInstance();
            var roleField = AppUser.class.getDeclaredField("role");
            roleField.setAccessible(true);
            roleField.set(user, role);
            user.setDisplayName(role.label());
            user.setPasswordHash(passwordHash);
            return user;
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException(e);
        }
    }
}
