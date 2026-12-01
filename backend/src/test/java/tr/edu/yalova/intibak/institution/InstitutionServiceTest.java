package tr.edu.yalova.intibak.institution;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.groups.Tuple.tuple;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import tr.edu.yalova.intibak.PostgresTestConfig;
import tr.edu.yalova.intibak.common.NotFoundException;
import tr.edu.yalova.intibak.institution.InstitutionService.DepartmentView;
import tr.edu.yalova.intibak.institution.InstitutionService.FacultyView;
import tr.edu.yalova.intibak.institution.InstitutionService.UniversityView;

/**
 * 1.6 üniversite / fakülte / bölüm listesi, gerçek PostgreSQL ile (Testcontainers): V25'teki YÖK Atlas listesi,
 * okuma ve sıralama, veritabanı kısıtları. Her test kendi işleminde çalışır ve sonunda geri alınır.
 */
@SpringBootTest
@Import(PostgresTestConfig.class)
@Transactional
class InstitutionServiceTest {

    private static final String YALOVA = "YALOVA ÜNİVERSİTESİ";

    @Autowired
    private InstitutionService service;

    @Autowired
    private JdbcTemplate jdbc;

    private int count(String table) {
        return jdbc.queryForObject("SELECT count(*) FROM " + table, Integer.class);
    }

    private UniversityView university(String name) {
        return service.listUniversities().stream().filter(u -> u.name().equals(name)).findFirst().orElseThrow();
    }

    private FacultyView faculty(long universityId, String name) {
        return service.listFaculties(universityId).stream().filter(f -> f.name().equals(name)).findFirst()
                .orElseThrow();
    }

    @Test
    void seedListFromYokAtlasIsLoaded() {
        assertThat(count("university")).isEqualTo(228);
        assertThat(count("faculty")).isEqualTo(3044);
        assertThat(count("department")).isEqualTo(14979);
        List<UniversityView> list = service.listUniversities();
        assertThat(list).hasSize(228);
        assertThat(list.stream().mapToLong(UniversityView::facultyCount).sum()).isEqualTo(3044);
        assertThat(list.stream().mapToLong(UniversityView::departmentCount).sum()).isEqualTo(14979);
        // Yükleme sonrası geçici tablolar kalmadı.
        assertThat(jdbc.queryForObject("SELECT count(*) FROM pg_class WHERE relname LIKE 'seed\\_%'",
                Integer.class)).isZero();
        // Hiçbir yerde büyük / küçük harf farkıyla aynı ad iki kez yok.
        assertThat(jdbc.queryForObject("""
                SELECT count(*) FROM (SELECT faculty_id, lower(name), level FROM department
                GROUP BY 1, 2, 3 HAVING count(*) > 1) d""", Integer.class)).isZero();
    }

    @Test
    void yalovaComputerEngineeringIsInTheList() {
        UniversityView yalova = university(YALOVA);
        assertThat(yalova.facultyCount()).isEqualTo(13);
        assertThat(yalova.departmentCount()).isEqualTo(55);
        FacultyView engineering = faculty(yalova.id(), "MÜHENDİSLİK FAKÜLTESİ");
        assertThat(engineering.departments()).extracting(DepartmentView::name, DepartmentView::level)
                .contains(tuple("Bilgisayar Mühendisliği", DepartmentLevel.LISANS));
        FacultyView vocational = faculty(yalova.id(), "YALOVA MESLEK YÜKSEKOKULU");
        assertThat(vocational.departments()).extracting(DepartmentView::level).containsOnly(DepartmentLevel.ONLISANS);
    }

    @Test
    void namesAreSortedByTheTurkishAlphabet() {
        // Ç, C'den sonra D'den önce; İ, I'dan sonra; Ğ, N'den önce.
        assertThat(service.listFaculties(university(YALOVA).id())).extracting(FacultyView::name).containsExactly(
                "ALTINOVA MESLEK YÜKSEKOKULU", "ARMUTLU MESLEK YÜKSEKOKULU", "ÇINARCIK MESLEK YÜKSEKOKULU",
                "HUKUK FAKÜLTESİ", "İLAHİYAT FAKÜLTESİ", "İNSAN VE TOPLUM BİLİMLERİ FAKÜLTESİ",
                "MÜHENDİSLİK FAKÜLTESİ", "SAĞLIK BİLİMLERİ FAKÜLTESİ", "SANAT VE TASARIM FAKÜLTESİ",
                "TERMAL SAĞLIK HİZMETLERİ MESLEK YÜKSEKOKULU", "TIP FAKÜLTESİ",
                "YALOVA İKTİSADİ VE İDARİ BİLİMLER FAKÜLTESİ", "YALOVA MESLEK YÜKSEKOKULU");
    }

    @Test
    void missingUniversityIsNotFound() {
        assertThatThrownBy(() -> service.listFaculties(999_999)).isInstanceOf(NotFoundException.class)
                .hasMessage("Üniversite bulunamadı.");
    }

    @Test
    void deletingAUniversityInTheDatabaseDeletesItsFacultiesAndDepartmentsButNotRecords() {
        UniversityView yalova = university(YALOVA);
        // Kayıttaki üniversite ve fakülte / bölüm metindir; listedeki satır gitse de kayıt değişmez.
        long record = jdbc.queryForObject("""
                INSERT INTO intibak_record (tc_no, full_name, status, created_by_name, created_at,
                    academic_start_year, transfer_type_id, university, faculty_department)
                VALUES ('10000000146', 'Deneme Öğrenci', 'OLUSTURULUYOR', 'Üye 1', now(), 2026, 1, ?, ?)
                RETURNING id""", Long.class, YALOVA, "MÜHENDİSLİK FAKÜLTESİ / Bilgisayar Mühendisliği");

        jdbc.update("DELETE FROM university WHERE id = ?", yalova.id());

        assertThat(count("faculty")).isEqualTo(3044 - 13);
        assertThat(count("department")).isEqualTo(14979 - 55);
        assertThat(jdbc.queryForMap("SELECT university, faculty_department FROM intibak_record WHERE id = ?", record))
                .containsEntry("university", YALOVA)
                .containsEntry("faculty_department", "MÜHENDİSLİK FAKÜLTESİ / Bilgisayar Mühendisliği");
    }

    @Test
    void levelMustBeLisansOrOnlisans() {
        long faculty = faculty(university(YALOVA).id(), "MÜHENDİSLİK FAKÜLTESİ").id();
        assertThatThrownBy(() -> jdbc.update(
                "INSERT INTO department (faculty_id, name, level) VALUES (?, 'Deneme', 'YUKSEK_LISANS')", faculty))
                .isInstanceOf(DataIntegrityViolationException.class).hasMessageContaining("department_level_check");
    }

    @Test
    void sameUniversityNameTwiceIsRejected() {
        assertThatThrownBy(() -> jdbc.update("INSERT INTO university (name) VALUES ('YALOVA ÜNİVERSİTESİ')"))
                .isInstanceOf(DataIntegrityViolationException.class).hasMessageContaining("ux_university_name");
    }
}
