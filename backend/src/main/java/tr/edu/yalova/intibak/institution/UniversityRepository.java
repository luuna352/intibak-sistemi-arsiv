package tr.edu.yalova.intibak.institution;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface UniversityRepository extends JpaRepository<University, Long> {

    /** Her üniversitenin fakülte ve bölüm sayısı: [üniversite kimliği, fakülte sayısı, bölüm sayısı]. */
    @Query(value = """
            SELECT u.id, count(DISTINCT f.id), count(d.id) FROM university u
            LEFT JOIN faculty f ON f.university_id = u.id
            LEFT JOIN department d ON d.faculty_id = f.id
            GROUP BY u.id""", nativeQuery = true)
    List<Object[]> counts();
}
