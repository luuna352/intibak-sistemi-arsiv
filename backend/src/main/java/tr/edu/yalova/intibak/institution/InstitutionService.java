package tr.edu.yalova.intibak.institution;

import java.text.Collator;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.function.Supplier;
import java.util.stream.Collectors;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import tr.edu.yalova.intibak.common.BadRequestException;
import tr.edu.yalova.intibak.common.NotFoundException;

/**
 * Ayarlar > Üniversiteler (1.6): üniversite, fakülte ve bölüm listesi. Liste YÖK Atlas'tan yüklendi (V25); kapanmış
 * programlar ve YÖS ile gelinen yabancı üniversiteler buradan elle eklenir. Kayıtlar bu tablolara bağlı değildir:
 * kayıttaki üniversite ve fakülte / bölüm metin olarak durur, listeden silmek kayıtları değiştirmez.
 *
 * <p>Adlar kırpılır, aradaki boşluklar teke indirilir; en fazla 200 karakterdir ve aynı yerde (üniversitede,
 * fakültede) büyük / küçük harf farkıyla bile iki kez olmaz. Harf karşılaştırması Türkçedir: "İSTANBUL" ile
 * "istanbul" aynı addır.
 */
@Service
public class InstitutionService {

    static final int MAX_NAME = 200;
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

    /** Listedeki üniversite: silinirse fakülte ve bölüm sayısı kadar satır da silinir. */
    public record UniversityView(Long id, String name, long facultyCount, long departmentCount) {
    }

    public record FacultyView(Long id, String name, List<DepartmentView> departments) {
    }

    public record DepartmentView(Long id, String name, DepartmentLevel level) {
    }

    /** Üniversite ya da fakülte adı. */
    public record NameInput(String name) {
    }

    public record DepartmentInput(String name, DepartmentLevel level) {
    }

    // ---- Üniversite ----

    /** Bütün üniversiteler, Türkçe alfabe sırasıyla. */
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

    @Transactional
    public UniversityView createUniversity(NameInput in) {
        String name = name(in == null ? null : in.name(), "Üniversite");
        checkUniversityName(name, null);
        University saved = saveOr(() -> universities.saveAndFlush(new University(name)), universityTaken(name));
        return new UniversityView(saved.getId(), saved.getName(), 0, 0);
    }

    @Transactional
    public UniversityView renameUniversity(long id, NameInput in) {
        University university = findUniversity(id);
        String name = name(in == null ? null : in.name(), "Üniversite");
        checkUniversityName(name, id);
        university.rename(name);
        saveOr(() -> universities.saveAndFlush(university), universityTaken(name));
        return listUniversities().stream().filter(u -> u.id().equals(id)).findFirst().orElseThrow();
    }

    /**
     * Üniversiteyle birlikte fakülteleri ve bölümleri de silinir (veritabanında ON DELETE CASCADE). Silme hemen
     * veritabanına yazılır ki aynı işlemdeki sayımlar silinenleri görmesin.
     */
    @Transactional
    public void deleteUniversity(long id) {
        universities.delete(findUniversity(id));
        universities.flush();
    }

    // ---- Fakülte ----

    /** Bir üniversitenin fakülteleri ve her fakültenin bölümleri, Türkçe alfabe sırasıyla. */
    @Transactional(readOnly = true)
    public List<FacultyView> listFaculties(long universityId) {
        findUniversity(universityId);
        List<Faculty> list = faculties.findByUniversityId(universityId);
        Map<Long, List<Department>> byFaculty = list.isEmpty() ? Map.of()
                : departments.findByFacultyIdIn(list.stream().map(Faculty::getId).toList()).stream()
                        .collect(Collectors.groupingBy(Department::getFacultyId));
        return list.stream().sorted(byName(Faculty::getName))
                .map(f -> facultyView(f, byFaculty.getOrDefault(f.getId(), List.of()))).toList();
    }

    @Transactional
    public FacultyView createFaculty(long universityId, NameInput in) {
        findUniversity(universityId);
        String name = name(in == null ? null : in.name(), "Fakülte");
        checkFacultyName(universityId, name, null);
        Faculty saved = saveOr(() -> faculties.saveAndFlush(new Faculty(universityId, name)), facultyTaken(name));
        return facultyView(saved, List.of());
    }

    @Transactional
    public FacultyView renameFaculty(long id, NameInput in) {
        Faculty faculty = findFaculty(id);
        String name = name(in == null ? null : in.name(), "Fakülte");
        checkFacultyName(faculty.getUniversityId(), name, id);
        faculty.rename(name);
        saveOr(() -> faculties.saveAndFlush(faculty), facultyTaken(name));
        return facultyView(faculty, departments.findByFacultyId(id));
    }

    /** Fakülteyle birlikte bölümleri de silinir. */
    @Transactional
    public void deleteFaculty(long id) {
        faculties.delete(findFaculty(id));
        faculties.flush();
    }

    // ---- Bölüm ----

    @Transactional
    public DepartmentView createDepartment(long facultyId, DepartmentInput in) {
        findFaculty(facultyId);
        String name = name(in == null ? null : in.name(), "Bölüm");
        DepartmentLevel level = level(in);
        checkDepartmentName(facultyId, name, level, null);
        Department saved = saveOr(() -> departments.saveAndFlush(new Department(facultyId, name, level)),
                departmentTaken(name, level));
        return departmentView(saved);
    }

    @Transactional
    public DepartmentView updateDepartment(long id, DepartmentInput in) {
        Department department = findDepartment(id);
        String name = name(in == null ? null : in.name(), "Bölüm");
        DepartmentLevel level = level(in);
        checkDepartmentName(department.getFacultyId(), name, level, id);
        department.update(name, level);
        saveOr(() -> departments.saveAndFlush(department), departmentTaken(name, level));
        return departmentView(department);
    }

    @Transactional
    public void deleteDepartment(long id) {
        departments.delete(findDepartment(id));
        departments.flush();
    }

    // ---- Kurallar ----

    /** Kırpılmış, boşlukları teke indirilmiş ad; boş ya da 200 karakterden uzunsa hata. */
    static String name(String raw, String what) {
        String name = raw == null ? "" : raw.strip().replaceAll("\\s+", " ");
        if (name.isEmpty()) {
            throw new BadRequestException(what + " adı girilmeli.");
        }
        if (name.codePointCount(0, name.length()) > MAX_NAME) {
            throw new BadRequestException(what + " adı en fazla " + MAX_NAME + " karakter olabilir.");
        }
        return name;
    }

    private static DepartmentLevel level(DepartmentInput in) {
        if (in == null || in.level() == null) {
            throw new BadRequestException("Bölümün lisans mı ön lisans mı olduğu seçilmeli.");
        }
        return in.level();
    }

    static boolean sameName(String a, String b) {
        return a.toLowerCase(TR).equals(b.toLowerCase(TR));
    }

    private void checkUniversityName(String name, Long exceptId) {
        boolean taken = universities.findAll().stream()
                .anyMatch(u -> !u.getId().equals(exceptId) && sameName(u.getName(), name));
        if (taken) {
            throw universityTaken(name);
        }
    }

    private void checkFacultyName(long universityId, String name, Long exceptId) {
        boolean taken = faculties.findByUniversityId(universityId).stream()
                .anyMatch(f -> !f.getId().equals(exceptId) && sameName(f.getName(), name));
        if (taken) {
            throw facultyTaken(name);
        }
    }

    private void checkDepartmentName(long facultyId, String name, DepartmentLevel level, Long exceptId) {
        boolean taken = departments.findByFacultyId(facultyId).stream().anyMatch(d -> !d.getId().equals(exceptId)
                && d.getLevel() == level && sameName(d.getName(), name));
        if (taken) {
            throw departmentTaken(name, level);
        }
    }

    private static BadRequestException universityTaken(String name) {
        return new BadRequestException("\"" + name + "\" adında bir üniversite zaten var.");
    }

    private static BadRequestException facultyTaken(String name) {
        return new BadRequestException("Bu üniversitede \"" + name + "\" adında bir fakülte zaten var.");
    }

    private static BadRequestException departmentTaken(String name, DepartmentLevel level) {
        String what = level == DepartmentLevel.LISANS ? "lisans bölümü" : "ön lisans programı";
        return new BadRequestException("Bu fakültede \"" + name + "\" adında bir " + what + " zaten var.");
    }

    /**
     * Veritabanındaki benzersizlik dizini lower() ile çalışır ve Türkçe kuralı bilmez ("KIRIK" ile "kirik" ona göre
     * aynıdır). Servisin denetiminden geçen böyle bir ad dizine takılırsa 500 yerine aynı Türkçe mesaj döner.
     */
    private static <T> T saveOr(Supplier<T> save, BadRequestException taken) {
        try {
            return save.get();
        } catch (DataIntegrityViolationException e) {
            throw taken;
        }
    }

    private University findUniversity(long id) {
        return universities.findById(id).orElseThrow(() -> new NotFoundException("Üniversite bulunamadı."));
    }

    private Faculty findFaculty(long id) {
        return faculties.findById(id).orElseThrow(() -> new NotFoundException("Fakülte bulunamadı."));
    }

    private Department findDepartment(long id) {
        return departments.findById(id).orElseThrow(() -> new NotFoundException("Bölüm bulunamadı."));
    }

    private static <T> Comparator<T> byName(Function<T, String> name) {
        Collator collator = Collator.getInstance(TR);
        return Comparator.comparing(name, collator);
    }

    private static FacultyView facultyView(Faculty f, List<Department> list) {
        return new FacultyView(f.getId(), f.getName(),
                list.stream().sorted(byName(Department::getName)).map(InstitutionService::departmentView).toList());
    }

    private static DepartmentView departmentView(Department d) {
        return new DepartmentView(d.getId(), d.getName(), d.getLevel());
    }
}
