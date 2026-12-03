package tr.edu.yalova.intibak.curriculum;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import tr.edu.yalova.intibak.common.BadRequestException;

/** Ders planı kuralları: ders doğrulama, Excel'den yükleme, "plan yoksa en yakın eski plan". */
class CurriculumServiceTest {

    private static final Instant NOW = Instant.parse("2026-11-21T10:00:00Z");

    private CurriculumPlanRepository repository;
    private CurriculumService service;

    @BeforeEach
    void setUp() {
        repository = mock(CurriculumPlanRepository.class);
        service = new CurriculumService(repository, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    private static CurriculumService.CourseInput course(Integer semester, String group, String credit) {
        return new CurriculumService.CourseInput(semester, group, "BSM101", "Ders", true, CourseLanguage.TR,
                new BigDecimal("3"), BigDecimal.ZERO, credit == null ? null : new BigDecimal(credit),
                new BigDecimal("5"), null, null);
    }

    private static CurriculumService.CourseInput withType(CurriculumService.CourseInput in, ElectiveType type) {
        return new CurriculumService.CourseInput(in.semester(), in.groupName(), in.code(), in.name(), in.compulsory(),
                in.language(), in.theoryHours(), in.practiceHours(), in.credit(), in.ects(), in.content(), type);
    }

    @Test
    void electivePoolTypeComesFromGroupNameWhenNotGiven() {
        List<PlanCourse> courses = CurriculumService.validate(List.of(
                course(null, "5-6. yarıyıl teknik seçmeli", "3"),
                course(null, "7-8. Yarıyıl TEKNİK Seçmeli", "3"),
                course(null, "sosyal seçmeli", "3"),
                course(null, "üniversite seçmeli", "3"),
                course(1, null, "3")), i -> "x");

        assertThat(courses).extracting(PlanCourse::getElectiveType).containsExactly(ElectiveType.TEKNIK,
                ElectiveType.TEKNIK, ElectiveType.SOSYAL, ElectiveType.SOSYAL, null);
    }

    @Test
    void electiveTypeChosenOnScreenWinsButSemesterCourseHasNone() {
        List<PlanCourse> courses = CurriculumService.validate(List.of(
                withType(course(null, "5-6. yarıyıl teknik seçmeli", "3"), ElectiveType.SOSYAL),
                withType(course(7, "İME'ye gidenler", "3"), ElectiveType.TEKNIK)), i -> "x");

        assertThat(courses.get(0).getElectiveType()).isEqualTo(ElectiveType.SOSYAL);
        assertThat(courses.get(1).getElectiveType()).isNull();
    }

    @Test
    void validCoursesPassAndBlankTextBecomesNull() {
        List<PlanCourse> courses = CurriculumService.validate(List.of(
                course(1, " ", "3.5"), course(null, "5-6. yarıyıl teknik seçmeli", "3")), i -> "x");

        assertThat(courses).hasSize(2);
        assertThat(courses.get(0).getGroupName()).isNull();
        assertThat(courses.get(0).getCredit()).isEqualByComparingTo("3.5");
        assertThat(courses.get(1).getPosition()).isEqualTo(1);
    }

    @Test
    void codeIsSavedInTurkishUpperCase() {
        CurriculumService.CourseInput in = course(1, null, "3");
        CurriculumService.CourseInput lower = new CurriculumService.CourseInput(in.semester(), in.groupName(),
                " isg101 ", in.name(), in.compulsory(), in.language(), in.theoryHours(), in.practiceHours(),
                in.credit(), in.ects(), in.content(), null);

        assertThat(CurriculumService.validate(List.of(lower), i -> "x").get(0).getCode()).isEqualTo("İSG101");
    }

    @Test
    void courseNeedsSemesterOrGroup() {
        assertThatThrownBy(() -> CurriculumService.validate(List.of(course(null, null, "3")), i -> "Excel 5. satır"))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Excel 5. satır: yarıyıl ya da seçmeli grup adı girilmeli.");
    }

    @Test
    void numbersAreChecked() {
        assertThatThrownBy(() -> CurriculumService.validate(List.of(course(9, null, "3")), i -> "x"))
                .hasMessageContaining("yarıyıl 1 ile 8");
        assertThatThrownBy(() -> CurriculumService.validate(List.of(course(1, null, "3.25")), i -> "x"))
                .hasMessageContaining("1 haneli");
        assertThatThrownBy(() -> CurriculumService.validate(List.of(course(1, null, "-1")), i -> "x"))
                .hasMessageContaining("kredi");
        assertThatThrownBy(() -> CurriculumService.validate(List.of(course(1, null, null)), i -> "x"))
                .hasMessageContaining("kredi ve AKTS girilmeli");
    }

    @Test
    void importCreatesNewPlanWithFileName() {
        when(repository.findByStartYear(2025)).thenReturn(Optional.empty());
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        byte[] file = PlanExcel.write(List.of(new PlanCourse(0, 1, null, "BSM151", "Programlama", true,
                CourseLanguage.EN, new BigDecimal("3"), new BigDecimal("2"), new BigDecimal("4"),
                new BigDecimal("7"))));

        CurriculumService.Detail plan = service.importExcel(2025, "plan.xlsx", new ByteArrayInputStream(file),
                "Dr. Deneme", null);

        assertThat(plan.label()).isEqualTo("2025-2026");
        assertThat(plan.sourceFileName()).isEqualTo("plan.xlsx");
        assertThat(plan.createdByName()).isEqualTo("Dr. Deneme");
        assertThat(plan.updatedByName()).isNull();
        assertThat(plan.courses()).hasSize(1);
    }

    @Test
    void contentIsNormalizedAndKeptWhenExcelIsReloaded() {
        // Her satır bir konu: satırlar kırpılır, boş satırlar atlanır; hiç konu yoksa içerik yok.
        assertThat(CurriculumService.normalizeContent("  Diziler \n\n Ağaçlar\r\n")).isEqualTo("Diziler\nAğaçlar");
        assertThat(CurriculumService.normalizeContent(" \n ")).isNull();

        // Var olan planda BSM201'in içeriği var; Excel tekrar yüklenince (içerik sütunu yok) içerik korunur.
        CurriculumPlan plan = new CurriculumPlan(2025, "x", NOW);
        PlanCourse old = new PlanCourse(0, 3, null, "BSM201", "Veri Yapıları", true, CourseLanguage.TR,
                new BigDecimal("3"), BigDecimal.ZERO, new BigDecimal("3"), new BigDecimal("5"));
        old.setContent("Diziler\nAğaçlar");
        plan.replaceCourses(List.of(old), null, null);
        when(repository.findByStartYear(2025)).thenReturn(Optional.of(plan));
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        byte[] file = PlanExcel.write(List.of(
                new PlanCourse(0, 3, null, "bsm201", "Veri  Yapıları", true, CourseLanguage.TR, new BigDecimal("3"),
                        BigDecimal.ZERO, new BigDecimal("3"), new BigDecimal("5")),
                new PlanCourse(1, 3, null, "BSM202", "Veri Tabanı", true, CourseLanguage.TR, new BigDecimal("3"),
                        BigDecimal.ZERO, new BigDecimal("3"), new BigDecimal("5"))));

        CurriculumService.Detail reloaded = service.importExcel(2025, "plan.xlsx", new ByteArrayInputStream(file),
                "Sekreter", 0L);

        assertThat(reloaded.courses().get(0).content()).isEqualTo("Diziler\nAğaçlar");
        assertThat(reloaded.courses().get(1).content()).isNull();
    }

    @Test
    void proposesContentsForPlanCoursesFoundInTheDocument() {
        CurriculumPlan plan = new CurriculumPlan(2025, "x", NOW);
        PlanCourse withContent = new PlanCourse(0, 3, null, "BSM201", "Veri Yapıları", true, CourseLanguage.TR,
                new BigDecimal("3"), BigDecimal.ZERO, new BigDecimal("3"), new BigDecimal("5"));
        withContent.setContent("Eski konu");
        PlanCourse elective = new PlanCourse(1, 5, null, "BSM3XX", "Teknik Seçmeli Ders 1", false, CourseLanguage.TR,
                new BigDecimal("3"), BigDecimal.ZERO, new BigDecimal("3"), new BigDecimal("6"));
        PlanCourse database = new PlanCourse(2, 4, null, "BSM202", "Veri Tabanı", true, CourseLanguage.TR,
                new BigDecimal("3"), BigDecimal.ZERO, new BigDecimal("3"), new BigDecimal("5"));
        plan.replaceCourses(List.of(withContent, elective, database), null, null);
        when(repository.findById(1L)).thenReturn(Optional.of(plan));

        List<CurriculumService.ContentProposal> proposals = service.proposeContents(1L,
                "BSM201 Veri Yapıları\n Diziler \nAğaçlar\nBSM202 Veri Tabanı\nSQL\n");

        // Yer tutucu seçmeli aranmaz; içeriği olan ders işaretlenir (ekranda kendiliğinden ezilmesin).
        assertThat(proposals).containsExactly(
                new CurriculumService.ContentProposal("BSM201", "Veri Yapıları", "Diziler\nAğaçlar", true),
                new CurriculumService.ContentProposal("BSM202", "Veri Tabanı", "SQL", false));
        assertThatThrownBy(() -> service.proposeContents(1L, "Hiç kod yok\nsadece yazı"))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("kodları bulunamadı");
    }

    @Test
    void emptyExcelIsRejected() {
        byte[] file = PlanExcel.write(List.of());

        assertThatThrownBy(() -> service.importExcel(2025, "bos.xlsx", new ByteArrayInputStream(file), "x", null))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("ders bulunamadı");
    }

    /** A6: planın yılı 2000 ile 2100 arasında (sınırlar dahil); dışındaki yıl yüklenmez ve plan aranmaz. */
    @Test
    void planYearMustBeBetween2000And2100() {
        when(repository.findByStartYear(anyInt())).thenReturn(Optional.empty());
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        byte[] file = PlanExcel.write(List.of(new PlanCourse(0, 1, null, "BSM151", "Programlama", true,
                CourseLanguage.TR, new BigDecimal("3"), new BigDecimal("2"), new BigDecimal("4"),
                new BigDecimal("7"))));

        assertThat(service.importExcel(2000, "p.xlsx", new ByteArrayInputStream(file), "x", null).label())
                .isEqualTo("2000-2001");
        assertThat(service.importExcel(2100, "p.xlsx", new ByteArrayInputStream(file), "x", null).label())
                .isEqualTo("2100-2101");
        for (int year : new int[] {1999, 2101}) {
            assertThatThrownBy(() -> service.importExcel(year, "p.xlsx", new ByteArrayInputStream(file), "x", null))
                    .isInstanceOf(BadRequestException.class).hasMessage("Yıl 2000 ile 2100 arasında olmalı.");
            assertThatThrownBy(() -> service.resolve(year))
                    .isInstanceOf(BadRequestException.class).hasMessage("Yıl 2000 ile 2100 arasında olmalı.");
        }
        assertThat(service.resolve(2000).requestedLabel()).isEqualTo("2000-2001");
        assertThat(service.resolve(2100).requestedLabel()).isEqualTo("2100-2101");
    }

    @Test
    void missingYearFallsBackToNearestOlderPlan() {
        CurriculumPlan plan2025 = new CurriculumPlan(2025, "x", NOW);
        when(repository.findFirstByStartYearLessThanEqualOrderByStartYearDesc(2027)).thenReturn(Optional.of(plan2025));
        when(repository.findFirstByStartYearLessThanEqualOrderByStartYearDesc(2020)).thenReturn(Optional.empty());

        CurriculumService.Resolution fallback = service.resolve(2027);
        assertThat(fallback.exact()).isFalse();
        assertThat(fallback.requestedLabel()).isEqualTo("2027-2028");
        assertThat(fallback.planLabel()).isEqualTo("2025-2026");

        CurriculumService.Resolution none = service.resolve(2020);
        assertThat(none.planId()).isNull();
        assertThat(none.planLabel()).isNull();
    }
}
