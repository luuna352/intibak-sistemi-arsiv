package tr.edu.yalova.intibak.record;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/**
 * Word kilidinin bir açılışı (V20__create_intibak_unlock.sql): Word çıktısı alınmış kaydı "Düzenlemeyi Aç" ile kimin
 * ve ne zaman açtığı. Açanın o anki görünen adı metin olarak kopyalanır (fiş mantığı). Satır sonradan değişmez.
 */
@Entity
@Table(name = "intibak_unlock")
public class IntibakUnlock {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "record_id")
    private IntibakRecord record;

    @Column(name = "unlocked_by_name", nullable = false, length = 200)
    private String unlockedByName;

    @Column(name = "unlocked_at", nullable = false)
    private Instant unlockedAt;

    protected IntibakUnlock() {
    }

    IntibakUnlock(IntibakRecord record, String unlockedByName, Instant unlockedAt) {
        this.record = record;
        this.unlockedByName = unlockedByName;
        this.unlockedAt = unlockedAt;
    }

    public String getUnlockedByName() {
        return unlockedByName;
    }

    public Instant getUnlockedAt() {
        return unlockedAt;
    }
}
