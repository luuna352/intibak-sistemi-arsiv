package tr.edu.yalova.intibak.institution;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface DepartmentRepository extends JpaRepository<Department, Long> {

    List<Department> findByFacultyId(Long facultyId);

    List<Department> findByFacultyIdIn(Collection<Long> facultyIds);
}
