package tr.edu.yalova.intibak.user;

import java.util.List;
import java.util.Locale;

import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import tr.edu.yalova.intibak.common.BadRequestException;
import tr.edu.yalova.intibak.security.LoginRateLimiter;

/** Ayarlar > Kullanıcılar ekranının işleri: listeleme, görünen adı değiştirme, şifre sıfırlama. */
@Service
public class UserService {

    static final int MAX_DISPLAY_NAME = 200;
    private static final Locale TURKISH = Locale.forLanguageTag("tr");

    private final AppUserRepository repository;
    private final LoginRateLimiter rateLimiter;

    public UserService(AppUserRepository repository, LoginRateLimiter rateLimiter) {
        this.repository = repository;
        this.rateLimiter = rateLimiter;
    }

    @Transactional(readOnly = true)
    public List<UserResponse> list() {
        return repository.findAllByOrderByIdAsc().stream().map(UserResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public UserResponse get(Role role) {
        return UserResponse.from(find(role));
    }

    /**
     * Giriş yapan kişinin o anki görünen adı. Kayıtlara "oluşturan / değiştiren" olarak bu METİN yazılır
     * ("fatura mantığı"): rolün adı sonradan değişse de eski kayıtlar değişmez.
     */
    @Transactional(readOnly = true)
    public String displayNameOf(Authentication authentication) {
        return find(Role.valueOf(authentication.getName())).getDisplayName();
    }

    /**
     * Görünen adı değiştirir. @Transactional: metot bitince JPA, nesnede değişen alanı fark edip UPDATE'i kendisi
     * yazar (ayrıca save() çağırmaya gerek yok).
     */
    @Transactional
    public UserResponse updateDisplayName(Role role, String displayName) {
        String normalized = displayName == null ? "" : displayName.trim().replaceAll("\\s+", " ");
        if (normalized.isEmpty()) {
            throw new BadRequestException("Görünen ad boş olamaz.");
        }
        if (normalized.length() > MAX_DISPLAY_NAME) {
            throw new BadRequestException("Görünen ad en fazla " + MAX_DISPLAY_NAME + " karakter olabilir.");
        }
        // İki rol aynı adı taşıyamaz: Word imzalarında ve "son değiştiren" bilgisinde kim olduğu karışmasın.
        String key = comparable(normalized);
        for (AppUser other : repository.findAllByOrderByIdAsc()) {
            if (other.getRole() != role && comparable(other.getDisplayName()).equals(key)) {
                throw new BadRequestException(
                        "Bu görünen ad başka bir rolde kullanılıyor (" + other.getRole().label() + ").");
            }
        }
        AppUser user = find(role);
        user.setDisplayName(normalized);
        return UserResponse.from(user);
    }

    /**
     * Şifreyi sıfırlar: hash silinir (NULL). Kimse eski şifreyi göremez; hesabın sahibi girişte yazdığı yeni değeri
     * şifre olarak belirler (LoginService). 4 rol eşit yetkili olduğu için her giriş yapmış kullanıcı yapabilir.
     */
    @Transactional
    public void resetPassword(Role role) {
        find(role).setPasswordHash(null);
        // Yeni şifreyi belirleyecek kişi önceki yanlış denemeler yüzünden bekletilmesin.
        rateLimiter.clearRole(role);
    }

    // Karşılaştırma için: büyük-küçük harf (Türkçe kuralıyla: I/ı, İ/i) ve fazla boşluklar fark etmez.
    private static String comparable(String name) {
        return name.trim().replaceAll("\\s+", " ").toLowerCase(TURKISH);
    }

    // 4 satır migration ile geldiği için normalde hep bulunur; bulunamazsa veritabanı eksik kurulmuştur.
    private AppUser find(Role role) {
        return repository.findByRole(role)
                .orElseThrow(() -> new IllegalStateException("app_user tablosunda rol yok: " + role));
    }
}
