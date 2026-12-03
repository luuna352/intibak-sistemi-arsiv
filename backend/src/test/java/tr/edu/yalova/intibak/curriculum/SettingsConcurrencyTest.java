package tr.edu.yalova.intibak.curriculum;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.function.Supplier;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

import tr.edu.yalova.intibak.PostgresTestConfig;
import tr.edu.yalova.intibak.common.BadRequestException;
import tr.edu.yalova.intibak.common.ConflictException;
import tr.edu.yalova.intibak.grade.GradeSystem;
import tr.edu.yalova.intibak.grade.GradeTableService;
import tr.edu.yalova.intibak.grade.YalovaGrade;

/** Gerçek işlemler: eski ekranın ve eşzamanlı isteklerin başka değişiklikleri ezmemesi. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(PostgresTestConfig.class)
class SettingsConcurrencyTest {
    @Autowired CurriculumService plans;
    @Autowired GradeTableService grades;
    @Autowired JdbcTemplate jdbc;
    @Autowired MockMvc mvc;
    private final List<Long> planIds = new ArrayList<>();
    private final List<Long> gradeIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        planIds.forEach(id -> jdbc.update("DELETE FROM curriculum_plan WHERE id = ?", id));
        gradeIds.forEach(id -> jdbc.update("DELETE FROM grade_table WHERE id = ?", id));
    }

    private byte[] excel(String name) {
        return PlanExcel.write(List.of(new PlanCourse(0, 1, null, "DEN101", name, true,
                CourseLanguage.TR, BigDecimal.TWO, BigDecimal.ONE, BigDecimal.TWO, BigDecimal.TEN)));
    }

    private CurriculumService.Detail newPlan() {
        var plan = plans.importExcel(2088, "plan.xlsx", new ByteArrayInputStream(excel("Ders")), "Üye 1", null);
        planIds.add(plan.id());
        return plan;
    }

    private GradeTableService.Detail newTable() {
        var table = grades.create("Deneme", GradeSystem.LETTER, "Üye 1");
        gradeIds.add(table.id());
        return table;
    }

    private List<CurriculumService.CourseInput> courses(String name) {
        return List.of(new CurriculumService.CourseInput(1, null, "DEN101", name, true, CourseLanguage.TR,
                BigDecimal.TWO, BigDecimal.ONE, BigDecimal.TWO, BigDecimal.TEN, "Birinci konu", null));
    }

    private List<GradeTableService.RowInput> rows(YalovaGrade grade) {
        return List.of(new GradeTableService.RowInput("A", null, null, grade));
    }

    @Test
    void oldPlanVersionCannotOverwriteCoursesAndReturnedVersionIsCurrent() {
        var opened = newPlan();
        var saved = plans.update(opened.id(), courses("Yeni ders"), "Üye 1", opened.version());
        assertThat(saved.version()).isGreaterThan(opened.version());
        assertThat(plans.get(saved.id()).version()).isEqualTo(saved.version());
        assertThat(plans.list()).anySatisfy(p -> {
            assertThat(p.id()).isEqualTo(saved.id());
            assertThat(p.version()).isEqualTo(saved.version());
        });
        assertThatThrownBy(() -> plans.update(opened.id(), courses("Eski ekran"), "Üye 2", opened.version()))
                .isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> plans.update(opened.id(), courses("Sürümsüz"), "Üye 2", null))
                .isInstanceOf(BadRequestException.class);
        assertThat(plans.get(saved.id()).courses().getFirst().name()).isEqualTo("Yeni ders");
        var again = plans.update(saved.id(), courses("Bir sonraki ders"), "Üye 1", saved.version());
        assertThat(again.version()).isGreaterThan(saved.version());
    }

    @Test
    void oldGradeVersionCannotOverwriteRowsAndReturnedVersionIsCurrent() {
        var opened = newTable();
        var saved = grades.update(opened.id(), "Yeni tablo", rows(YalovaGrade.BA), "Üye 1", opened.version());
        assertThat(saved.version()).isGreaterThan(opened.version());
        assertThat(grades.get(saved.id()).version()).isEqualTo(saved.version());
        assertThatThrownBy(() -> grades.update(opened.id(), "Eski ekran", rows(YalovaGrade.FF), "Üye 2", opened.version()))
                .isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> grades.update(opened.id(), "Sürümsüz", rows(YalovaGrade.FF), "Üye 2", null))
                .isInstanceOf(BadRequestException.class);
        assertThat(grades.get(saved.id()).rows().getFirst().targetLetter()).isEqualTo(YalovaGrade.BA);
        var again = grades.update(saved.id(), "Yeni tablo", rows(YalovaGrade.AA), "Üye 1", saved.version());
        assertThat(again.version()).isGreaterThan(saved.version());
    }

    @Test
    void excelReplacementAlsoRequiresTheOpenedVersion() {
        var opened = newPlan();
        var saved = plans.update(opened.id(), courses("Güncel ders"), "Üye 1", opened.version());
        byte[] file = excel("Excel dersi");
        assertThatThrownBy(() -> plans.importExcel(2088, "eski.xlsx", new ByteArrayInputStream(file), "Üye 2", opened.version()))
                .isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> plans.importExcel(2088, "eski.xlsx", new ByteArrayInputStream(file), "Üye 2", null))
                .isInstanceOf(BadRequestException.class);
        assertThat(plans.get(opened.id()).courses().getFirst().name()).isEqualTo("Güncel ders");
        var imported = plans.importExcel(2088, "yeni.xlsx", new ByteArrayInputStream(file), "Üye 2", saved.version());
        assertThat(imported.version()).isGreaterThan(saved.version());
        assertThat(plans.get(opened.id()).courses().getFirst().name()).isEqualTo("Excel dersi");
    }

    @Test
    void simultaneousPlanEditsKeepOnlyOneCompleteChange() throws Exception {
        var opened = newPlan();
        twoEdits(() -> plans.update(opened.id(), courses("Birinci"), "Üye 1", opened.version()).version(),
                () -> plans.update(opened.id(), courses("İkinci"), "Üye 2", opened.version()).version());
        var reloaded = plans.get(opened.id());
        assertThat(reloaded.courses()).hasSize(1);
        assertThat(reloaded.courses().getFirst().name()).isIn("Birinci", "İkinci");
        assertThat(reloaded.version()).isEqualTo(opened.version() + 1);
    }

    @Test
    void simultaneousGradeEditsKeepOnlyOneCompleteChange() throws Exception {
        var opened = newTable();
        twoEdits(() -> grades.update(opened.id(), "Birinci", rows(YalovaGrade.AA), "Üye 1", opened.version()).version(),
                () -> grades.update(opened.id(), "İkinci", rows(YalovaGrade.FF), "Üye 2", opened.version()).version());
        var reloaded = grades.get(opened.id());
        assertThat(reloaded.rows()).hasSize(1);
        assertThat(reloaded.rows().getFirst().targetLetter())
                .isEqualTo(reloaded.name().equals("Birinci") ? YalovaGrade.AA : YalovaGrade.FF);
        assertThat(reloaded.version()).isEqualTo(opened.version() + 1);
    }

    private void twoEdits(Supplier<Long> first, Supplier<Long> second) throws Exception {
        var start = new CountDownLatch(1);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var results = List.of(first, second).stream().map(edit -> pool.submit(() -> {
                if (!start.await(10, TimeUnit.SECONDS)) throw new IllegalStateException("Test başlamadı");
                try {
                    edit.get();
                    return "saved";
                } catch (ConflictException | OptimisticLockingFailureException e) {
                    return "conflict";
                }
            })).toList();
            start.countDown();
            var actual = new ArrayList<String>();
            for (var result : results) actual.add(result.get(20, TimeUnit.SECONDS));
            assertThat(actual).containsExactlyInAnyOrder("saved", "conflict");
        }
    }

    @Test
    void missingVersionCannotBypassHttpEditProtection() throws Exception {
        var plan = newPlan();
        var table = newTable();
        for (String url : List.of("/api/plans/" + plan.id(), "/api/grade-tables/" + table.id(), "/api/records/1")) {
            mvc.perform(put(url).with(user("UYE_1")).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                    .content("{}"))
                    .andExpect(status().isBadRequest());
        }
    }
}
