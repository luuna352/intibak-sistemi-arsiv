package tr.edu.yalova.intibak.record;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.test.util.ReflectionTestUtils;

import tr.edu.yalova.intibak.common.BadRequestException;
import tr.edu.yalova.intibak.curriculum.CourseLanguage;
import tr.edu.yalova.intibak.curriculum.CurriculumPlan;
import tr.edu.yalova.intibak.curriculum.CurriculumPlanRepository;
import tr.edu.yalova.intibak.curriculum.PlanCourse;
import tr.edu.yalova.intibak.grade.GradeSystem;
import tr.edu.yalova.intibak.grade.GradeTable;
import tr.edu.yalova.intibak.grade.GradeTableRepository;
import tr.edu.yalova.intibak.grade.GradeTableRow;
import tr.edu.yalova.intibak.grade.YalovaGrade;
import tr.edu.yalova.intibak.setting.ActiveYearService;
import tr.edu.yalova.intibak.transfer.TransferType;
import tr.edu.yalova.intibak.transfer.TransferTypeFixtures;
import tr.edu.yalova.intibak.transfer.TransferTypeRepository;

/** Kayıt kuralları: TC kontrolü, 4 durum geçişleri, iptal/geri al, arama ve TC gizleme. */
class RecordServiceTest {

    private static final Instant NOW = Instant.parse("2026-11-21T10:00:00Z");
    // Resmi algoritmayı geçen örnek numara (gerçek bir kişiye ait değil, sadece kontrol hanesi tutuyor).
    private static final String VALID_TC = "10000000146";

    private IntibakRecordRepository repository;
    private GradeTableRepository gradeTables;
    private CurriculumPlanRepository plans;
    private TransferTypeRepository transferTypes;
    private static final TransferType YATAY = TransferTypeFixtures.yatay();
    private static final Long YATAY_ID = TransferTypeFixtures.YATAY_ID;
    private static final Long DGS_ID = TransferTypeFixtures.DGS_ID;
    private RecordService service;

    @BeforeEach
    void setUp() {
        repository = mock(IntibakRecordRepository.class);
        gradeTables = mock(GradeTableRepository.class);
        plans = mock(CurriculumPlanRepository.class);
        transferTypes = mock(TransferTypeRepository.class);
        when(transferTypes.findById(YATAY_ID)).thenReturn(Optional.of(YATAY));
        // Ayarlardaki aktif yıl 2026 (2026-2027).
        ActiveYearService activeYear = mock(ActiveYearService.class);
        when(activeYear.startYear()).thenReturn(2026);
        service = new RecordService(repository, gradeTables, plans, transferTypes,
                activeYear,
                Clock.fixed(NOW, ZoneOffset.UTC));
    }

    private static RecordService.Input input(String tc, String name) {
        return new RecordService.Input(tc, name, YATAY_ID, " Ankara Üniversitesi ", "Mühendislik Fakültesi",
                LocalDate.of(2026, 9, 15), null, null, null, null, List.of(), null, null, true);
    }

    private IntibakRecord existing() {
        IntibakRecord record = new IntibakRecord(RecordService.validate(input(VALID_TC, "Ayşe Yılmaz"), YATAY), "Üye 1", NOW);
        when(repository.findById(1L)).thenReturn(Optional.of(record));
        return record;
    }

    @Test
    void tcChecksum() {
        assertThat(TcNo.isValid(VALID_TC)).isTrue();
        assertThat(TcNo.isValid("10000000147")).isFalse();
        assertThat(TcNo.isValid("01234567890")).isFalse();
        assertThat(TcNo.isValid("123")).isFalse();
        assertThat(TcNo.mask("12345678901")).isEqualTo("123•••••901");
    }

    @Test
    void createStartsAsOlusturuluyorWithCreatorName() {
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        RecordService.Detail created = service.create(input(VALID_TC, "  Ayşe Yılmaz "), "Dr. Deneme");

        assertThat(created.status()).isEqualTo(RecordStatus.OLUSTURULUYOR);
        assertThat(created.fullName()).isEqualTo("Ayşe Yılmaz");
        assertThat(created.university()).isEqualTo("Ankara Üniversitesi");
        assertThat(created.facultyDepartment()).isEqualTo("Mühendislik Fakültesi");
        assertThat(created.createdByName()).isEqualTo("Dr. Deneme");
        assertThat(created.updatedByName()).isNull();
    }

    /** S11: pasif tür yeni kayıtta seçilemez; zaten o türdeki kayıt değiştirilirken türü kalır. */
    @Test
    void inactiveTransferTypeStaysOnlyOnItsOwnRecords() {
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        TransferType af = TransferTypeFixtures.withId(
                new TransferType("Af", tr.edu.yalova.intibak.transfer.ClassRule.BY_CREDIT, null, null, "x", NOW), 3L);
        ReflectionTestUtils.setField(af, "active", false);
        when(transferTypes.findById(3L)).thenReturn(Optional.of(af));
        RecordService.Input withAf = new RecordService.Input(VALID_TC, "Ayşe Yılmaz", 3L, "Ankara Üniversitesi",
                "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15), null, null, null, null, List.of(), null, null,
                true);

        assertThatThrownBy(() -> service.create(withAf, "Üye 1"))
                .isInstanceOf(BadRequestException.class).hasMessage("\"Af\" kayıt türü pasif; başka bir tür seçin.");
        // Yatay geçişteki kayıt pasif türe geçirilemez.
        existing();
        assertThatThrownBy(() -> service.update(1L, withAf, "Üye 2"))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("pasif");

        // Af ile açılmış eski kayıt değiştirilebilir, türü kalır.
        IntibakRecord old = new IntibakRecord(RecordService.validate(withAf, af), "Üye 1", NOW);
        when(repository.findById(1L)).thenReturn(Optional.of(old));
        RecordService.Detail updated = service.update(1L, withAf, "Üye 2");
        assertThat(updated.transferTypeId()).isEqualTo(3L);
        assertThat(updated.transferTypeLabel()).isEqualTo("Af");

        RecordService.Input unknown = new RecordService.Input(VALID_TC, "Ayşe Yılmaz", 99L, "Ankara Üniversitesi",
                "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15), null, null, null, null, List.of(), null, null,
                true);
        assertThatThrownBy(() -> service.create(unknown, "Üye 1"))
                .isInstanceOf(BadRequestException.class).hasMessage("Geçiş türü bulunamadı.");
    }

    @Test
    void academicYearDefaultsToActiveYearAndStaysWithTheRecord() {
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        RecordService.Input base = input(VALID_TC, "Ayşe");

        // Yıl seçilmezse ayarlardaki aktif yıl yazılır.
        RecordService.Detail created = service.create(base, "Üye 1");
        assertThat(created.academicStartYear()).isEqualTo(2026);
        assertThat(created.academicYearLabel()).isEqualTo("2026-2027");

        // Komisyon başka bir yıl seçebilir.
        assertThat(service.create(withYear(base, 2025), "Üye 1").academicYearLabel()).isEqualTo("2025-2026");

        // Değiştirirken yıl gelmezse kaydın kendi yılı kalır, gelirse değişir.
        IntibakRecord record = existing();
        record.setAcademicStartYear(2024);
        assertThat(service.update(1L, base, "Üye 2").academicStartYear()).isEqualTo(2024);
        assertThat(service.update(1L, withYear(base, 2027), "Üye 2").academicStartYear()).isEqualTo(2027);

        // Aralık dışı yıl kaydedilmez.
        assertThatThrownBy(() -> service.create(withYear(base, 1999), "Üye 1"))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("Eğitim-öğretim yılı");
    }

    /** A6: kaydın yılı 2000 ile 2100 arasında (sınırlar dahil), yeni kayıtta da değiştirirken de. */
    @Test
    void recordYearBoundsAre2000And2100() {
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        RecordService.Input base = input(VALID_TC, "Ayşe");

        assertThat(service.create(withYear(base, 2000), "Üye 1").academicYearLabel()).isEqualTo("2000-2001");
        assertThat(service.create(withYear(base, 2100), "Üye 1").academicYearLabel()).isEqualTo("2100-2101");
        assertThatThrownBy(() -> service.create(withYear(base, 2101), "Üye 1"))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Eğitim-öğretim yılı 2000 ile 2100 arasında olmalı.");

        IntibakRecord record = existing();
        record.setAcademicStartYear(2024);
        for (int year : new int[] {1999, 2101}) {
            assertThatThrownBy(() -> service.update(1L, withYear(base, year), "Üye 2"))
                    .isInstanceOf(BadRequestException.class).hasMessageContaining("Eğitim-öğretim yılı");
        }
        // Reddedilen değişiklik kaydın yılını değiştirmez.
        assertThat(record.getAcademicStartYear()).isEqualTo(2024);
    }

    private static RecordService.Input withYear(RecordService.Input in, int year) {
        return new RecordService.Input(in.tcNo(), in.fullName(), in.transferTypeId(), in.university(),
                in.facultyDepartment(), in.registrationDate(), in.prepStatus(), in.departmentLanguage(),
                in.gradeTableId(), in.planId(), in.matches(), in.placementClassLevel(), in.placementSemester(),
                in.confirmed(), in.sourceCourses(), year);
    }

    @Test
    void savesStudentGradeScaleAndUsesItInTheEvaluation() {
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        GradeTable pt1 = new GradeTable("PT1", "100'lük", GradeSystem.SCORE, "x", NOW);
        pt1.replace("100'lük", List.of(new GradeTableRow(0, null, new BigDecimal("75"), new BigDecimal("84"), YalovaGrade.BB),
                new GradeTableRow(1, null, new BigDecimal("85"), new BigDecimal("100"), YalovaGrade.AA)), "x", NOW);
        when(gradeTables.existsById(1L)).thenReturn(true);
        when(gradeTables.findById(1L)).thenReturn(Optional.of(pt1));
        RecordService.MatchInput match = new RecordService.MatchInput(true,
                List.of(new RecordService.CourseInput(null, "Fizik", new BigDecimal("4"), null, CourseLanguage.TR, "BA",
                        null)),
                List.of(new RecordService.CourseInput("BSM103", "Fizik", new BigDecimal("4"), null, CourseLanguage.TR,
                        null, null)));
        List<RecordService.ScaleInput> scale = List.of(
                new RecordService.ScaleInput(" BA ", new BigDecimal("80"), new BigDecimal("85")));

        RecordService.Detail saved = service.create(new RecordService.Input(VALID_TC, "Ayşe", YATAY_ID, "Ankara Üniversitesi",
                "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15), null, null, 1L, null, List.of(match), null, null, true, null, null, scale), "Üye 1");

        // BA -> öğrenci lehine 85 -> PT1'de 85-100 -> AA.
        assertThat(saved.evaluation().matches().get(0).grade()).isEqualTo(YalovaGrade.AA);
        assertThat(saved.gradeScale()).containsExactly(
                new RecordService.ScaleView("BA", new BigDecimal("80"), new BigDecimal("85")));

        // Aynı harf iki kez ya da alt puan üst puandan büyük: kaydedilmez.
        List<RecordService.ScaleInput> twice = List.of(new RecordService.ScaleInput("BA", null, new BigDecimal("85")),
                new RecordService.ScaleInput("ba", null, new BigDecimal("80")));
        assertThatThrownBy(() -> service.create(new RecordService.Input(VALID_TC, "Ayşe", YATAY_ID, "Ankara Üniversitesi",
                "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15), null, null, null, null, List.of(), null, null, true, null, null, twice), "Üye 1"))
                .hasMessageContaining("iki kez");
        List<RecordService.ScaleInput> reversed = List.of(
                new RecordService.ScaleInput("BA", new BigDecimal("90"), new BigDecimal("85")));
        assertThatThrownBy(() -> service.create(new RecordService.Input(VALID_TC, "Ayşe", YATAY_ID, "Ankara Üniversitesi",
                "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15), null, null, null, null, List.of(), null, null, true, null, null, reversed), "Üye 1"))
                .hasMessageContaining("alt puanı üst puandan büyük");
    }

    @Test
    void registrationDateCannotBeInTheFutureInTurkeyTime() {
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        RecordService.Input today = input(VALID_TC, "Ayşe");
        RecordService.Input tomorrow = new RecordService.Input(VALID_TC, "Ayşe", YATAY_ID, "Ankara Üniversitesi", "Mühendislik Fakültesi",
                LocalDate.of(2026, 11, 22), null, null, null, null, List.of(), null, null, true);
        RecordService.Input todayInTurkey = new RecordService.Input(VALID_TC, "Ayşe", YATAY_ID, "Ankara Üniversitesi", "Mühendislik Fakültesi",
                LocalDate.of(2026, 11, 21), null, null, null, null, List.of(), null, null, true);

        assertThat(service.create(today, "Üye 1").registrationDate()).isEqualTo(LocalDate.of(2026, 9, 15));
        assertThat(service.create(todayInTurkey, "Üye 1").registrationDate()).isEqualTo(LocalDate.of(2026, 11, 21));
        assertThatThrownBy(() -> service.create(tomorrow, "Üye 1"))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("Kayıt tarihi bugünden ileri olamaz");

        // UTC'de hâlâ 20 Kasım ama Türkiye'de 21 Kasım 01:30: bugünün tarihi kabul edilir.
        ActiveYearService activeYear = mock(ActiveYearService.class);
        when(activeYear.startYear()).thenReturn(2026);
        RecordService afterMidnight = new RecordService(repository, gradeTables, mock(CurriculumPlanRepository.class),
                transferTypes, activeYear, Clock.fixed(Instant.parse("2026-11-20T22:30:00Z"), ZoneOffset.UTC));
        assertThat(afterMidnight.create(todayInTurkey, "Üye 1").registrationDate()).isEqualTo(LocalDate.of(2026, 11, 21));
    }

    @Test
    void everyStudentFieldIsRequiredAndRegistrationDateStartsIn2010() {
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        assertThatThrownBy(() -> service.create(student(" ", "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15)), "Üye 1"))
                .isInstanceOf(BadRequestException.class).hasMessage("Geldiği üniversite girilmeli.");
        assertThatThrownBy(() -> service.create(student("Ankara Üniversitesi", null, LocalDate.of(2026, 9, 15)), "Üye 1"))
                .isInstanceOf(BadRequestException.class).hasMessage("Fakülte / bölüm girilmeli.");
        assertThatThrownBy(() -> service.create(student("Ankara Üniversitesi", "Mühendislik Fakültesi", null), "Üye 1"))
                .isInstanceOf(BadRequestException.class).hasMessage("Kayıt tarihi girilmeli.");
        // Sınır değer: 31.12.2009 red, 01.01.2010 kabul.
        assertThatThrownBy(() -> service.create(
                student("Ankara Üniversitesi", "Mühendislik Fakültesi", LocalDate.of(2009, 12, 31)), "Üye 1"))
                .isInstanceOf(BadRequestException.class).hasMessage("Kayıt tarihi 2010'dan eski olamaz.");
        assertThat(service.create(student("Ankara Üniversitesi", "Mühendislik Fakültesi", LocalDate.of(2010, 1, 1)),
                "Üye 1").registrationDate()).isEqualTo(LocalDate.of(2010, 1, 1));
    }

    private static RecordService.Input student(String university, String faculty, LocalDate registrationDate) {
        return new RecordService.Input(VALID_TC, "Ayşe", YATAY_ID, university, faculty, registrationDate,
                null, null, null, null, List.of(), null, null, true);
    }

    @Test
    void invalidInputIsRejected() {
        assertThatThrownBy(() -> RecordService.validate(input("10000000147", "Ayşe"), YATAY))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("TC");
        assertThatThrownBy(() -> RecordService.validate(input(VALID_TC, " "), YATAY))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("Ad-soyad");
        assertThatThrownBy(() -> RecordService.validate(
                new RecordService.Input(VALID_TC, "Ayşe", null, "Ankara Üniversitesi", "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15), null, null, null, null, null, null, null,
                        true), null))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("Geçiş türü");
    }

    @Test
    void updateMovesToDegistiriliyorAndRecordsEditor() {
        existing();

        RecordService.Detail updated = service.update(1L, input(VALID_TC, "Ayşe Yılmaz Kaya"), "Üye 2");

        assertThat(updated.status()).isEqualTo(RecordStatus.DEGISTIRILIYOR);
        assertThat(updated.updatedByName()).isEqualTo("Üye 2");
        assertThat(updated.updatedAt()).isEqualTo(NOW);
        assertThat(updated.createdByName()).isEqualTo("Üye 1");
    }

    @Test
    void rejectsSaveWhenSomeoneElseChangedTheRecordMeanwhile() {
        // CC-01: iki kişi aynı kaydı sürüm 3'teyken açtı; biri kaydetti (sürüm 4 oldu). Diğeri sürüm 3 ile kaydedince
        // reddedilir, birincinin değişikliği kalır.
        IntibakRecord record = existing();
        ReflectionTestUtils.setField(record, "version", 4L);
        record.update(RecordService.validate(input(VALID_TC, "Ayşe Yılmaz Kaya"), YATAY), "Üye 1", NOW);

        assertThatThrownBy(() -> service.update(1L, withVersion(input(VALID_TC, "Ayşe Kaya"), 3L), "Üye 2"))
                .isInstanceOf(tr.edu.yalova.intibak.common.ConflictException.class)
                .hasMessageContaining("siz açtıktan sonra Üye 1 tarafından değiştirildi")
                .hasMessageContaining("kaydedilmedi");
        assertThat(record.getFullName()).isEqualTo("Ayşe Yılmaz Kaya");

        // Son sürümle kaydeden kaydedebilir; ekrana dönen sürüm kaydın sürümüdür.
        RecordService.Detail saved = service.update(1L, withVersion(input(VALID_TC, "Ayşe Kaya"), 4L), "Üye 2");
        assertThat(saved.fullName()).isEqualTo("Ayşe Kaya");
        assertThat(saved.version()).isEqualTo(4L);
        verify(repository, atLeastOnce()).flush();
    }

    private static RecordService.Input withVersion(RecordService.Input in, long version) {
        return new RecordService.Input(in.tcNo(), in.fullName(), in.transferTypeId(), in.university(),
                in.facultyDepartment(), in.registrationDate(), in.prepStatus(), in.departmentLanguage(),
                in.gradeTableId(), in.planId(), in.matches(), in.placementClassLevel(), in.placementSemester(),
                in.confirmed(), in.sourceCourses(), in.academicStartYear(), in.gradeScale(), in.recalculate(), version);
    }

    @Test
    void cancelAndRestoreReturnToPreviousStatus() {
        existing();
        service.update(1L, input(VALID_TC, "Ayşe"), "Üye 2");

        assertThat(service.cancel(1L, "Sekreter").status()).isEqualTo(RecordStatus.IPTAL);
        assertThatThrownBy(() -> service.update(1L, input(VALID_TC, "Ayşe"), "x"))
                .hasMessageContaining("İptal edilmiş kayıt değiştirilemez");
        assertThatThrownBy(() -> service.cancel(1L, "x")).hasMessageContaining("zaten iptal");

        RecordService.Detail restored = service.restore(1L, "Sekreter");
        assertThat(restored.status()).isEqualTo(RecordStatus.DEGISTIRILIYOR);
        assertThat(restored.updatedByName()).isEqualTo("Sekreter");
        assertThatThrownBy(() -> service.restore(1L, "x")).hasMessageContaining("iptal edilmemiş");
    }

    @Test
    void listSearchesNameAndTcAndMasksTc() {
        IntibakRecord ayse = new IntibakRecord(RecordService.validate(input(VALID_TC, "Ayşe Yılmaz"), YATAY), "x", NOW);
        when(repository.findByStatusNotOrderByCreatedAtDesc(RecordStatus.IPTAL)).thenReturn(List.of(ayse));

        assertThat(service.list("AYŞE", false)).hasSize(1);
        assertThat(service.list("1000000", false)).hasSize(1);
        assertThat(service.list("mehmet", false)).isEmpty();
        assertThat(service.list(null, false).get(0).tcMasked()).isEqualTo("100•••••146");
    }

    @Test
    void savesMatchesAndComputesPlacement() {
        GradeTable pt = new GradeTable("PT1", "100'lük", GradeSystem.SCORE, "x", NOW);
        pt.replace("100'lük", List.of(new GradeTableRow(0, null, new BigDecimal("90"), new BigDecimal("100"),
                YalovaGrade.AA)), "x", NOW);
        when(gradeTables.existsById(1L)).thenReturn(true);
        when(gradeTables.findById(1L)).thenReturn(Optional.of(pt));
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        RecordService.MatchInput match = new RecordService.MatchInput(true,
                List.of(new RecordService.CourseInput(null, "Programlama", new BigDecimal("4"), null,
                        CourseLanguage.EN, "95", null)),
                List.of(new RecordService.CourseInput("BSM151", "Algorithms and Programming 1",
                        new BigDecimal("31"), new BigDecimal("7"), CourseLanguage.EN, null, null)));

        RecordService.Detail saved = service.create(new RecordService.Input(VALID_TC, "Ayşe", YATAY_ID,
                "Ankara Üniversitesi", "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15), PrepStatus.PASSED, DepartmentLanguage.TR, 1L, null,
                List.of(match), null, null, true), "Üye 1");

        RecordService.MatchView view = saved.evaluation().matches().get(0);
        assertThat(view.incoming().get(0).convertedGrade()).isEqualTo(YalovaGrade.AA);
        assertThat(view.problems()).isEmpty();
        assertThat(saved.evaluation().placement().classLevel()).isEqualTo(2);

        // Dil farkı (Türkçe ders -> İngilizce Yalova dersi) sadece öneridir: komisyon sayarsa kayıt yapılır, uyarı durur.
        RecordService.MatchInput turkish = new RecordService.MatchInput(true,
                List.of(new RecordService.CourseInput(null, "Programlama", null, null, CourseLanguage.TR, "95", null)),
                match.yalova());
        RecordService.MatchView warned = service.create(new RecordService.Input(VALID_TC, "Ayşe", YATAY_ID,
                "Ankara Üniversitesi", "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15), PrepStatus.PASSED, DepartmentLanguage.TR, 1L, null,
                List.of(turkish), null, null, true), "x").evaluation().matches().get(0);
        assertThat(warned.counted()).isTrue();
        assertThat(warned.suggestCounted()).isFalse();
        assertThat(warned.warnings()).anyMatch(w -> w.contains("Eğitim dili farklı"));

        // Eksik bilgi (not yok) ise "sayıldı" işaretli satır kaydedilemez.
        RecordService.MatchInput noGrade = new RecordService.MatchInput(true,
                List.of(new RecordService.CourseInput(null, "Programlama", null, null, CourseLanguage.EN, "", null)),
                match.yalova());
        assertThatThrownBy(() -> service.create(new RecordService.Input(VALID_TC, "Ayşe", YATAY_ID,
                "Ankara Üniversitesi", "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15), PrepStatus.PASSED, DepartmentLanguage.TR, 1L, null,
                List.of(noGrade), null, null, true), "x"))
                .hasMessageContaining("1. satır sayılamaz");
    }

    /**
     * V17: kaydedilen sonuç sonradan değişmez. Not tablosu Ayarlar'da düzeltilse bile kayıt açılınca kaydetme
     * anındaki Yalova notu, kredi ve yerleşim görünür; ekran "şu anki hesap farklı" uyarısını alır.
     */
    @Test
    void storedResultStaysWhenGradeTableChangesLater() {
        GradeTable pt = new GradeTable("PT1", "100'lük", GradeSystem.SCORE, "x", NOW);
        pt.replace("100'lük", List.of(new GradeTableRow(0, null, new BigDecimal("90"), new BigDecimal("100"),
                YalovaGrade.AA)), "x", NOW);
        when(gradeTables.existsById(1L)).thenReturn(true);
        when(gradeTables.findById(1L)).thenReturn(Optional.of(pt));
        // Kaydedilen kayıt sonra get(1) ile aynı nesne olarak okunur (veritabanı yerine).
        IntibakRecord[] saved = new IntibakRecord[1];
        when(repository.save(any())).thenAnswer(inv -> saved[0] = inv.getArgument(0));
        when(repository.findById(1L)).thenAnswer(inv -> Optional.of(saved[0]));
        RecordService.MatchInput match = new RecordService.MatchInput(true,
                List.of(new RecordService.CourseInput(null, "Fizik", new BigDecimal("4"), null, CourseLanguage.TR,
                        "95", null)),
                List.of(new RecordService.CourseInput("BSM103", "Fizik", new BigDecimal("4"), null, CourseLanguage.TR,
                        null, null)));
        RecordService.Detail created = service.create(new RecordService.Input(VALID_TC, "Ayşe", YATAY_ID,
                "Ankara Üniversitesi", "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15), null, null, 1L, null, List.of(match), null, null, true), "Üye 1");
        assertThat(created.resultOutdated()).isFalse();
        assertThat(saved[0].getMatches().get(0).getYalovaGrade()).isEqualTo(YalovaGrade.AA);

        // Tablo sonradan değişti: 90-100 artık BA.
        pt.replace("100'lük", List.of(new GradeTableRow(0, null, new BigDecimal("90"), new BigDecimal("100"),
                YalovaGrade.BA)), "x", NOW);
        RecordService.Detail reopened = service.get(1L);

        RecordService.MatchView view = reopened.evaluation().matches().get(0);
        assertThat(view.grade()).isEqualTo(YalovaGrade.AA);
        assertThat(view.incoming().get(0).convertedGrade()).isEqualTo(YalovaGrade.AA);
        assertThat(view.yalovaCredit()).isEqualByComparingTo("4");
        assertThat(reopened.evaluation().placement().countedCredit()).isEqualByComparingTo("4");
        assertThat(reopened.evaluation().placement().classLevel()).isEqualTo(1);
        assertThat(reopened.resultOutdated()).isTrue();

        // Sadece ad düzeltilip kaydedilince (S13) not, kredi ve sınıf saklandığı gibi kalır; uyarı da kalır.
        RecordService.Detail renamed = service.update(1L, resave("Ayşe Yılmaz", match, null), "Üye 2");
        assertThat(renamed.fullName()).isEqualTo("Ayşe Yılmaz");
        assertThat(renamed.evaluation().matches().get(0).grade()).isEqualTo(YalovaGrade.AA);
        assertThat(renamed.evaluation().matches().get(0).incoming().get(0).convertedGrade()).isEqualTo(YalovaGrade.AA);
        assertThat(saved[0].getMatches().get(0).getYalovaGrade()).isEqualTo(YalovaGrade.AA);
        assertThat(renamed.resultOutdated()).isTrue();

        // "Yeniden hesapla" ile şu anki tabloyla hesaplanıp saklanır, uyarı kalkar.
        RecordService.Detail recalculated = service.update(1L, resave("Ayşe Yılmaz", match, true), "Üye 2");
        assertThat(recalculated.evaluation().matches().get(0).grade()).isEqualTo(YalovaGrade.BA);
        assertThat(recalculated.resultOutdated()).isFalse();
    }

    @Test
    void changingAGradeRecalculatesWithTheCurrentTable() {
        GradeTable pt = new GradeTable("PT1", "100'lük", GradeSystem.SCORE, "x", NOW);
        pt.replace("100'lük", List.of(new GradeTableRow(0, null, new BigDecimal("90"), new BigDecimal("100"),
                YalovaGrade.AA)), "x", NOW);
        when(gradeTables.existsById(1L)).thenReturn(true);
        when(gradeTables.findById(1L)).thenReturn(Optional.of(pt));
        IntibakRecord[] saved = new IntibakRecord[1];
        when(repository.save(any())).thenAnswer(inv -> saved[0] = inv.getArgument(0));
        when(repository.findById(1L)).thenAnswer(inv -> Optional.of(saved[0]));
        service.create(resave("Ayşe", fizik("95"), null), "Üye 1");

        pt.replace("100'lük", List.of(new GradeTableRow(0, null, new BigDecimal("90"), new BigDecimal("100"),
                YalovaGrade.BA)), "x", NOW);
        // Not 95 → 92 düzeltildi: hesaba giren bilgi değişti, şu anki tabloyla hesaplanır.
        RecordService.Detail changed = service.update(1L, resave("Ayşe", fizik("92"), null), "Üye 2");
        assertThat(changed.evaluation().matches().get(0).grade()).isEqualTo(YalovaGrade.BA);
        assertThat(changed.resultOutdated()).isFalse();
    }

    @Test
    void onlyGradeCreditTableAndCountedChangeTheResultInputs() {
        MatchCalculator.MatchIn a = new MatchCalculator.MatchIn(true,
                List.of(new MatchCalculator.CourseIn("FIZ101", "Fizik", new BigDecimal("4"), null, CourseLanguage.TR, "95")),
                List.of(new MatchCalculator.CourseIn("BSM103", "Fizik", new BigDecimal("4"), null, CourseLanguage.TR, null)));
        // Ad, kod, dil farkı ve "4" ile "4.0", "ba" ile "BA" aynı sayılır.
        MatchCalculator.MatchIn renamed = new MatchCalculator.MatchIn(true,
                List.of(new MatchCalculator.CourseIn("PHY", "Physics", new BigDecimal("4.0"), null, CourseLanguage.EN, " 95 ")),
                List.of(new MatchCalculator.CourseIn("BSM104", "Fizik I", new BigDecimal("4"), null, CourseLanguage.TR, null)));
        MatchCalculator.MatchIn otherCredit = new MatchCalculator.MatchIn(true,
                List.of(new MatchCalculator.CourseIn("FIZ101", "Fizik", new BigDecimal("3"), null, CourseLanguage.TR, "95")),
                a.yalova());
        MatchCalculator.MatchIn notCounted = new MatchCalculator.MatchIn(false, a.incoming(), a.yalova());
        List<MatchCalculator.ScaleRow> scale = List.of(new MatchCalculator.ScaleRow("ba", null, new BigDecimal("85")));

        List<String> base = RecordService.resultInputs(1L, scale, YATAY_ID, List.of(a));
        assertThat(RecordService.resultInputs(1L,
                List.of(new MatchCalculator.ScaleRow("BA", null, new BigDecimal("85.0"))), YATAY_ID,
                List.of(renamed))).isEqualTo(base);
        assertThat(RecordService.resultInputs(1L, scale, YATAY_ID, List.of(otherCredit))).isNotEqualTo(base);
        assertThat(RecordService.resultInputs(1L, scale, YATAY_ID, List.of(notCounted))).isNotEqualTo(base);
        assertThat(RecordService.resultInputs(2L, scale, YATAY_ID, List.of(a))).isNotEqualTo(base);
        assertThat(RecordService.resultInputs(1L, scale, DGS_ID, List.of(a))).isNotEqualTo(base);
        assertThat(RecordService.resultInputs(1L, List.of(), YATAY_ID, List.of(a))).isNotEqualTo(base);
    }

    private static RecordService.MatchInput fizik(String grade) {
        return new RecordService.MatchInput(true,
                List.of(new RecordService.CourseInput(null, "Fizik", new BigDecimal("4"), null, CourseLanguage.TR,
                        grade, null)),
                List.of(new RecordService.CourseInput("BSM103", "Fizik", new BigDecimal("4"), null, CourseLanguage.TR,
                        null, null)));
    }

    private static RecordService.Input resave(String name, RecordService.MatchInput match, Boolean recalculate) {
        return new RecordService.Input(VALID_TC, name, YATAY_ID, "Ankara Üniversitesi",
                "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15), null, null, 1L, null, List.of(match), null, null,
                true, null, null, null, recalculate);
    }

    /** S14: Word çıktısı alınmış kayıt kilitli; "Düzenlemeyi Aç" ile açılır, açan ve zaman kaydedilir. */
    @Test
    void exportedRecordIsLockedUntilUnlocked() {
        IntibakRecord record = existing();
        record.markExported("Üye 1", NOW);

        RecordService.Detail locked = service.get(1L);
        assertThat(locked.locked()).isTrue();
        assertThat(locked.unlocks()).isEmpty();
        assertThatThrownBy(() -> service.update(1L, input(VALID_TC, "Ayşe Yılmaz"), "Üye 2"))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("Düzenlemeyi Aç");

        RecordService.Detail unlocked = service.unlock(1L, "Üye 2");
        assertThat(unlocked.locked()).isFalse();
        assertThat(unlocked.status()).isEqualTo(RecordStatus.DEGISTIRILIYOR);
        assertThat(unlocked.unlocks()).extracting(RecordService.UnlockView::unlockedByName).containsExactly("Üye 2");
        assertThat(unlocked.unlocks().get(0).unlockedAt()).isEqualTo(NOW);
        // Açmak kaydın içeriğini değiştirmez: "son değiştiren" Word'ü alan kişi olarak kalır.
        assertThat(unlocked.updatedByName()).isEqualTo("Üye 1");
        assertThatThrownBy(() -> service.unlock(1L, "Üye 2"))
                .isInstanceOf(BadRequestException.class).hasMessage("Kayıt kilitli değil.");

        // Açıldıktan sonra değiştirilebilir; yeni Word alınınca tekrar kilitlenir ve eski açma kaydı durur.
        assertThat(service.update(1L, input(VALID_TC, "Ayşe Yılmaz"), "Üye 2").locked()).isFalse();
        record.markExported("Üye 2", NOW);
        assertThat(service.get(1L).locked()).isTrue();
        assertThat(service.get(1L).unlocks()).hasSize(1);
    }

    @Test
    void recordSavedBeforeV17ShowsLiveResult() {
        // Sonuç saklanmamış eski kayıt (V17'den önce): o anki kurallarla hesaplanan gösterilir, uyarı yok.
        existing();
        RecordService.Detail detail = service.get(1L);
        assertThat(detail.evaluation().placement().countedCredit()).isEqualByComparingTo("0");
        assertThat(detail.resultOutdated()).isFalse();
    }

    @Test
    void savesTopicsAndComputesContentPercent() {
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        // Karşı dersin konusundaki "karşılanıyor" işareti anlamsızdır, kaydedilmez; boş satırlar atlanır.
        RecordService.MatchInput match = new RecordService.MatchInput(false,
                List.of(new RecordService.CourseInput(null, "Data Structures", null, null, CourseLanguage.EN, "AA",
                        List.of(new RecordService.TopicInput(" Arrays ", true), new RecordService.TopicInput(" ", null)))),
                List.of(new RecordService.CourseInput("BSM201", "Veri Yapıları", null, null, CourseLanguage.TR, null,
                        List.of(new RecordService.TopicInput("Diziler", true),
                                new RecordService.TopicInput("Ağaçlar", false)))));

        RecordService.MatchView view = service.create(new RecordService.Input(VALID_TC, "Ayşe", YATAY_ID,
                "Ankara Üniversitesi", "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15), null, null, null, null, List.of(match), null, null, true), "x")
                .evaluation().matches().get(0);

        assertThat(view.incoming().get(0).topics()).containsExactly(new RecordService.TopicView("Arrays", false));
        assertThat(view.yalova().get(0).topics()).hasSize(2);
        assertThat(view.contentPercent()).isEqualTo(50);
        assertThat(view.basis()).isEqualTo(MatchBasis.CONTENT);
    }

    @Test
    void incomingCourseIsTakenFromTheStudentsCourseList() {
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        // Öğrencinin listesi: 2 ders, ikincisi eşleşmiyor ama listede kalıyor.
        List<RecordService.SourceCourseInput> sources = List.of(
                new RecordService.SourceCourseInput(" FIZ101 ", "Fizik I", "1", new BigDecimal("4"), new BigDecimal("6"),
                        CourseLanguage.TR, "BB"),
                new RecordService.SourceCourseInput(null, "Seramik Sanatı", "2", null, null, null, "AA"));
        // Eşleştirmedeki karşı dersin kendi alanları boş/yanlış olsa da listedeki 0. dersten alınır; içerik satırdan.
        // (PT seçilmediği için satır "sayılmadı" işaretli; yoksa eksik bilgi yüzünden kaydedilmez.)
        RecordService.MatchInput match = new RecordService.MatchInput(false,
                List.of(new RecordService.CourseInput(null, "yanlış ad", null, null, null, "FF",
                        List.of(new RecordService.TopicInput("Kinematik", null)), null, 0)),
                List.of(new RecordService.CourseInput("BSM103", "Fizik I", new BigDecimal("4"), null, CourseLanguage.TR,
                        null, null)));
        RecordService.Input input = new RecordService.Input(VALID_TC, "Ayşe", YATAY_ID, "Ankara Üniversitesi", "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15),
                null, null, null, null, List.of(match), null, null, true, sources);

        RecordService.Detail saved = service.create(input, "x");

        assertThat(saved.sourceCourses()).hasSize(2);
        assertThat(saved.sourceCourses().get(0).code()).isEqualTo("FIZ101");
        assertThat(saved.sourceCourses().get(1).language()).isEqualTo(CourseLanguage.TR);
        RecordService.CourseView incoming = saved.evaluation().matches().get(0).incoming().get(0);
        assertThat(incoming.name()).isEqualTo("Fizik I");
        assertThat(incoming.grade()).isEqualTo("BB");
        assertThat(incoming.semester()).isEqualTo("1");
        assertThat(incoming.source()).isEqualTo(0);
        assertThat(incoming.topics()).extracting(RecordService.TopicView::text).containsExactly("Kinematik");
        // Ad aynı (kural 4) ve listedeki not BB: satır sorunsuz.
        assertThat(saved.evaluation().matches().get(0).basis()).isEqualTo(MatchBasis.SAME_NAME);

        // Önizleme de listeden okur; listede olmayan sıra numarası önizlemede atlanır, kaydetmede hata verir.
        RecordService.MatchInput broken = new RecordService.MatchInput(true,
                List.of(new RecordService.CourseInput(null, null, null, null, null, null, null, null, 5)),
                match.yalova());
        RecordService.Input brokenInput = new RecordService.Input(VALID_TC, "Ayşe", YATAY_ID, "Ankara Üniversitesi", "Mühendislik Fakültesi",
                LocalDate.of(2026, 9, 15), null, null, null, null, List.of(broken), null, null, true, sources);
        assertThat(service.evaluate(brokenInput).matches().get(0).incoming()).isEmpty();
        assertThatThrownBy(() -> service.create(brokenInput, "x")).hasMessageContaining("ders listesinde bulunamadı");

        // Listede adı boş ders kaydedilmez.
        RecordService.Input noName = new RecordService.Input(VALID_TC, "Ayşe", YATAY_ID, "Ankara Üniversitesi", "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15),
                null, null, null, null, List.of(), null, null, true,
                List.of(new RecordService.SourceCourseInput(null, " ", null, null, null, null, null)));
        assertThatThrownBy(() -> service.create(noName, "x")).hasMessageContaining("1. satır: ders adı girilmeli");
    }

    /**
     * V19: kayıt değiştirilince öğrencinin listesindeki dersler silinip yeniden yazılmaz; kimliğiyle gelen ders aynı
     * nesne (aynı veritabanı satırı) olarak güncellenir. Eşleştirmedeki karşı ders sıra numarasına değil dersin
     * kendisine bağlanır: liste sırası değişse de doğru derse bağlı kalır.
     */
    @Test
    void sourceCoursesKeepTheirIdentityAndMatchesLinkToThem() {
        IntibakRecord record = existing();
        IntibakSourceCourse physics = new IntibakSourceCourse(0, null, "Fizik I", "1", null, null, CourseLanguage.TR,
                "BB", false);
        IntibakSourceCourse chemistry = new IntibakSourceCourse(1, null, "Kimya", "1", null, null, CourseLanguage.TR,
                "CC", false);
        // Veritabanının verdiği kimlikler (testte elle).
        ReflectionTestUtils.setField(physics, "id", 10L);
        ReflectionTestUtils.setField(chemistry, "id", 11L);
        record.replaceSourceCourses(List.of(physics, chemistry));

        // Fizik listeden çıkarıldı, Kimya başa geçti (kimliğiyle), yeni Biyoloji eklendi; satır Kimya'ya bağlı.
        List<RecordService.SourceCourseInput> sources = List.of(
                new RecordService.SourceCourseInput(null, "Kimya", "2", null, null, null, "CB", 11L, true),
                new RecordService.SourceCourseInput(null, "Biyoloji", "1", null, null, null, "AA"));
        RecordService.MatchInput match = new RecordService.MatchInput(false,
                List.of(new RecordService.CourseInput(null, null, null, null, null, null, null, null, 0)),
                List.of(new RecordService.CourseInput("BSM105", "Kimya", new BigDecimal("3"), null, CourseLanguage.TR,
                        null, null)));
        RecordService.Detail updated = service.update(1L, new RecordService.Input(VALID_TC, "Ayşe", YATAY_ID,
                "Ankara Üniversitesi", "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15), null, null, null, null, List.of(match), null, null, true, sources), "Üye 2");

        assertThat(record.getSourceCourses()).hasSize(2);
        assertThat(record.getSourceCourses().get(0)).isSameAs(chemistry);
        assertThat(chemistry.getPosition()).isZero();
        assertThat(chemistry.getGrade()).isEqualTo("CB");
        // S21: "elle seçildi/boşaltıldı" işareti yerinde güncellenir; işaretsiz gelen yeni ders false olur.
        assertThat(chemistry.isMatchDismissed()).isTrue();
        assertThat(record.getSourceCourses().get(1).isMatchDismissed()).isFalse();
        assertThat(record.getSourceCourses().get(1).getName()).isEqualTo("Biyoloji");
        assertThat(record.getMatches().get(0).coursesOn(MatchSide.INCOMING).get(0).getSourceCourse())
                .isSameAs(chemistry);
        // Ekrana kimlik ve listedeki sıra gider.
        assertThat(updated.sourceCourses().get(0).id()).isEqualTo(11L);
        assertThat(updated.sourceCourses().get(0).matchDismissed()).isTrue();
        assertThat(updated.evaluation().matches().get(0).incoming().get(0).source()).isEqualTo(0);
        assertThat(updated.evaluation().matches().get(0).incoming().get(0).grade()).isEqualTo("CB");
        // Yeni dersler kimlik alsın diye satırlar eklenmeden önce liste veritabanına yazılır; sonda bir kez daha
        // yazılır (ekrana dönen sürüm numarası son hali olsun).
        verify(repository, times(2)).flush();
    }

    @Test
    void commissionCanOverrideSuggestedPlacement() {
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        RecordService.Input decided = new RecordService.Input(VALID_TC, "Ayşe", YATAY_ID, "Ankara Üniversitesi", "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15),
                null, null, null, null, List.of(), 2, 3, true);

        // Sistem 0 krediyle 1. sınıf önerir; komisyonun 2. sınıf 3. dönem kararı ayrıca saklanır.
        RecordService.Detail saved = service.create(decided, "Üye 1");
        assertThat(saved.evaluation().placement().classLevel()).isEqualTo(1);
        assertThat(saved.placementClassLevel()).isEqualTo(2);
        assertThat(saved.placementSemester()).isEqualTo(3);

        // Boş bırakmak = öneriyi kullan. Formdaki üç seçenek (1/1, 2/3, 3/5) kabul; 4. sınıf, çift dönem, tek başına
        // sınıf ya da dönem reddedilir (test planı PL-12…16).
        RecordService.checkPlacement(null, null);
        for (int level = 1; level <= 3; level++) {
            RecordService.checkPlacement(level, level * 2 - 1);
        }
        for (Integer[] wrong : new Integer[][] { { 4, 7 }, { 4, 8 }, { 1, 2 }, { 2, 4 }, { 3, 6 }, { 0, 1 }, { 5, 9 },
                { 2, 5 }, { 2, null }, { null, 3 } }) {
            assertThatThrownBy(() -> RecordService.checkPlacement(wrong[0], wrong[1]))
                    .isInstanceOf(BadRequestException.class).hasMessage(RecordService.PLACEMENT_MESSAGE);
        }
    }

    // ---- Sınır değerler (test planı LEN, SC): sınırın kendisi kabul, bir fazlası Türkçe mesajla reddedilir ----

    private static RecordService.Input studentInput(String field, String value) {
        return new RecordService.Input(VALID_TC, field.equals("Ad-soyad") ? value : "Ayşe", YATAY_ID,
                field.equals("Geldiği üniversite") ? value : "Ankara Üniversitesi",
                field.equals("Fakülte / bölüm") ? value : "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15), null,
                null, null, null, List.of(), null, null, true);
    }

    private RecordService.Detail createWith(List<RecordService.SourceCourseInput> sources,
            List<RecordService.MatchInput> matches, List<RecordService.ScaleInput> scale, Long gradeTableId) {
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        return service.create(new RecordService.Input(VALID_TC, "Ayşe", YATAY_ID, "Ankara Üniversitesi",
                "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15), null, null, gradeTableId, null, matches, null, null,
                true, sources, null, scale, null), "Üye 1");
    }

    private RecordService.Detail createWithSources(List<RecordService.SourceCourseInput> sources) {
        return createWith(sources, List.of(), List.of(), null);
    }

    private RecordService.Detail createWithScale(List<RecordService.ScaleInput> scale) {
        return createWith(List.of(), List.of(), scale, null);
    }

    /** Sayılmayan bir satır; Yalova dersinin konuları verilen liste. */
    private RecordService.Detail createWithTopics(List<RecordService.TopicInput> topics) {
        RecordService.MatchInput match = new RecordService.MatchInput(false,
                List.of(new RecordService.CourseInput(null, "Fizik", null, null, CourseLanguage.TR, "AA", null)),
                List.of(new RecordService.CourseInput("BSM103", "Fizik", null, null, CourseLanguage.TR, null, topics)));
        return createWith(List.of(), List.of(match), List.of(), null);
    }

    private static RecordService.SourceCourseInput sourceCourse(String code, String name, String grade) {
        return new RecordService.SourceCourseInput(code, name, "1", null, null, CourseLanguage.TR, grade);
    }

    private static List<RecordService.TopicInput> topics(int count) {
        return java.util.stream.IntStream.rangeClosed(1, count)
                .mapToObj(i -> new RecordService.TopicInput("Konu " + i, false)).toList();
    }

    /** LEN-01, LEN-02, LEN-03: öğrenci bilgilerinin uzunluk sınırı. */
    @ParameterizedTest(name = "{0}: {1} karakter kabul, {1}+1 reddedilir")
    @CsvSource({"Ad-soyad, 200", "Geldiği üniversite, 200", "Fakülte / bölüm, 300"})
    void studentTextLengthLimits(String field, int max) {
        assertThatCode(() -> RecordService.validate(studentInput(field, "a".repeat(max)), YATAY))
                .doesNotThrowAnyException();
        assertThatThrownBy(() -> RecordService.validate(studentInput(field, "a".repeat(max + 1)), YATAY))
                .isInstanceOf(BadRequestException.class)
                .hasMessage(field + " en fazla " + max + " karakter olabilir.");
    }

    /** LEN-18: baştaki ve sondaki boşluk kırpılır, sınır kırpılmış hale bakar; içteki boşluk kalır. */
    @Test
    void studentTextIsTrimmedBeforeTheLengthCheck() {
        assertThat(RecordService.validate(input(VALID_TC, "  Ayşe  Yılmaz "), YATAY).fullName())
                .isEqualTo("Ayşe  Yılmaz");
        assertThat(RecordService.validate(input(VALID_TC, "  " + "a".repeat(200) + " "), YATAY).fullName())
                .hasSize(200);
    }

    /** LEN-04, LEN-05, LEN-06: öğrencinin ders listesinde ders adı 200, kod 20, not 10 karakter. */
    @Test
    void sourceCourseTextLengthLimits() {
        assertThatCode(() -> createWithSources(List.of(sourceCourse("K".repeat(20), "a".repeat(200), "A".repeat(10)))))
                .doesNotThrowAnyException();
        assertThatThrownBy(() -> createWithSources(List.of(sourceCourse(null, "a".repeat(201), "AA"))))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Öğrencinin ders listesi 1. satır: ders adı en fazla 200 karakter olabilir.");
        assertThatThrownBy(() -> createWithSources(List.of(sourceCourse("K".repeat(21), "Fizik", "AA"))))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("ders kodu en fazla 20 karakter");
        assertThatThrownBy(() -> createWithSources(List.of(sourceCourse(null, "Fizik", "A".repeat(11)))))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("Fizik notu en fazla 10 karakter");
    }

    /** LEN-04: eşleştirme satırındaki ders adı da 200 karakter. */
    @Test
    void matchCourseNameLengthLimit() {
        RecordService.MatchInput tooLong = new RecordService.MatchInput(false,
                List.of(new RecordService.CourseInput(null, "a".repeat(201), null, null, CourseLanguage.TR, "AA", null)),
                List.of(new RecordService.CourseInput("BSM103", "Fizik", null, null, CourseLanguage.TR, null, null)));
        assertThatThrownBy(() -> createWith(List.of(), List.of(tooLong), List.of(), null))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("ders adı en fazla 200 karakter");
    }

    /** LEN-07, LEN-08: bir derste en fazla 100 konu, bir konu en fazla 500 karakter. */
    @Test
    void topicCountAndLengthLimits() {
        assertThat(createWithTopics(topics(100)).evaluation().matches().get(0).yalova().get(0).topics()).hasSize(100);
        assertThatThrownBy(() -> createWithTopics(topics(101)))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("Fizik: en fazla 100 konu girilebilir.");

        assertThatCode(() -> createWithTopics(List.of(new RecordService.TopicInput("a".repeat(500), true))))
                .doesNotThrowAnyException();
        assertThatThrownBy(() -> createWithTopics(List.of(new RecordService.TopicInput("a".repeat(501), true))))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("bir konu en fazla 500");
    }

    /** LEN-09: öğrencinin ders listesinde en fazla 200 ders. */
    @Test
    void sourceCourseCountLimit() {
        List<RecordService.SourceCourseInput> courses = java.util.stream.IntStream.rangeClosed(1, 201)
                .mapToObj(i -> sourceCourse(null, "Ders " + i, "AA")).toList();
        assertThat(createWithSources(courses.subList(0, 200)).sourceCourses()).hasSize(200);
        assertThatThrownBy(() -> createWithSources(courses))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("en fazla 200");
    }

    /** SC-07, SC-08: öğrencinin not tablosunda en fazla 40 satır. */
    @Test
    void gradeScaleRowCountLimit() {
        List<RecordService.ScaleInput> rows = java.util.stream.IntStream.rangeClosed(1, 41)
                .mapToObj(i -> new RecordService.ScaleInput("H" + i, null, new BigDecimal(i))).toList();
        assertThat(createWithScale(rows.subList(0, 40)).gradeScale()).hasSize(40);
        assertThatThrownBy(() -> createWithScale(rows))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Öğrencinin not tablosuna en fazla 40 satır girilebilir.");
    }

    /** SC-09…11, SC-13, SC-14: not tablosu satırının alanları ve sınırları. */
    @Test
    void gradeScaleRowBoundaries() {
        // SC-11: alt puan = üst puan kabul; SC-10: alt bir fazlası reddedilir.
        assertThatCode(() -> createWithScale(List.of(scale("BB", "80", "80")))).doesNotThrowAnyException();
        assertThatThrownBy(() -> createWithScale(List.of(scale("BB", "81", "80"))))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("alt puanı üst puandan büyük");
        // SC-13: puan 0–100, virgülden sonra en fazla 2 hane (V16 NUMERIC(5,2) ve FE ile uyumlu).
        assertThatCode(() -> createWithScale(List.of(scale("BB", "0", "100")))).doesNotThrowAnyException();
        assertThatCode(() -> createWithScale(List.of(scale("BA", "3.75", "89.95")))).doesNotThrowAnyException();
        assertThatThrownBy(() -> createWithScale(List.of(scale("BB", "-0.01", "80"))))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("BB alt puanı 0 ile 100 arasında, virgülden sonra en fazla 2 haneli olmalı");
        assertThatThrownBy(() -> createWithScale(List.of(scale("BB", null, "100.01"))))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("BB üst puanı 0 ile 100 arasında, virgülden sonra en fazla 2 haneli olmalı");
        assertThatThrownBy(() -> createWithScale(List.of(scale("BB", "70", "89.995"))))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("BB üst puanı 0 ile 100 arasında, virgülden sonra en fazla 2 haneli olmalı");
        // SC-14: harf 10 karakter kabul, 11 reddedilir.
        assertThatCode(() -> createWithScale(List.of(scale("A".repeat(10), null, "80")))).doesNotThrowAnyException();
        assertThatThrownBy(() -> createWithScale(List.of(scale("A".repeat(11), null, "80"))))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("harf en fazla 10 karakter");
        // SC-09: harf ya da üst puan boş.
        assertThatThrownBy(() -> createWithScale(List.of(scale(" ", null, "80"))))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("harf ve üst puan girilmeli");
        assertThatThrownBy(() -> createWithScale(List.of(scale("BB", "70", null))))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("harf ve üst puan girilmeli");
    }

    private static RecordService.ScaleInput scale(String letter, String min, String max) {
        return new RecordService.ScaleInput(letter, min == null ? null : new BigDecimal(min),
                max == null ? null : new BigDecimal(max));
    }

    /** Veritabanında olmayan bir not tablosu numarası gönderilirse kayıt yapılmaz. */
    @Test
    void unknownGradeTableIsRejected() {
        assertThatThrownBy(() -> createWith(List.of(), List.of(), List.of(), 99L))
                .isInstanceOf(BadRequestException.class).hasMessage("Seçilen not dönüşüm tablosu bulunamadı.");
        verify(repository, org.mockito.Mockito.never()).save(any());
    }

    /** V27: Yalova dersinin yarıyıl ve T/U+L saatleri kaydetme anında plandan kopyalanır, sonradan plan değişse de kalır. */
    @Test
    void createSnapshotsYalovaPlanSemesterAndHoursAndPreservesOnUpdate() {
        CurriculumPlan plan = new CurriculumPlan(2025, "x", NOW);
        plan.replaceCourses(List.of(new PlanCourse(0, 2, null, "BSM102", "Fizik 1", true, CourseLanguage.TR,
                new BigDecimal("3"), new BigDecimal("2"), new BigDecimal("4"), new BigDecimal("5"))), "x", NOW);
        when(plans.findById(7L)).thenReturn(Optional.of(plan));
        List<IntibakRecord> savedHolder = new java.util.ArrayList<>();
        when(repository.save(any())).thenAnswer(inv -> {
            IntibakRecord r = inv.getArgument(0);
            savedHolder.add(r);
            return r;
        });

        RecordService.MatchInput match = new RecordService.MatchInput(false,
                List.of(new RecordService.CourseInput("FIZ101", "Fizik 1", new BigDecimal("4"), null,
                        CourseLanguage.TR, "AA", null)),
                List.of(new RecordService.CourseInput("BSM102", "Fizik 1", new BigDecimal("4"), new BigDecimal("5"),
                        CourseLanguage.TR, null, null)));
        RecordService.Input in = new RecordService.Input(VALID_TC, "Ayşe Yılmaz", YATAY_ID, "Ankara Üniversitesi",
                "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15), null, null, null, 7L, List.of(match),
                null, null, true);

        RecordService.Detail created = service.create(in, "Üye 1");
        RecordService.CourseView yalova = created.evaluation().matches().get(0).yalova().get(0);
        assertThat(yalova.semester()).isEqualTo("2");
        assertThat(yalova.theoryHours()).isEqualByComparingTo("3");
        assertThat(yalova.practiceHours()).isEqualByComparingTo("2");

        // Ders plandan silindikten sonra kayıt tekrar okunduğunda ve ad düzeltilip kaydedildiğinde anlık görüntü korunur.
        plan.replaceCourses(List.of(), "x", NOW);
        when(repository.findById(1L)).thenReturn(Optional.of(savedHolder.get(0)));

        RecordService.CourseView afterPlanDelete = service.get(1L).evaluation().matches().get(0).yalova().get(0);
        assertThat(afterPlanDelete.semester()).isEqualTo("2");
        assertThat(afterPlanDelete.theoryHours()).isEqualByComparingTo("3");
        assertThat(afterPlanDelete.practiceHours()).isEqualByComparingTo("2");

        RecordService.MatchInput updateMatch = new RecordService.MatchInput(false,
                List.of(new RecordService.CourseInput("FIZ101", "Fizik 1", new BigDecimal("4"), null,
                        CourseLanguage.TR, "AA", null)),
                List.of(new RecordService.CourseInput("BSM102", "Fizik 1", new BigDecimal("4"), new BigDecimal("5"),
                        CourseLanguage.TR, null, null, "2", null, new BigDecimal("3"), new BigDecimal("2"))));
        RecordService.Input updateIn = new RecordService.Input(VALID_TC, "Ayşe Demir", YATAY_ID, "Ankara Üniversitesi",
                "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15), null, null, null, 7L, List.of(updateMatch),
                null, null, true);

        RecordService.Detail updated = service.update(1L, updateIn, "Üye 2");
        RecordService.CourseView updatedYalova = updated.evaluation().matches().get(0).yalova().get(0);
        assertThat(updatedYalova.semester()).isEqualTo("2");
        assertThat(updatedYalova.theoryHours()).isEqualByComparingTo("3");
        assertThat(updatedYalova.practiceHours()).isEqualByComparingTo("2");
    }

    /** V27: Yalova dersindeki teorik/uygulama saati ve yarıyıl sınır kontrolleri. */
    @Test
    void yalovaSnapshotFieldsAreValidated() {
        RecordService.MatchInput badTheory = new RecordService.MatchInput(false,
                List.of(new RecordService.CourseInput(null, "Fizik", null, null, CourseLanguage.TR, "AA", null)),
                List.of(new RecordService.CourseInput("BSM102", "Fizik", null, null, CourseLanguage.TR, null, null,
                        "2", null, new BigDecimal("-1"), new BigDecimal("2"))));
        RecordService.Input inBadTheory = new RecordService.Input(VALID_TC, "Ayşe Yılmaz", YATAY_ID,
                "Ankara Üniversitesi", "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15), null, null, null, null,
                List.of(badTheory), null, null, true);
        assertThatThrownBy(() -> service.create(inBadTheory, "Üye 1"))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("teorik saati");

        RecordService.MatchInput badPractice = new RecordService.MatchInput(false,
                List.of(new RecordService.CourseInput(null, "Fizik", null, null, CourseLanguage.TR, "AA", null)),
                List.of(new RecordService.CourseInput("BSM102", "Fizik", null, null, CourseLanguage.TR, null, null,
                        "2", null, new BigDecimal("3"), new BigDecimal("1000"))));
        RecordService.Input inBadPractice = new RecordService.Input(VALID_TC, "Ayşe Yılmaz", YATAY_ID,
                "Ankara Üniversitesi", "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15), null, null, null, null,
                List.of(badPractice), null, null, true);
        assertThatThrownBy(() -> service.create(inBadPractice, "Üye 1"))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("uygulama saati");

        RecordService.MatchInput badSemester = new RecordService.MatchInput(false,
                List.of(new RecordService.CourseInput(null, "Fizik", null, null, CourseLanguage.TR, "AA", null)),
                List.of(new RecordService.CourseInput("BSM102", "Fizik", null, null, CourseLanguage.TR, null, null,
                        "1".repeat(21), null, new BigDecimal("3"), new BigDecimal("2"))));
        RecordService.Input inBadSemester = new RecordService.Input(VALID_TC, "Ayşe Yılmaz", YATAY_ID,
                "Ankara Üniversitesi", "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15), null, null, null, null,
                List.of(badSemester), null, null, true);
        assertThatThrownBy(() -> service.create(inBadSemester, "Üye 1"))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("yarıyılı en fazla 20 karakter");
    }

    /** A-14: Yalova dersi kaydın planında yoksa kaydederken yarıyıl ve saatler diğer plandan alınır. */
    @Test
    void snapshotFallsBackToOtherPlansWhenRecordPlanLacksTheCourse() {
        CurriculumPlan own = new CurriculumPlan(2022, "x", NOW);
        own.replaceCourses(List.of(new PlanCourse(0, 1, null, "FZK151", "Fizik 1", true, CourseLanguage.TR,
                new BigDecimal("3"), new BigDecimal("2"), new BigDecimal("4"), new BigDecimal("5"))), "x", NOW);
        CurriculumPlan other = new CurriculumPlan(2025, "x", NOW);
        other.replaceCourses(List.of(new PlanCourse(0, 3, null, "BSM227", "Diferansiyel Denklemler", true,
                CourseLanguage.TR, new BigDecimal("4"), new BigDecimal("0"), new BigDecimal("4"), new BigDecimal("5"))),
                "x", NOW);
        when(plans.findById(7L)).thenReturn(Optional.of(own));
        when(plans.findAllByOrderByStartYearAsc()).thenReturn(List.of(other));
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        RecordService.MatchInput match = new RecordService.MatchInput(false,
                List.of(new RecordService.CourseInput("MAT201", "Differential Equations", new BigDecimal("4"), null,
                        CourseLanguage.EN, "BA", null)),
                List.of(new RecordService.CourseInput("BSM227", "Diferansiyel Denklemler", new BigDecimal("4"),
                        new BigDecimal("5"), CourseLanguage.TR, null, null)));
        RecordService.Detail created = service.create(new RecordService.Input(VALID_TC, "Ayşe Yılmaz", YATAY_ID,
                "Ankara Üniversitesi", "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15), null, null, null, 7L,
                List.of(match), null, null, true), "Üye 1");

        RecordService.CourseView yalova = created.evaluation().matches().get(0).yalova().get(0);
        assertThat(yalova.semester()).isEqualTo("3");
        assertThat(yalova.theoryHours()).isEqualByComparingTo("4");
        assertThat(yalova.practiceHours()).isEqualByComparingTo("0");
    }

    /** V27: BSM4XX yer tutucu çakışması tam (kod, ad) eşleşmesiyle çözülür; seçmeli havuz dersi canlı planı sızdırmaz. */
    @Test
    void snapshotLookupHandlesBsm4xxPlaceholderCollisionsAndPreservesElectivePool() {
        CurriculumPlan plan = new CurriculumPlan(2025, "x", NOW);
        plan.replaceCourses(List.of(
                new PlanCourse(0, 7, null, "BSM4XX", "Teknik Seçmeli Ders 4", false, CourseLanguage.TR,
                        new BigDecimal("3"), new BigDecimal("0"), new BigDecimal("3"), new BigDecimal("5")),
                new PlanCourse(1, 8, null, "BSM4XX", "Teknik Seçmeli Ders 5", false, CourseLanguage.TR,
                        new BigDecimal("2"), new BigDecimal("1"), new BigDecimal("3"), new BigDecimal("5")),
                new PlanCourse(2, null, "Teknik seçmeli", "BSM329", "Siber Güvenlik", false, CourseLanguage.TR,
                        new BigDecimal("3"), new BigDecimal("0"), new BigDecimal("3"), new BigDecimal("5"))),
                "x", NOW);
        when(plans.findById(7L)).thenReturn(Optional.of(plan));
        List<IntibakRecord> savedHolder = new java.util.ArrayList<>();
        when(repository.save(any())).thenAnswer(inv -> {
            IntibakRecord r = inv.getArgument(0);
            savedHolder.add(r);
            return r;
        });

        RecordService.MatchInput placeholderMatch = new RecordService.MatchInput(false,
                List.of(new RecordService.CourseInput("SEC1", "Seçmeli", new BigDecimal("3"), null, CourseLanguage.TR,
                        "AA", null)),
                List.of(new RecordService.CourseInput("BSM4XX", "Teknik Seçmeli Ders 5", new BigDecimal("3"),
                        new BigDecimal("5"), CourseLanguage.TR, null, null)));
        RecordService.MatchInput unmatchedPlaceholder = new RecordService.MatchInput(false,
                List.of(new RecordService.CourseInput("SEC2", "Diğer", new BigDecimal("3"), null, CourseLanguage.TR,
                        "AA", null)),
                List.of(new RecordService.CourseInput("BSM4XX", "Özel Yapay Zeka", new BigDecimal("3"),
                        new BigDecimal("5"), CourseLanguage.TR, null, null)));
        RecordService.MatchInput electivePoolMatch = new RecordService.MatchInput(false,
                List.of(new RecordService.CourseInput("SEC3", "Güvenlik", new BigDecimal("3"), null, CourseLanguage.TR,
                        "AA", null)),
                List.of(new RecordService.CourseInput("BSM329", "Siber Güvenlik", new BigDecimal("3"),
                        new BigDecimal("5"), CourseLanguage.TR, null, null)));

        RecordService.Detail created = service.create(new RecordService.Input(VALID_TC, "Ayşe Yılmaz", YATAY_ID,
                "Ankara Üniversitesi", "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15), null, null, null, 7L,
                List.of(placeholderMatch, unmatchedPlaceholder, electivePoolMatch), null, null, true), "Üye 1");

        // İkinci BSM4XX yer tutucusu ilkinin (7. yarıyıl, 3+0) değil kendi (8. yarıyıl, 2+1) bilgilerini alır.
        RecordService.CourseView yalovaPlaceholder = created.evaluation().matches().get(0).yalova().get(0);
        assertThat(yalovaPlaceholder.semester()).isEqualTo("8");
        assertThat(yalovaPlaceholder.theoryHours()).isEqualByComparingTo("2");
        assertThat(yalovaPlaceholder.practiceHours()).isEqualByComparingTo("1");

        // Planda adı olmayan BSM4XX dersi ilk BSM4XX yer tutucusuna düşmez.
        RecordService.CourseView yalovaUnmatched = created.evaluation().matches().get(1).yalova().get(0);
        assertThat(yalovaUnmatched.semester()).isNull();
        assertThat(yalovaUnmatched.theoryHours()).isNull();
        assertThat(yalovaUnmatched.practiceHours()).isNull();

        // Seçmeli havuz dersi: yarıyıl null, T=3, U=0 olarak kaydedilir.
        RecordService.CourseView yalovaElective = created.evaluation().matches().get(2).yalova().get(0);
        assertThat(yalovaElective.semester()).isNull();
        assertThat(yalovaElective.theoryHours()).isEqualByComparingTo("3");
        assertThat(yalovaElective.practiceHours()).isEqualByComparingTo("0");

        // Sonradan planda BSM329'a 5. yarıyıl eklense bile kayıt güncellenirken anlık görüntü (semester=null) korunur.
        plan.replaceCourses(List.of(
                new PlanCourse(0, 5, null, "BSM329", "Siber Güvenlik", false, CourseLanguage.TR,
                        new BigDecimal("1"), new BigDecimal("2"), new BigDecimal("3"), new BigDecimal("5"))),
                "x", NOW);
        when(repository.findById(1L)).thenReturn(Optional.of(savedHolder.get(0)));
        RecordService.MatchInput updatedElectiveMatch = new RecordService.MatchInput(false,
                List.of(new RecordService.CourseInput("SEC3", "Güvenlik", new BigDecimal("3"), null, CourseLanguage.TR,
                        "AA", null)),
                List.of(new RecordService.CourseInput("BSM329", "Siber Güvenlik", new BigDecimal("3"),
                        new BigDecimal("5"), CourseLanguage.TR, null, null, null, null,
                        new BigDecimal("3"), new BigDecimal("0"))));
        RecordService.Detail updated = service.update(1L, new RecordService.Input(VALID_TC, "Ayşe Demir", YATAY_ID,
                "Ankara Üniversitesi", "Mühendislik Fakültesi", LocalDate.of(2026, 9, 15), null, null, null, 7L,
                List.of(updatedElectiveMatch), null, null, true), "Üye 2");
        RecordService.CourseView afterUpdate = updated.evaluation().matches().get(0).yalova().get(0);
        assertThat(afterUpdate.semester()).isNull();
        assertThat(afterUpdate.theoryHours()).isEqualByComparingTo("3");
        assertThat(afterUpdate.practiceHours()).isEqualByComparingTo("0");
    }
}
