package tr.edu.yalova.intibak.institution;

import java.text.Collator;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import tr.edu.yalova.intibak.common.NotFoundException;

/**
 * Üniversite, fakülte ve bölüm listesi (1.6). Liste YÖK Atlas'tan yüklendi (V25) ve uygulamadan değiştirilmez; sadece
 * okunur, formdaki açılır kutuda kullanılır (2.4). Kayıtlar bu tablolara bağlı değildir: kayıttaki üniversite ve
 * fakülte / bölüm metin olarak durur.
 */
@Service
public class InstitutionService {

    private static final Locale TR = Locale.forLanguageTag("tr");

    private final UniversityRepository universities;
    private final FacultyRepository faculties;
    private final DepartmentRepository departments;

    public InstitutionService(UniversityRepository universities, FacultyRepository faculties,
            DepartmentRepository departments) {
        this.universities = universities;
        this.faculties = faculties;
        this.departments = departments;
    }

    public record UniversityView(Long id, String name, long facultyCount, long departmentCount) {
    }

    public record FacultyView(Long id, String name, List<DepartmentView> departments) {
    }

    public record DepartmentView(Long id, String name, DepartmentLevel level) {
    }

    /** Bütün üniversiteler, Türkçe alfabe sırasıyla, fakülte ve bölüm sayılarıyla. */
    @Transactional(readOnly = true)
    public List<UniversityView> listUniversities() {
        Map<Long, long[]> counts = new HashMap<>();
        for (Object[] row : universities.counts()) {
            counts.put(((Number) row[0]).longValue(),
                    new long[] { ((Number) row[1]).longValue(), ((Number) row[2]).longValue() });
        }
        return universities.findAll().stream().sorted(byName(University::getName)).map(u -> {
            long[] c = counts.getOrDefault(u.getId(), new long[2]);
            return new UniversityView(u.getId(), u.getName(), c[0], c[1]);
        }).toList();
    }

    /** Bir üniversitenin fakülteleri ve her fakültenin bölümleri, Türkçe alfabe sırasıyla. */
    @Transactional(readOnly = true)
    public List<FacultyView> listFaculties(long universityId) {
        if (!universities.existsById(universityId)) {
            throw new NotFoundException("Üniversite bulunamadı.");
        }
        List<Faculty> list = faculties.findByUniversityId(universityId);
        Map<Long, List<Department>> byFaculty = list.isEmpty() ? Map.of()
                : departments.findByFacultyIdIn(list.stream().map(Faculty::getId).toList()).stream()
                        .collect(Collectors.groupingBy(Department::getFacultyId));
        return list.stream().sorted(byName(Faculty::getName))
                .map(f -> new FacultyView(f.getId(), f.getName(),
                        byFaculty.getOrDefault(f.getId(), List.<Department>of()).stream()
                                .sorted(byName(Department::getName))
                                .map(d -> new DepartmentView(d.getId(), d.getName(), d.getLevel())).toList()))
                .toList();
    }

    private static <T> Comparator<T> byName(Function<T, String> name) {
        Collator collator = Collator.getInstance(TR);
        return Comparator.comparing(name, collator);
    }
}
