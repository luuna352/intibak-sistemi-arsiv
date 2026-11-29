package tr.edu.yalova.intibak.transfer;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Kayıt (geçiş) türü: Yatay geçiş, Dikey geçiş (DGS), Af ... (V21__create_transfer_type.sql). Ayarlar > Kayıt
 * Türleri'nden eklenir ve düzenlenir. Kayıtlarda kullanılan tür silinmez, pasif yapılır: yeni kayıtta seçilemez.
 */
@Entity
@Table(name = "transfer_type")
public class TransferType {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(name = "class_rule", nullable = false, length = 20)
    private ClassRule classRule;

    // Sadece FIXED'da dolu: sınıf 1-4, dönem o sınıfın dönemi (3. sınıf: 5 ya da 6).
    @Column(name = "fixed_class_level")
    private Integer fixedClassLevel;

    @Column(name = "fixed_semester")
    private Integer fixedSemester;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "created_by_name", nullable = false, length = 200)
    private String createdByName;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_by_name", length = 200)
    private String updatedByName;

    @Column(name = "updated_at")
    private Instant updatedAt;

    protected TransferType() {
    }

    public TransferType(String name, ClassRule classRule, Integer fixedClassLevel, Integer fixedSemester,
            String createdByName, Instant createdAt) {
        this.name = name;
        this.classRule = classRule;
        this.fixedClassLevel = fixedClassLevel;
        this.fixedSemester = fixedSemester;
        this.createdByName = createdByName;
        this.createdAt = createdAt;
    }

    void update(String name, ClassRule classRule, Integer fixedClassLevel, Integer fixedSemester, boolean active,
            String actorName, Instant now) {
        this.name = name;
        this.classRule = classRule;
        this.fixedClassLevel = fixedClassLevel;
        this.fixedSemester = fixedSemester;
        this.active = active;
        this.updatedByName = actorName;
        this.updatedAt = now;
    }

    /** Sabit sınıflı tür (ör. DGS): sınıf/dönem krediye bakılmadan fixedClassLevel/fixedSemester'dır. */
    public boolean isFixed() {
        return classRule == ClassRule.FIXED;
    }

    /** Ekrandaki sınıf kuralı: "Krediye göre" ya da "3. sınıf (5. dönem)". */
    public String placementLabel() {
        return isFixed() ? fixedClassLevel + ". sınıf (" + fixedSemester + ". dönem)" : classRule.label();
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public ClassRule getClassRule() {
        return classRule;
    }

    public Integer getFixedClassLevel() {
        return fixedClassLevel;
    }

    public Integer getFixedSemester() {
        return fixedSemester;
    }

    public boolean isActive() {
        return active;
    }

    public String getCreatedByName() {
        return createdByName;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public String getUpdatedByName() {
        return updatedByName;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
