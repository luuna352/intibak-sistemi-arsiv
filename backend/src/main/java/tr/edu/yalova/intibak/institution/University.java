package tr.edu.yalova.intibak.institution;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Üniversite listesi (V25__create_university_faculty_department.sql, YÖK Atlas). Ayarlar > Üniversiteler'den
 * eklenir, adı değiştirilir, silinir. Kayıtlar bu tabloya bağlı değildir; kayıttaki üniversite adı metin olarak
 * durur.
 */
@Entity
@Table(name = "university")
public class University {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String name;

    protected University() {
    }

    public University(String name) {
        this.name = name;
    }

    void rename(String name) {
        this.name = name;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }
}
