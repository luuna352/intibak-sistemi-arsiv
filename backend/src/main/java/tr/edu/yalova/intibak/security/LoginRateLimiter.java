package tr.edu.yalova.intibak.security;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import tr.edu.yalova.intibak.common.TooManyRequestsException;
import tr.edu.yalova.intibak.user.Role;

/**
 * Giriş denemesi sınırı (SEC-02): bir bilgisayardan (IP adresi) bir role 5 dakika içinde 5 yanlış şifre girilirse o
 * bilgisayar o rol için beklemeye alınır; bu sürede doğru şifre de kabul edilmez. Sayaç rol ve bilgisayar için ayrı
 * tutulur: hesaplar kişiye değil role ait olduğu için rolün tamamı kilitlenseydi, başka bilgisayardan yapılan yanlış
 * denemeler o rolün gerçek kullanıcısını da dışarıda bırakırdı. Bellekte tutulur (sunucu yeniden başlayınca sıfırlanır);
 * başarılı girişte o bilgisayarın, şifre sıfırlanınca rolün bütün sayaçları silinir.
 */
@Component
public class LoginRateLimiter {

    static final int MAX_ATTEMPTS = 5;
    static final Duration WINDOW = Duration.ofMinutes(5);
    // Sayaç tablosu bundan büyürse süresi dolmuş kayıtlar temizlenir (bellek sınırsız büyümesin).
    private static final int SWEEP_ABOVE = 1000;

    private record Key(Role role, String client) {
    }

    private final Clock clock;
    private final int maxAttempts;
    private final Duration window;
    private final Map<Key, Deque<Instant>> failures = new HashMap<>();

    @Autowired
    public LoginRateLimiter(Clock clock) {
        this(clock, MAX_ATTEMPTS, WINDOW);
    }

    LoginRateLimiter(Clock clock, int maxAttempts, Duration window) {
        this.clock = clock;
        this.maxAttempts = maxAttempts;
        this.window = window;
    }

    /** Bu bilgisayar bu rol için beklemedeyse 429 ve kaç dakika bekleneceği. */
    public synchronized void checkAllowed(Role role, String client) {
        Key key = new Key(role, normalize(client));
        Deque<Instant> attempts = failures.get(key);
        if (attempts == null) {
            return;
        }
        Instant now = Instant.now(clock);
        prune(attempts, now);
        if (attempts.isEmpty()) {
            failures.remove(key);
            return;
        }
        if (attempts.size() >= maxAttempts) {
            Duration remaining = Duration.between(now, attempts.peekFirst().plus(window));
            long minutes = Math.max(1, (remaining.toSeconds() + 59) / 60);
            throw new TooManyRequestsException("Çok fazla başarısız giriş denemesi. Lütfen " + minutes
                    + " dakika bekleyip tekrar deneyin.");
        }
    }

    /** Yanlış şifre denemesini kaydeder. */
    public synchronized void recordFailure(Role role, String client) {
        Instant now = Instant.now(clock);
        if (failures.size() > SWEEP_ABOVE) {
            failures.values().removeIf(attempts -> {
                prune(attempts, now);
                return attempts.isEmpty();
            });
        }
        Deque<Instant> attempts = failures.computeIfAbsent(new Key(role, normalize(client)), k -> new ArrayDeque<>());
        prune(attempts, now);
        attempts.addLast(now);
    }

    /** Başarılı girişte: bu bilgisayarın bu roldeki sayacı silinir. */
    public synchronized void clear(Role role, String client) {
        failures.remove(new Key(role, normalize(client)));
    }

    /** Şifre sıfırlanınca: rolün bütün bilgisayarlardaki sayaçları silinir. */
    public synchronized void clearRole(Role role) {
        failures.keySet().removeIf(key -> key.role() == role);
    }

    private static String normalize(String client) {
        return client == null ? "" : client;
    }

    private void prune(Deque<Instant> attempts, Instant now) {
        Instant cutoff = now.minus(window);
        while (!attempts.isEmpty() && !attempts.peekFirst().isAfter(cutoff)) {
            attempts.removeFirst();
        }
    }
}
