package tr.edu.yalova.intibak.institution;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Bir üniversitenin fakültesi, yüksekokulu ya da meslek yüksekokulu (V25). Üniversite silinince veritabanı
 * fakülteyi de siler (ON DELETE CASCADE).
 */
@Entity
@Table(name = "faculty")
public class Faculty {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "university_id", nullable = false)
    private Long universityId;

    @Column(nullable = false, length = 200)
    private String name;

    protected Faculty() {
    }

    public Faculty(Long universityId, String name) {
        this.universityId = universityId;
        this.name = name;
    }

    void rename(String name) {
        this.name = name;
    }

    public Long getId() {
        return id;
    }

    public Long getUniversityId() {
        return universityId;
    }

    public String getName() {
        return name;
    }
}
