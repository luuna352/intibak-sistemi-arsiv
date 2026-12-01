package tr.edu.yalova.intibak.institution;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface FacultyRepository extends JpaRepository<Faculty, Long> {

    List<Faculty> findByUniversityId(Long universityId);
}
