package tr.edu.yalova.intibak.record;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import tr.edu.yalova.intibak.common.BadRequestException;
import tr.edu.yalova.intibak.common.NotFoundException;
import tr.edu.yalova.intibak.curriculum.CourseLanguage;
import tr.edu.yalova.intibak.curriculum.CurriculumPlan;
import tr.edu.yalova.intibak.curriculum.CurriculumPlanRepository;
import tr.edu.yalova.intibak.curriculum.PlanCourse;
import tr.edu.yalova.intibak.export.WordFormExporter;
import tr.edu.yalova.intibak.grade.YalovaGrade;
import tr.edu.yalova.intibak.transfer.TransferTypeFixtures;
import tr.edu.yalova.intibak.user.AppUser;
import tr.edu.yalova.intibak.user.AppUserRepository;
import tr.edu.yalova.intibak.user.Role;

/** Word çıktısına giden değerler: sadece sayılan dersler, plandan yarıyıl/saat, imza adları ve durum değişikliği. */
class RecordWordServiceTest {

    private static final Instant NOW = Instant.parse("2026-11-24T10:00:00Z");

    private RecordService records;
    private IntibakRecordRepository repository;
    private CurriculumPlanRepository plans;
    private AppUserRepository users;
    private IntibakExportRepository exports;
    private RecordWordService service;

    @BeforeEach
    void setUp() {
        records = mock(RecordService.class);
        repository = mock(IntibakRecordRepository.class);
        plans = mock(CurriculumPlanRepository.class);
        users = mock(AppUserRepository.class);
        exports = mock(IntibakExportRepository.class);
        service = new RecordWordService(records, repository, plans, users, exports, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    private static RecordService.CourseView course(String code, String name, String credit, String grade,
            String semester) {
        return new RecordService.CourseView(code, name, new BigDecimal(credit), new BigDecimal("6"), CourseLanguage.TR,
                grade, null, List.of(), null, semester);
    }

    private static RecordService.CourseView yalovaSnapshot(String code, String name, String credit,
            String semester, String theoryHours, String practiceHours) {
        return new RecordService.CourseView(code, name, new BigDecimal(credit), new BigDecimal("6"), CourseLanguage.TR,
                null, null, List.of(), null, semester,
                theoryHours == null ? null : new BigDecimal(theoryHours),
                practiceHours == null ? null : new BigDecimal(practiceHours));
    }

    private static RecordService.MatchView match(boolean counted, List<RecordService.CourseView> incoming,
            List<RecordService.CourseView> yalova, YalovaGrade grade) {
        return new RecordService.MatchView(counted, incoming, yalova, grade, null, List.of(), List.of(), counted,
                null, null, null, null);
    }

    private static RecordService.Detail detail(Integer decidedClass, List<RecordService.MatchView> matches) {
        RecordService.Evaluation evaluation = new RecordService.Evaluation(matches,
                new MatchCalculator.Placement(new BigDecimal("8"), 1, 1, "30 krediden az"));
        return new RecordService.Detail(1L, "10000000146", "Deneme Öğrenci", TransferTypeFixtures.YATAY_ID, "Yatay geçiş",
                "Ankara Üniversitesi", "Mühendislik Fakültesi Bilgisayar Mühendisliği", LocalDate.of(2025, 9, 15),
                PrepStatus.UNKNOWN, DepartmentLanguage.UNKNOWN, RecordStatus.DEGISTIRILIYOR, "Değiştiriliyor",
                "Üye 1", NOW, null, null, null, 7L, evaluation, decidedClass, decidedClass == null ? null : 3,
                List.of(), 2026, "2026-2027", List.of(), false, false, List.of(), 0L);
    }

    @Test
    void fieldsUseRecordYearPlacementAndCurrentSignatureNames() {
        AppUser chair = mock(AppUser.class);
        when(chair.getDisplayName()).thenReturn("Prof. Dr. Başkan");
        when(users.findByRole(Role.KOMISYON_BASKANI)).thenReturn(Optional.of(chair));

        Map<String, String> suggested = service.fields(detail(null, List.of()));
        assertThat(suggested).containsEntry("aktifYil", "2026 - 2027")
                .containsEntry("yerlesilenSinif", "1. SINIF")
                .containsEntry("oncekiKayitTarihi", "15/09/2025")
                .containsEntry("kayitTuru", "YATAY GEÇİŞ")
                .containsEntry("gelinenKurum", "ANKARA ÜNİVERSİTESİ MÜHENDİSLİK FAKÜLTESİ BİLGİSAYAR MÜHENDİSLİĞİ BÖLÜMÜ")
                .containsEntry("baskanAd", "Prof. Dr. Başkan")
                // Henüz adı girilmemiş üye: boş kalır (form elle doldurulabilir).
                .containsEntry("uye1Ad", "");
        // Komisyon sınıfı değiştirdiyse onun kararı yazılır.
        assertThat(service.fields(detail(2, List.of()))).containsEntry("yerlesilenSinif", "2. SINIF");
    }

    @Test
    void institutionAndNumberFormatting() {
        assertThat(RecordWordService.institution("İstanbul Üniversitesi", "Fizik Bölümü"))
                .isEqualTo("İSTANBUL ÜNİVERSİTESİ FİZİK BÖLÜMÜ");
        assertThat(RecordWordService.institution(" Ege Üniversitesi ", null)).isEqualTo("EGE ÜNİVERSİTESİ");
        assertThat(RecordWordService.number(new BigDecimal("4.0"))).isEqualTo("4");
        assertThat(RecordWordService.number(new BigDecimal("2.5"))).isEqualTo("2,5");
        assertThat(RecordWordService.number(null)).isEmpty();
    }

    @Test
    void onlyCountedMatchesWithPlanSemesterAndHours() {
        CurriculumPlan plan = new CurriculumPlan(2025, "x", NOW);
        plan.replaceCourses(List.of(new PlanCourse(0, 2, null, "BSM102", "Fizik 1", true, CourseLanguage.TR,
                new BigDecimal("3"), new BigDecimal("2"), new BigDecimal("4"), new BigDecimal("5"))), "x", NOW);
        when(plans.findById(7L)).thenReturn(Optional.of(plan));

        List<WordFormExporter.Block> blocks = service.blocks(detail(null, List.of(
                match(true, List.of(course("FIZ101", "Fizik I", "4", "BA", "1"), course(null, "Fizik Lab", "1", "CB",
                        "1")), List.of(course("BSM102", "Fizik 1", "4", null, null)), YalovaGrade.BB),
                match(false, List.of(course(null, "Seramik", "2", "AA", "2")),
                        List.of(course("BSM999", "Seçmeli", "3", null, null)), YalovaGrade.AA))));

        // Sayılmayan satır Word'e girmez.
        assertThat(blocks).hasSize(1);
        assertThat(blocks.get(0).left()).extracting(m -> m.get("s_ad")).containsExactly("Fizik I", "Fizik Lab");
        assertThat(blocks.get(0).left().get(0)).containsEntry("s_not", "BA").containsEntry("s_yariyil", "1");
        // Yalova tarafı: satırın Yalova notu, yarıyıl ve T / U+L plandan (V27 öncesi eski kayıt fallback).
        assertThat(blocks.get(0).right().get(0)).containsEntry("y_not", "BB").containsEntry("y_yariyil", "2")
                .containsEntry("y_t", "3").containsEntry("y_u", "2").containsEntry("y_kredi", "4");
    }

    /** Satırlar Yalova yarıyılına göre; yarıyılı olmayan (havuz dersi) sonda, aynı yarıyıldakiler kayıttaki sırayla. */
    @Test
    void rowsAreOrderedByYalovaSemesterWithBlankSemestersLast() {
        List<WordFormExporter.Block> blocks = service.blocks(detail(null, List.of(
                match(true, List.of(course(null, "Mobile", "3", "AA", "6")),
                        List.of(yalovaSnapshot("BSM000", "Mobil Uygulama Geliştirme", "3", null, "3", "0")),
                        YalovaGrade.AA),
                match(true, List.of(course(null, "Data Structures", "4", "BA", "3")),
                        List.of(yalovaSnapshot("BSM201", "Veri Yapıları", "4", "3", "3", "0")), YalovaGrade.BA),
                match(true, List.of(course(null, "Physics", "4", "BB", "1")),
                        List.of(yalovaSnapshot("FZK151", "Fizik 1", "4", "1", "3", "2")), YalovaGrade.BB),
                match(true, List.of(course(null, "Calculus", "4", "CB", "1")),
                        List.of(yalovaSnapshot("MAT151", "Calculus 1", "4", "1", "4", "0")), YalovaGrade.CB),
                match(true, List.of(course(null, "Linear Algebra", "3", "CC", "2")),
                        List.of(yalovaSnapshot("MAT154", "Lineer Cebir", "3", "2", "3", "0")), YalovaGrade.CC))));

        assertThat(blocks).extracting(b -> b.right().get(0).get("y_ad")).containsExactly(
                "Fizik 1", "Calculus 1", "Lineer Cebir", "Veri Yapıları", "Mobil Uygulama Geliştirme");
    }

    /**
     * A-14: eski (V27 öncesi) satırdaki ders kaydın planında yoksa (kayıt 11: kayıt 2022 planında, eşleşme 2025 planından)
     * diğer planlara bakılır; birden çok planda varsa en yeni yılınki alınır.
     */
    @Test
    void legacyRowMissingFromRecordPlanUsesNewestOtherPlan() {
        CurriculumPlan own = new CurriculumPlan(2022, "x", NOW);
        own.replaceCourses(List.of(new PlanCourse(0, 1, null, "FZK151", "Fizik 1", true, CourseLanguage.TR,
                new BigDecimal("3"), new BigDecimal("2"), new BigDecimal("4"), new BigDecimal("5"))), "x", NOW);
        CurriculumPlan older = new CurriculumPlan(2021, "x", NOW);
        older.replaceCourses(List.of(new PlanCourse(0, 4, null, "BSM227", "Diferansiyel Denklemler", true,
                CourseLanguage.TR, new BigDecimal("2"), new BigDecimal("0"), new BigDecimal("2"), new BigDecimal("3"))),
                "x", NOW);
        // Satırdaki ders 4 kredi / 6 AKTS (course(...) yardımcısı); yalnızca 2025'teki birebir aynı.
        CurriculumPlan newest = new CurriculumPlan(2025, "x", NOW);
        newest.replaceCourses(List.of(new PlanCourse(0, 3, null, "BSM227", "Diferansiyel Denklemler", true,
                CourseLanguage.TR, new BigDecimal("4"), new BigDecimal("0"), new BigDecimal("4"), new BigDecimal("6"))),
                "x", NOW);
        when(plans.findById(7L)).thenReturn(Optional.of(own));
        when(plans.findAllByOrderByStartYearAsc()).thenReturn(List.of(older, newest));

        List<WordFormExporter.Block> blocks = service.blocks(detail(null, List.of(
                match(true, List.of(course(null, "Diferansiyel Denklemler", "4", "BA", "3")),
                        List.of(course("BSM227", "Diferansiyel Denklemler", "4", null, null)), YalovaGrade.BA))));

        assertThat(blocks.get(0).right().get(0)).containsEntry("y_yariyil", "3").containsEntry("y_t", "4")
                .containsEntry("y_u", "0");
    }

    /** A-14: diğer planlardaki ders kredisi ya da AKTS'si farklıysa alınmaz; yarıyıl ve saatler boş kalır. */
    @Test
    void otherPlanCourseWithDifferentCreditIsNotUsed() {
        CurriculumPlan own = new CurriculumPlan(2022, "x", NOW);
        CurriculumPlan other = new CurriculumPlan(2025, "x", NOW);
        other.replaceCourses(List.of(new PlanCourse(0, 3, null, "BSM227", "Diferansiyel Denklemler", true,
                CourseLanguage.TR, new BigDecimal("3"), new BigDecimal("0"), new BigDecimal("3"), new BigDecimal("6"))),
                "x", NOW);
        when(plans.findById(7L)).thenReturn(Optional.of(own));
        when(plans.findAllByOrderByStartYearAsc()).thenReturn(List.of(other));

        List<WordFormExporter.Block> blocks = service.blocks(detail(null, List.of(
                match(true, List.of(course(null, "Diferansiyel Denklemler", "4", "BA", "3")),
                        List.of(course("BSM227", "Diferansiyel Denklemler", "4", null, null)), YalovaGrade.BA))));

        assertThat(blocks.get(0).right().get(0)).containsEntry("y_kredi", "4").containsEntry("y_yariyil", "")
                .containsEntry("y_t", "").containsEntry("y_u", "");
    }

    /**
     * Ders plandan silinmiş ya da kodu/adı değişmişse: kod, ad, kredi, AKTS ve not kayıttan gelir; plandan okunan yarıyıl
     * ve T / U+L boş kalır (çıktı hata vermez). Kodu aynı kalıp adı değişen ders koduyla bulunur, kayıttaki ad yazılır.
     */
    @Test
    void courseRemovedOrRenamedInPlanKeepsRecordValues() {
        CurriculumPlan plan = new CurriculumPlan(2025, "x", NOW);
        plan.replaceCourses(List.of(new PlanCourse(0, 3, null, "BSM201", "Veri Yapıları ve Algoritmalar", true,
                CourseLanguage.TR, new BigDecimal("3"), new BigDecimal("0"), new BigDecimal("3"), new BigDecimal("5"))),
                "x", NOW);
        when(plans.findById(7L)).thenReturn(Optional.of(plan));

        List<WordFormExporter.Block> blocks = service.blocks(detail(null, List.of(
                match(true, List.of(course("BIL201", "Veri Yapıları", "3", "AA", "3")),
                        List.of(course("BSM201", "Veri Yapıları", "3", null, null)), YalovaGrade.AA),
                match(true, List.of(course("FIZ101", "Fizik I", "4", "BA", "1")),
                        List.of(course("BSM102", "Fizik 1", "4", null, null)), YalovaGrade.BA))));

        assertThat(blocks).hasSize(2);
        assertThat(blocks.get(0).right().get(0)).containsEntry("y_ad", "Veri Yapıları").containsEntry("y_yariyil", "3")
                .containsEntry("y_t", "3").containsEntry("y_u", "0");
        assertThat(blocks.get(1).right().get(0)).containsEntry("y_kod", "BSM102").containsEntry("y_ad", "Fizik 1")
                .containsEntry("y_kredi", "4").containsEntry("y_not", "BA")
                .containsEntry("y_yariyil", "").containsEntry("y_t", "").containsEntry("y_u", "");
    }

    @Test
    void snapshottedSemesterAndHoursSurvivePlanCourseDeletion() {
        // Ders plandan silinmiş olsa bile kayıtta saklanan yarıyıl, T ve U+L Word'e yazılır.
        CurriculumPlan emptyPlan = new CurriculumPlan(2025, "x", NOW);
        emptyPlan.replaceCourses(List.of(), "x", NOW);
        when(plans.findById(7L)).thenReturn(Optional.of(emptyPlan));

        List<WordFormExporter.Block> blocks = service.blocks(detail(null, List.of(
                match(true, List.of(course("FIZ101", "Fizik I", "4", "BA", "1")),
                        List.of(yalovaSnapshot("BSM102", "Fizik 1", "4", "2", "3", "2")), YalovaGrade.BB))));

        assertThat(blocks).hasSize(1);
        assertThat(blocks.get(0).right().get(0))
                .containsEntry("y_yariyil", "2")
                .containsEntry("y_t", "3")
                .containsEntry("y_u", "2")
                .containsEntry("y_not", "BB");
        verify(plans, never()).findById(any());
    }

    @Test
    void snapshottedSemesterAndHoursSurvivePlanCourseModification() {
        // Dersin yarıyılı ve T / U+L saatleri planda sonradan değişse de Word kayıttaki anlık görüntüyü kullanır.
        CurriculumPlan modifiedPlan = new CurriculumPlan(2025, "x", NOW);
        modifiedPlan.replaceCourses(List.of(new PlanCourse(0, 6, null, "BSM102", "Fizik 1", true, CourseLanguage.TR,
                new BigDecimal("1"), new BigDecimal("0"), new BigDecimal("4"), new BigDecimal("5"))), "x", NOW);
        when(plans.findById(7L)).thenReturn(Optional.of(modifiedPlan));

        List<WordFormExporter.Block> blocks = service.blocks(detail(null, List.of(
                match(true, List.of(course("FIZ101", "Fizik I", "4", "BA", "1")),
                        List.of(yalovaSnapshot("BSM102", "Fizik 1", "4", "2", "3", "2")), YalovaGrade.BB))));

        assertThat(blocks).hasSize(1);
        assertThat(blocks.get(0).right().get(0))
                .containsEntry("y_yariyil", "2")
                .containsEntry("y_t", "3")
                .containsEntry("y_u", "2");
        verify(plans, never()).findById(any());
    }

    @Test
    void electivePoolSnapshotWithNullSemesterDoesNotLeakLivePlanEdits() {
        // Seçmeli havuz dersinin yarıyılı meşru olarak null'dır (T ve U anlık görüntüde var): canlı plan okunmaz.
        CurriculumPlan modifiedPlan = new CurriculumPlan(2025, "x", NOW);
        modifiedPlan.replaceCourses(List.of(new PlanCourse(0, 6, null, "BSM329", "Siber Güvenlik", false,
                CourseLanguage.TR, new BigDecimal("1"), new BigDecimal("2"), new BigDecimal("3"), new BigDecimal("5"))),
                "x", NOW);
        when(plans.findById(7L)).thenReturn(Optional.of(modifiedPlan));

        List<WordFormExporter.Block> blocks = service.blocks(detail(null, List.of(
                match(true, List.of(course("SEC1", "Güvenlik", "3", "AA", "5")),
                        List.of(yalovaSnapshot("BSM329", "Siber Güvenlik", "3", null, "3", "0")), YalovaGrade.AA))));

        assertThat(blocks).hasSize(1);
        assertThat(blocks.get(0).right().get(0))
                .containsEntry("y_yariyil", "")
                .containsEntry("y_t", "3")
                .containsEntry("y_u", "0");
        verify(plans, never()).findById(any());
    }

    @Test
    void legacyFallbackResolvesBsm4xxPlaceholderByExactCodeAndName() {
        CurriculumPlan plan = new CurriculumPlan(2025, "x", NOW);
        plan.replaceCourses(List.of(
                new PlanCourse(0, 7, null, "BSM4XX", "Teknik Seçmeli Ders 4", false, CourseLanguage.TR,
                        new BigDecimal("3"), new BigDecimal("0"), new BigDecimal("3"), new BigDecimal("5")),
                new PlanCourse(1, 8, null, "BSM4XX", "Teknik Seçmeli Ders 5", false, CourseLanguage.TR,
                        new BigDecimal("2"), new BigDecimal("1"), new BigDecimal("3"), new BigDecimal("5"))),
                "x", NOW);
        when(plans.findById(7L)).thenReturn(Optional.of(plan));

        List<WordFormExporter.Block> blocks = service.blocks(detail(null, List.of(
                match(true, List.of(course("SEC1", "Seçmeli", "3", "AA", "7")),
                        List.of(course("BSM4XX", "Teknik Seçmeli Ders 5", "3", null, null)), YalovaGrade.AA),
                match(true, List.of(course("SEC2", "Diğer", "3", "BA", "7")),
                        List.of(course("BSM4XX", "Planda Olmayan Seçmeli", "3", null, null)), YalovaGrade.BA))));

        assertThat(blocks).hasSize(2);
        assertThat(blocks.get(0).right().get(0))
                .containsEntry("y_yariyil", "8")
                .containsEntry("y_t", "2")
                .containsEntry("y_u", "1");
        // Planda adı olmayan BSM4XX, yer tutucu kod çakışmasıyla ilk BSM4XX'i çekmez.
        assertThat(blocks.get(1).right().get(0))
                .containsEntry("y_yariyil", "")
                .containsEntry("y_t", "")
                .containsEntry("y_u", "");
    }

    @Test
    void exportFileNameStripsControlCharacters() {
        assertThat(RecordWordService.exportFileName("Deneme Öğrenci")).isEqualTo("Intibak - Deneme Öğrenci.docx");
        assertThat(RecordWordService.exportFileName("Ayşe\r\nX-Injected: 1\tYılmaz"))
                .isEqualTo("Intibak - Ayşe X-Injected: 1 Yılmaz.docx");
        assertThat(RecordWordService.exportFileName(" \r\n ")).isEqualTo("Intibak.docx");
    }

    @Test
    void exportMarksRecordAndRefusesCancelled() {
        IntibakRecord record = new IntibakRecord(new IntibakRecord.StudentInfo("10000000146", "Deneme Öğrenci",
                TransferTypeFixtures.yatay(), null, null, null, PrepStatus.UNKNOWN, DepartmentLanguage.UNKNOWN), "Üye 1", NOW);
        when(repository.findByIdForUpdate(1L)).thenReturn(Optional.of(record));
        when(records.get(1L)).thenReturn(detail(null, List.of()));
        when(exports.maxVersion(1L)).thenReturn(2);
        when(exports.save(any())).thenAnswer(inv -> inv.getArgument(0));

        RecordWordService.Export export = service.export(1L, "Sekreter");

        assertThat(export.fileName()).isEqualTo("Intibak - Deneme Öğrenci.docx");
        assertThat(export.data()).isNotEmpty();
        assertThat(record.getStatus()).isEqualTo(RecordStatus.WORDE_AKTARILDI);
        assertThat(record.getUpdatedByName()).isEqualTo("Sekreter");

        // Dosya arşive bir sonraki sürüm numarasıyla yazılır (önceden 2 çıktı vardı -> 3).
        ArgumentCaptor<IntibakExport> archived = ArgumentCaptor.forClass(IntibakExport.class);
        verify(exports).save(archived.capture());
        assertThat(archived.getValue().getVersion()).isEqualTo(3);
        assertThat(archived.getValue().getData()).isEqualTo(export.data());
        assertThat(archived.getValue().getCreatedByName()).isEqualTo("Sekreter");

        record.cancel("Sekreter", NOW);
        assertThatThrownBy(() -> service.export(1L, "Sekreter")).isInstanceOf(BadRequestException.class)
                .hasMessageContaining("İptal edilmiş");
    }

    @Test
    void archivedFileBelongsToItsRecord() {
        // Adresteki kayıt numarası başka bir kayda aitse dosya verilmez.
        when(exports.findByIdAndRecordId(5L, 2L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.exportFile(2L, 5L)).isInstanceOf(NotFoundException.class);
        when(repository.existsById(9L)).thenReturn(false);
        assertThatThrownBy(() -> service.exports(9L)).isInstanceOf(NotFoundException.class);
    }

    @Test
    void deleteExportRemovesExportOnUnlockedRecord() {
        IntibakRecord record = new IntibakRecord(new IntibakRecord.StudentInfo("10000000146", "Deneme Öğrenci",
                TransferTypeFixtures.yatay(), null, null, null, PrepStatus.UNKNOWN, DepartmentLanguage.UNKNOWN),
                "Üye 1", NOW);
        IntibakExport export = new IntibakExport(1L, 1, "Intibak - Deneme Öğrenci.docx", new byte[] { 1, 2 },
                "Sekreter", NOW);
        when(repository.findByIdForUpdate(1L)).thenReturn(Optional.of(record));
        when(exports.findByIdAndRecordId(10L, 1L)).thenReturn(Optional.of(export));

        service.deleteExport(1L, 10L);

        verify(repository).findByIdForUpdate(1L);
        verify(exports).delete(export);
    }

    @Test
    void deleteExportThrowsNotFoundForMissingRecordOrExport() {
        when(repository.findByIdForUpdate(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.deleteExport(99L, 10L)).isInstanceOf(NotFoundException.class);

        IntibakRecord record = new IntibakRecord(new IntibakRecord.StudentInfo("10000000146", "Deneme Öğrenci",
                TransferTypeFixtures.yatay(), null, null, null, PrepStatus.UNKNOWN, DepartmentLanguage.UNKNOWN),
                "Üye 1", NOW);
        when(repository.findByIdForUpdate(1L)).thenReturn(Optional.of(record));
        when(exports.findByIdAndRecordId(10L, 1L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.deleteExport(1L, 10L)).isInstanceOf(NotFoundException.class);
        verify(exports, never()).delete(any());
    }

    @Test
    void deleteExportRejectsLockedAndCancelledRecords() {
        IntibakRecord locked = new IntibakRecord(new IntibakRecord.StudentInfo("10000000146", "Deneme Öğrenci",
                TransferTypeFixtures.yatay(), null, null, null, PrepStatus.UNKNOWN, DepartmentLanguage.UNKNOWN),
                "Üye 1", NOW);
        locked.markExported("Sekreter", NOW);
        when(repository.findByIdForUpdate(1L)).thenReturn(Optional.of(locked));

        assertThatThrownBy(() -> service.deleteExport(1L, 10L))
                .isInstanceOf(BadRequestException.class)
                .hasMessage(RecordService.LOCKED_MESSAGE);

        IntibakRecord cancelled = new IntibakRecord(new IntibakRecord.StudentInfo("10000000146", "Deneme Öğrenci",
                TransferTypeFixtures.yatay(), null, null, null, PrepStatus.UNKNOWN, DepartmentLanguage.UNKNOWN),
                "Üye 1", NOW);
        cancelled.cancel("Sekreter", NOW);
        when(repository.findByIdForUpdate(2L)).thenReturn(Optional.of(cancelled));

        assertThatThrownBy(() -> service.deleteExport(2L, 10L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("İptal edilmiş");
        verify(exports, never()).delete(any());
    }
}
