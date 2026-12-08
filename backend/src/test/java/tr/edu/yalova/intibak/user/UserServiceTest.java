package tr.edu.yalova.intibak.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.lang.reflect.Constructor;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import tr.edu.yalova.intibak.common.BadRequestException;
import tr.edu.yalova.intibak.common.TooManyRequestsException;
import tr.edu.yalova.intibak.security.LoginRateLimiter;

/** Görünen ad kuralları: boş olamaz, kırpılır, iki rolde aynı ad olamaz (test planı KU-01, KU-02, KU-11). */
class UserServiceTest {

    private AppUserRepository repository;
    private LoginRateLimiter rateLimiter;
    private UserService service;
    private AppUser baskan;
    private AppUser uye1;
    private AppUser uye2;
    private AppUser sekreter;

    @BeforeEach
    void setUp() {
        repository = mock(AppUserRepository.class);
        rateLimiter = new LoginRateLimiter(Clock.fixed(Instant.parse("2026-12-08T10:00:00Z"), ZoneOffset.UTC));
        baskan = user(Role.KOMISYON_BASKANI, "Komisyon Başkanı");
        uye1 = user(Role.UYE_1, "Dr. Öğr. Üyesi Ayşe YILMAZ");
        uye2 = user(Role.UYE_2, "Üye 2");
        sekreter = user(Role.SEKRETER, "Sekreter");
        List<AppUser> all = List.of(baskan, uye1, uye2, sekreter);
        when(repository.findAllByOrderByIdAsc()).thenReturn(all);
        all.forEach(u -> when(repository.findByRole(u.getRole())).thenReturn(Optional.of(u)));
        service = new UserService(repository, rateLimiter);
    }

    @Test
    void nameIsTrimmedAndInternalWhitespaceCollapsed() {
        service.updateDisplayName(Role.UYE_2, "  Dr.   Öğr.  Üyesi\tMehmet   KAYA  ");
        assertThat(uye2.getDisplayName()).isEqualTo("Dr. Öğr. Üyesi Mehmet KAYA");
    }

    @Test
    void paddedNameAtMaxLengthAfterNormalizationIsAccepted() {
        String exactly200 = "A".repeat(100) + " " + "B".repeat(99);
        assertThat(exactly200).hasSize(200);
        String padded = "   " + "A".repeat(100) + "    " + "B".repeat(99) + "   ";
        assertThat(padded.length()).isGreaterThan(200);

        service.updateDisplayName(Role.UYE_2, padded);
        assertThat(uye2.getDisplayName()).isEqualTo(exactly200);
    }

    @Test
    void nameExceedingMaxLengthAfterNormalizationIsRejected() {
        String tooLong = "A".repeat(201);
        assertThatThrownBy(() -> service.updateDisplayName(Role.UYE_2, tooLong))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Görünen ad en fazla 200 karakter olabilir.");
        assertThat(uye2.getDisplayName()).isEqualTo("Üye 2");
    }

    @Test
    void blankNameIsRejected() {
        assertThatThrownBy(() -> service.updateDisplayName(Role.UYE_2, "   "))
                .isInstanceOf(BadRequestException.class);
        assertThat(uye2.getDisplayName()).isEqualTo("Üye 2");
    }

    @Test
    void nameUsedByAnotherRoleIsRejectedIgnoringCaseAndSpaces() {
        for (String name : List.of("Dr. Öğr. Üyesi Ayşe YILMAZ", "  dr. öğr. üyesi ayşe yılmaz ", "SEKRETER")) {
            assertThatThrownBy(() -> service.updateDisplayName(Role.UYE_2, name))
                    .as(name)
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("başka bir rolde");
        }
        assertThat(uye2.getDisplayName()).isEqualTo("Üye 2");
    }

    @Test
    void keepingTheSameNameForTheSameRoleIsAllowed() {
        service.updateDisplayName(Role.UYE_1, "Dr. Öğr. Üyesi Ayşe YILMAZ");
        assertThat(uye1.getDisplayName()).isEqualTo("Dr. Öğr. Üyesi Ayşe YILMAZ");
    }

    /** SEC-02: şifre sıfırlanınca rolün bütün bilgisayarlardaki bekleme sayaçları silinir. */
    @Test
    void resetPasswordClearsTheRolesLoginLocks() {
        uye1.setPasswordHash("eski-hash");
        for (String pc : new String[] { "10.0.0.5", "10.0.0.9" }) {
            for (int i = 0; i < 5; i++) {
                rateLimiter.recordFailure(Role.UYE_1, pc);
            }
            assertThatThrownBy(() -> rateLimiter.checkAllowed(Role.UYE_1, pc))
                    .isInstanceOf(TooManyRequestsException.class);
        }

        service.resetPassword(Role.UYE_1);

        assertThat(uye1.hasPassword()).isFalse();
        rateLimiter.checkAllowed(Role.UYE_1, "10.0.0.5");
        rateLimiter.checkAllowed(Role.UYE_1, "10.0.0.9");
    }

    // AppUser'ın constructor'ı protected (satırları JPA üretir); testte reflection ile kuruluyor.
    private static AppUser user(Role role, String displayName) {
        try {
            Constructor<AppUser> constructor = AppUser.class.getDeclaredConstructor();
            constructor.setAccessible(true);
            AppUser u = constructor.newInstance();
            var field = AppUser.class.getDeclaredField("role");
            field.setAccessible(true);
            field.set(u, role);
            u.setDisplayName(displayName);
            return u;
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException(e);
        }
    }
}
