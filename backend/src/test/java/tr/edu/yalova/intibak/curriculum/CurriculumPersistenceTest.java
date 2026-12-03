package tr.edu.yalova.intibak.curriculum;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

import tr.edu.yalova.intibak.PostgresTestConfig;

/**
 * IT-10: ders planı Excel'i tekrar yüklenince dersler yeniden oluşur; ekrandan girilmiş ders içerikleri (Excel'de içerik
 * sütunu yok) aynı kod ve adlı derse gerçek veritabanında da aktarılır. Her adım ayrı bir işlemde çalışır.
 */
@SpringBootTest
@Import(PostgresTestConfig.class)
class CurriculumPersistenceTest {

    // Başka testlerin planlarıyla karışmasın diye kullanılmayan bir yıl.
    private static final int YEAR = 2091;

    @Autowired
    private CurriculumService service;

    @Autowired
    private JdbcTemplate jdbc;

    private static PlanCourse course(int position, String code, String name) {
        return new PlanCourse(position, 3, null, code, name, true, CourseLanguage.TR, new BigDecimal("3"),
                BigDecimal.ZERO, new BigDecimal("3"), new BigDecimal("5"));
    }

    private static CurriculumService.CourseInput withContent(CurriculumService.Course c, String content) {
        return new CurriculumService.CourseInput(c.semester(), c.groupName(), c.code(), c.name(), c.compulsory(),
                c.language(), c.theoryHours(), c.practiceHours(), c.credit(), c.ects(), content, c.electiveType());
    }

    @Test
    void contentsAreKeptByCodeAndNameWhenTheExcelIsUploadedAgain() {
        byte[] first = PlanExcel.write(List.of(course(0, "BSM201", "Veri Yapıları"), course(1, "BSM202", "Veri Tabanı")));
        CurriculumService.Detail plan = service.importExcel(YEAR, "plan.xlsx", new ByteArrayInputStream(first),
                "Sekreter", null);

        // İçerikler ekrandan girilir (BSM202'ye girilmez).
        List<CurriculumService.Course> courses = plan.courses();
        CurriculumService.Detail updated = service.update(plan.id(), List.of(withContent(courses.get(0), "Diziler\nAğaçlar"),
                withContent(courses.get(1), null)), "Sekreter", plan.version());

        // Excel düzeltilip tekrar yüklenir: kod küçük harfle, adda fazla boşluk; BSM202'nin adı değişmiş, yeni ders var.
        byte[] second = PlanExcel.write(List.of(course(0, "bsm201", "Veri  Yapıları"),
                course(1, "BSM202", "Veri Tabanı Yönetimi"), course(2, "BSM203", "İşletim Sistemleri")));
        service.importExcel(YEAR, "plan-duzeltilmis.xlsx", new ByteArrayInputStream(second), "Sekreter", updated.version());

        CurriculumService.Detail reloaded = service.get(plan.id());
        assertThat(reloaded.sourceFileName()).isEqualTo("plan-duzeltilmis.xlsx");
        assertThat(reloaded.courses()).extracting(CurriculumService.Course::code)
                .containsExactly("BSM201", "BSM202", "BSM203");
        assertThat(reloaded.courses()).extracting(CurriculumService.Course::content)
                .containsExactly("Diziler\nAğaçlar", null, null);
        // Eski ders satırları silinmiş; planda sadece yeni üç ders var.
        assertThat(jdbc.queryForObject("SELECT count(*) FROM plan_course WHERE plan_id = ?", Integer.class,
                plan.id())).isEqualTo(3);
    }
}
