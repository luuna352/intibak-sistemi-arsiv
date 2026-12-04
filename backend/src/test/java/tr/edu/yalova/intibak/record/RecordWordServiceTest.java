package tr.edu.yalova.intibak.record;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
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
        // Yalova tarafı: satırın Yalova notu, yarıyıl ve T / U+L plandan.
        assertThat(blocks.get(0).right().get(0)).containsEntry("y_not", "BB").containsEntry("y_yariyil", "2")
                .containsEntry("y_t", "3").containsEntry("y_u", "2").containsEntry("y_kredi", "4");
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
}
