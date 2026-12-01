package tr.edu.yalova.intibak.institution;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import tr.edu.yalova.intibak.PostgresTestConfig;
import tr.edu.yalova.intibak.common.BadRequestException;
import tr.edu.yalova.intibak.common.NotFoundException;
import tr.edu.yalova.intibak.institution.InstitutionService.DepartmentInput;
import tr.edu.yalova.intibak.institution.InstitutionService.DepartmentView;
import tr.edu.yalova.intibak.institution.InstitutionService.FacultyView;
import tr.edu.yalova.intibak.institution.InstitutionService.NameInput;
import tr.edu.yalova.intibak.institution.InstitutionService.UniversityView;

/**
 * 1.6 Ayarlar > Üniversiteler, gerçek PostgreSQL ile (Testcontainers): V25'teki YÖK Atlas listesi, ekleme, ad
 * değiştirme, silme, ad kuralları ve silmenin fakülte / bölümlere inmesi. Her test kendi işleminde çalışır ve sonunda
 * geri alınır.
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
    }

    @Test
    void yalovaComputerEngineeringIsInTheList() {
        UniversityView yalova = university(YALOVA);
        assertThat(yalova.facultyCount()).isEqualTo(13);
        assertThat(yalova.departmentCount()).isEqualTo(55);
        FacultyView engineering = faculty(yalova.id(), "MÜHENDİSLİK FAKÜLTESİ");
        assertThat(engineering.departments()).extracting(DepartmentView::name, DepartmentView::level)
                .contains(org.assertj.core.groups.Tuple.tuple("Bilgisayar Mühendisliği", DepartmentLevel.LISANS));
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
    void createRenameAndDeleteEachLevel() {
        UniversityView u = service.createUniversity(new NameInput("  Deneme   Yabancı Üniversitesi "));
        assertThat(u.name()).isEqualTo("Deneme Yabancı Üniversitesi");
        assertThat(u.facultyCount()).isZero();

        FacultyView f = service.createFaculty(u.id(), new NameInput("Mühendislik Fakültesi"));
        DepartmentView d = service.createDepartment(f.id(),
                new DepartmentInput("Bilgisayar Mühendisliği", DepartmentLevel.LISANS));
        service.createDepartment(f.id(), new DepartmentInput("Bilgisayar Programcılığı", DepartmentLevel.ONLISANS));
        assertThat(university("Deneme Yabancı Üniversitesi").departmentCount()).isEqualTo(2);

        UniversityView renamed = service.renameUniversity(u.id(), new NameInput("Deneme Üniversitesi (YÖS)"));
        assertThat(renamed.name()).isEqualTo("Deneme Üniversitesi (YÖS)");
        assertThat(renamed.facultyCount()).isEqualTo(1);
        assertThat(renamed.departmentCount()).isEqualTo(2);
        assertThat(service.renameFaculty(f.id(), new NameInput("Teknoloji Fakültesi")).departments()).hasSize(2);
        DepartmentView changed = service.updateDepartment(d.id(),
                new DepartmentInput("Yazılım Mühendisliği", DepartmentLevel.LISANS));
        assertThat(changed.name()).isEqualTo("Yazılım Mühendisliği");
        assertThat(jdbc.queryForObject("SELECT name FROM department WHERE id = ?", String.class, d.id()))
                .isEqualTo("Yazılım Mühendisliği");

        service.deleteDepartment(d.id());
        assertThat(service.listFaculties(u.id()).getFirst().departments()).extracting(DepartmentView::name)
                .containsExactly("Bilgisayar Programcılığı");
        service.deleteFaculty(f.id());
        assertThat(service.listFaculties(u.id())).isEmpty();
        service.deleteUniversity(u.id());
        assertThat(count("university")).isEqualTo(228);
    }

    @Test
    void renamingToTheSameNameWithOtherCaseIsAllowed() {
        UniversityView yalova = university(YALOVA);
        assertThat(service.renameUniversity(yalova.id(), new NameInput("Yalova Üniversitesi")).name())
                .isEqualTo("Yalova Üniversitesi");
    }

    @Test
    void duplicateUniversityNameIsRejectedWithTurkishCaseRules() {
        // "Yalova Üniversitesi" Türkçe küçük harfle "YALOVA ÜNİVERSİTESİ" ile aynı (İ → i).
        assertThatThrownBy(() -> service.createUniversity(new NameInput("yalova  üniversitesi")))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("\"yalova üniversitesi\" adında bir üniversite zaten var.");
        service.createUniversity(new NameInput("Işık Deneme Üniversitesi"));
        // I → ı: "IŞIK" ile "Işık" aynı ad.
        assertThatThrownBy(() -> service.createUniversity(new NameInput("IŞIK DENEME ÜNİVERSİTESİ")))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("zaten var");
        UniversityView other = service.createUniversity(new NameInput("Başka Deneme Üniversitesi"));
        assertThatThrownBy(() -> service.renameUniversity(other.id(), new NameInput("yalova üniversitesi")))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("zaten var");
    }

    @Test
    void duplicateFacultyIsRejectedOnlyInTheSameUniversity() {
        long yalova = university(YALOVA).id();
        assertThatThrownBy(() -> service.createFaculty(yalova, new NameInput("Mühendislik Fakültesi")))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Bu üniversitede \"Mühendislik Fakültesi\" adında bir fakülte zaten var.");
        // Başka üniversitede aynı ad olabilir.
        UniversityView u = service.createUniversity(new NameInput("Deneme Üniversitesi"));
        assertThat(service.createFaculty(u.id(), new NameInput("Mühendislik Fakültesi")).name())
                .isEqualTo("Mühendislik Fakültesi");
        long hukuk = faculty(yalova, "HUKUK FAKÜLTESİ").id();
        assertThatThrownBy(() -> service.renameFaculty(hukuk, new NameInput("tıp fakültesi")))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("zaten var");
    }

    @Test
    void sameDepartmentNameMayBeLisansAndOnlisansButNotTwiceAtOneLevel() {
        long engineering = faculty(university(YALOVA).id(), "MÜHENDİSLİK FAKÜLTESİ").id();
        assertThatThrownBy(() -> service.createDepartment(engineering,
                new DepartmentInput("BİLGİSAYAR MÜHENDİSLİĞİ", DepartmentLevel.LISANS)))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Bu fakültede \"BİLGİSAYAR MÜHENDİSLİĞİ\" adında bir lisans bölümü zaten var.");
        DepartmentView onlisans = service.createDepartment(engineering,
                new DepartmentInput("Bilgisayar Mühendisliği", DepartmentLevel.ONLISANS));
        assertThat(onlisans.level()).isEqualTo(DepartmentLevel.ONLISANS);
        // Ön lisansı lisansa çevirmek, var olan lisans bölümüyle çakışır.
        assertThatThrownBy(() -> service.updateDepartment(onlisans.id(),
                new DepartmentInput("Bilgisayar Mühendisliği", DepartmentLevel.LISANS)))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("lisans bölümü zaten var");
    }

    @Test
    void nameLengthBoundaryIs200Characters() {
        String exact = "Ü".repeat(200);
        assertThat(service.createUniversity(new NameInput("  " + exact + "  ")).name()).isEqualTo(exact);
        assertThatThrownBy(() -> service.createUniversity(new NameInput("Ç".repeat(201))))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Üniversite adı en fazla 200 karakter olabilir.");
        long yalova = university(YALOVA).id();
        assertThatThrownBy(() -> service.createFaculty(yalova, new NameInput("F".repeat(201))))
                .isInstanceOf(BadRequestException.class).hasMessage("Fakülte adı en fazla 200 karakter olabilir.");
        long faculty = service.createFaculty(yalova, new NameInput("F".repeat(200))).id();
        assertThat(service.createDepartment(faculty, new DepartmentInput("B".repeat(200), DepartmentLevel.LISANS))
                .name()).hasSize(200);
        assertThatThrownBy(() -> service.createDepartment(faculty,
                new DepartmentInput("B".repeat(201), DepartmentLevel.LISANS)))
                .isInstanceOf(BadRequestException.class).hasMessage("Bölüm adı en fazla 200 karakter olabilir.");
    }

    @Test
    void emptyNameAndMissingLevelAreRejected() {
        assertThatThrownBy(() -> service.createUniversity(new NameInput("   ")))
                .isInstanceOf(BadRequestException.class).hasMessage("Üniversite adı girilmeli.");
        assertThatThrownBy(() -> service.createUniversity(null))
                .isInstanceOf(BadRequestException.class).hasMessage("Üniversite adı girilmeli.");
        long yalova = university(YALOVA).id();
        assertThatThrownBy(() -> service.createFaculty(yalova, new NameInput("")))
                .isInstanceOf(BadRequestException.class).hasMessage("Fakülte adı girilmeli.");
        long engineering = faculty(yalova, "MÜHENDİSLİK FAKÜLTESİ").id();
        assertThatThrownBy(() -> service.createDepartment(engineering, new DepartmentInput(" ", null)))
                .isInstanceOf(BadRequestException.class).hasMessage("Bölüm adı girilmeli.");
        assertThatThrownBy(() -> service.createDepartment(engineering, new DepartmentInput("Yeni Bölüm", null)))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Bölümün lisans mı ön lisans mı olduğu seçilmeli.");
    }

    @Test
    void missingIdsAreNotFound() {
        assertThatThrownBy(() -> service.listFaculties(999_999)).isInstanceOf(NotFoundException.class)
                .hasMessage("Üniversite bulunamadı.");
        assertThatThrownBy(() -> service.deleteUniversity(999_999)).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.createFaculty(999_999, new NameInput("X")))
                .isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.renameFaculty(999_999, new NameInput("X")))
                .isInstanceOf(NotFoundException.class).hasMessage("Fakülte bulunamadı.");
        assertThatThrownBy(() -> service.createDepartment(999_999, new DepartmentInput("X", DepartmentLevel.LISANS)))
                .isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.deleteDepartment(999_999)).isInstanceOf(NotFoundException.class)
                .hasMessage("Bölüm bulunamadı.");
    }

    @Test
    void deletingAUniversityDeletesItsFacultiesAndDepartmentsButNotRecords() {
        UniversityView yalova = university(YALOVA);
        // Kayıttaki üniversite ve fakülte / bölüm metindir; listeden silmek kaydı değiştirmez.
        long record = jdbc.queryForObject("""
                INSERT INTO intibak_record (tc_no, full_name, status, created_by_name, created_at,
                    academic_start_year, transfer_type_id, university, faculty_department)
                VALUES ('10000000146', 'Deneme Öğrenci', 'OLUSTURULUYOR', 'Üye 1', now(), 2026, 1, ?, ?)
                RETURNING id""", Long.class, YALOVA, "MÜHENDİSLİK FAKÜLTESİ / Bilgisayar Mühendisliği");

        service.deleteUniversity(yalova.id());

        assertThat(count("university")).isEqualTo(227);
        assertThat(count("faculty")).isEqualTo(3044 - 13);
        assertThat(count("department")).isEqualTo(14979 - 55);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM faculty WHERE university_id = ?", Integer.class,
                yalova.id())).isZero();
        assertThat(jdbc.queryForMap("SELECT university, faculty_department FROM intibak_record WHERE id = ?", record))
                .containsEntry("university", YALOVA)
                .containsEntry("faculty_department", "MÜHENDİSLİK FAKÜLTESİ / Bilgisayar Mühendisliği");
    }

    @Test
    void deletingAFacultyDeletesItsDepartments() {
        FacultyView vocational = faculty(university(YALOVA).id(), "YALOVA MESLEK YÜKSEKOKULU");
        int departments = vocational.departments().size();
        assertThat(departments).isPositive();
        service.deleteFaculty(vocational.id());
        assertThat(count("department")).isEqualTo(14979 - departments);
        assertThat(university(YALOVA).facultyCount()).isEqualTo(12);
    }

    @Test
    void databaseIndexStillStopsNamesThatOnlyItCallsEqual() {
        // Türkçede "KIRIK" ile "kirik" farklıdır (I → ı), servis geçirir; veritabanının lower()'ı ise aynı sayar.
        // Dizine takılan ad 500 değil, aynı Türkçe mesajla döner. (Veritabanı işlemi bozulduğu için testin sonu.)
        service.createUniversity(new NameInput("KIRIK DENEME"));
        assertThatThrownBy(() -> service.createUniversity(new NameInput("kirik deneme")))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("\"kirik deneme\" adında bir üniversite zaten var.");
    }
}
