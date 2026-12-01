package tr.edu.yalova.intibak.institution;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Bir fakültenin bölümü / programı (V25). Burslu, İngilizce, ikinci öğretim gibi çeşitler tek bölümdür. Fakülte
 * silinince veritabanı bölümü de siler (ON DELETE CASCADE).
 */
@Entity
@Table(name = "department")
public class Department {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "faculty_id", nullable = false)
    private Long facultyId;

    @Column(nullable = false, length = 200)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private DepartmentLevel level;

    protected Department() {
    }

    public Department(Long facultyId, String name, DepartmentLevel level) {
        this.facultyId = facultyId;
        this.name = name;
        this.level = level;
    }

    void update(String name, DepartmentLevel level) {
        this.name = name;
        this.level = level;
    }

    public Long getId() {
        return id;
    }

    public Long getFacultyId() {
        return facultyId;
    }

    public String getName() {
        return name;
    }

    public DepartmentLevel getLevel() {
        return level;
    }
}
