package tr.edu.yalova.intibak.record;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import tr.edu.yalova.intibak.common.BadRequestException;
import tr.edu.yalova.intibak.curriculum.CurriculumPlanRepository;
import tr.edu.yalova.intibak.grade.GradeTableRepository;
import tr.edu.yalova.intibak.setting.ActiveYearService;
import tr.edu.yalova.intibak.transfer.TransferType;
import tr.edu.yalova.intibak.transfer.TransferTypeFixtures;
import tr.edu.yalova.intibak.transfer.TransferTypeRepository;
import tr.edu.yalova.intibak.user.AppUserRepository;

/**
 * Kayıt durum makinesi geçiş testleri (test planı ST-01..ST-14):
 * OLUSTURULUYOR -> DEGISTIRILIYOR / WORDE_AKTARILDI -> unlock -> DEGISTIRILIYOR,
 * aktif durumlardan IPTAL -> restore ile önceki duruma dönüş ve geçersiz geçişlerin reddi.
 */
class RecordStateMachineTest {

    private static final String VALID_TC = "10000000146";
    private static final TransferType YATAY = TransferTypeFixtures.yatay();
    private static final Long YATAY_ID = TransferTypeFixtures.YATAY_ID;
    private static final byte[] PDF = "%PDF-1.7 test".getBytes(StandardCharsets.US_ASCII);

    private static final Instant T0 = Instant.parse("2026-11-20T09:00:00Z");
    private static final Instant T1 = Instant.parse("2026-11-20T10:00:00Z");
    private static final Instant T2 = Instant.parse("2026-11-20T11:00:00Z");
    private static final Instant T3 = Instant.parse("2026-11-20T12:00:00Z");
    private static final Instant T4 = Instant.parse("2026-11-20T13:00:00Z");

    private AtomicReference<Instant> currentTime;
    private IntibakRecordRepository repository;
    private IntibakDocumentRepository documents;
    private IntibakExportRepository exports;
    private RecordService recordService;
    private RecordWordService wordService;
    private RecordDocumentService documentService;
    private IntibakRecord stored;

    @BeforeEach
    void setUp() {
        currentTime = new AtomicReference<>(T0);
        Clock clock = new Clock() {
            @Override
            public ZoneId getZone() {
                return ZoneOffset.UTC;
            }

            @Override
            public Clock withZone(ZoneId zone) {
                return this;
            }

            @Override
            public Instant instant() {
                return currentTime.get();
            }
        };

        repository = mock(IntibakRecordRepository.class);
        documents = mock(IntibakDocumentRepository.class);
        exports = mock(IntibakExportRepository.class);
        TransferTypeRepository transferTypes = mock(TransferTypeRepository.class);
        ActiveYearService activeYear = mock(ActiveYearService.class);
        when(transferTypes.findById(YATAY_ID)).thenReturn(Optional.of(YATAY));
        when(activeYear.startYear()).thenReturn(2026);
        when(repository.save(any())).thenAnswer(inv -> {
            stored = inv.getArgument(0);
            return stored;
        });
        when(repository.findById(1L)).thenAnswer(inv -> Optional.ofNullable(stored));
        when(repository.findByIdForUpdate(1L)).thenAnswer(inv -> Optional.ofNullable(stored));
        when(exports.maxVersion(1L)).thenReturn(0);
        when(exports.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(documents.summaries(1L)).thenReturn(List.of());

        recordService = new RecordService(repository, mock(GradeTableRepository.class),
                mock(CurriculumPlanRepository.class), transferTypes, activeYear, clock);
        wordService = new RecordWordService(recordService, repository, mock(CurriculumPlanRepository.class),
                mock(AppUserRepository.class), exports, clock);
        documentService = new RecordDocumentService(repository, documents, clock);
    }

    private static RecordService.Input validInput(String name) {
        return new RecordService.Input(VALID_TC, name, YATAY_ID, "Ankara Üniversitesi", "Mühendislik Fakültesi",
                LocalDate.of(2026, 9, 15), null, null, null, null, List.of(), null, null, true);
    }

    /** ST-01, ST-02, ST-13: create -> OLUSTURULUYOR, update -> DEGISTIRILIYOR ve aktör/zaman güncellenir. */
    @Test
    void createAndUpdateTransitionFromOlusturuluyorToDegistiriliyor() {
        RecordService.Detail created = recordService.create(validInput("Ayşe Yılmaz"), "Üye 1");
        assertThat(created.status()).isEqualTo(RecordStatus.OLUSTURULUYOR);
        assertThat(created.createdByName()).isEqualTo("Üye 1");
        assertThat(created.createdAt()).isEqualTo(T0);
        assertThat(created.updatedByName()).isNull();
        assertThat(created.updatedAt()).isNull();

        currentTime.set(T1);
        RecordService.Detail updated = recordService.update(1L, validInput("Ayşe Yılmaz Kaya"), "Üye 2");
        assertThat(updated.status()).isEqualTo(RecordStatus.DEGISTIRILIYOR);
        assertThat(updated.updatedByName()).isEqualTo("Üye 2");
        assertThat(updated.updatedAt()).isEqualTo(T1);
    }

    /**
     * ST-03, ST-04, ST-13: OLUSTURULUYOR -> word -> WORDE_AKTARILDI (kilitli) -> unlock -> DEGISTIRILIYOR -> update.
     */
    @Test
    void exportLocksRecordAndUnlockReturnsToDegistiriliyorForUpdate() {
        recordService.create(validInput("Ayşe Yılmaz"), "Üye 1");

        // ST-03: Word'e aktarma -> WORDE_AKTARILDI.
        currentTime.set(T1);
        wordService.export(1L, "Komisyon Başkanı");
        RecordService.Detail exported = recordService.get(1L);
        assertThat(exported.status()).isEqualTo(RecordStatus.WORDE_AKTARILDI);
        assertThat(exported.locked()).isTrue();
        assertThat(exported.updatedByName()).isEqualTo("Komisyon Başkanı");
        assertThat(exported.updatedAt()).isEqualTo(T1);

        // S14 / ST-04: Kilitli kayıt doğrudan güncellenemez.
        assertThatThrownBy(() -> recordService.update(1L, validInput("Yeni Ad"), "Üye 2"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Düzenlemeyi Aç");

        // Kilidi aç -> DEGISTIRILIYOR (unlock kaydı yazılır, son değiştiren korunur).
        currentTime.set(T2);
        RecordService.Detail unlocked = recordService.unlock(1L, "Üye 2");
        assertThat(unlocked.status()).isEqualTo(RecordStatus.DEGISTIRILIYOR);
        assertThat(unlocked.locked()).isFalse();
        assertThat(unlocked.unlocks()).hasSize(1);
        assertThat(unlocked.unlocks().get(0).unlockedByName()).isEqualTo("Üye 2");
        assertThat(unlocked.unlocks().get(0).unlockedAt()).isEqualTo(T2);
        assertThat(unlocked.updatedByName()).isEqualTo("Komisyon Başkanı");
        assertThat(unlocked.updatedAt()).isEqualTo(T1);

        // ST-04: Kilidi açıldıktan sonra güncelleme yapılabilir ve DEGISTIRILIYOR durumunda kalır.
        currentTime.set(T3);
        RecordService.Detail updated = recordService.update(1L, validInput("Ayşe Kaya"), "Üye 2");
        assertThat(updated.status()).isEqualTo(RecordStatus.DEGISTIRILIYOR);
        assertThat(updated.updatedByName()).isEqualTo("Üye 2");
        assertThat(updated.updatedAt()).isEqualTo(T3);
    }

    /** ST-05, ST-06, ST-13: her aktif durumdan iptal edilip geri alınınca tam önceki durumuna döner. */
    @ParameterizedTest
    @EnumSource(value = RecordStatus.class, names = {"OLUSTURULUYOR", "DEGISTIRILIYOR", "WORDE_AKTARILDI"})
    void cancelAndRestoreReturnToExactPreviousActiveStatus(RecordStatus startStatus) {
        recordService.create(validInput("Ayşe Yılmaz"), "Üye 1");
        if (startStatus == RecordStatus.DEGISTIRILIYOR) {
            currentTime.set(T1);
            recordService.update(1L, validInput("Ayşe Yılmaz"), "Üye 2");
        } else if (startStatus == RecordStatus.WORDE_AKTARILDI) {
            currentTime.set(T1);
            wordService.export(1L, "Başkan");
        }
        assertThat(recordService.get(1L).status()).isEqualTo(startStatus);

        currentTime.set(T2);
        RecordService.Detail cancelled = recordService.cancel(1L, "Sekreter");
        assertThat(cancelled.status()).isEqualTo(RecordStatus.IPTAL);
        assertThat(cancelled.updatedByName()).isEqualTo("Sekreter");
        assertThat(cancelled.updatedAt()).isEqualTo(T2);

        currentTime.set(T3);
        RecordService.Detail restored = recordService.restore(1L, "Üye 1");
        assertThat(restored.status()).isEqualTo(startStatus);
        assertThat(restored.locked()).isEqualTo(startStatus == RecordStatus.WORDE_AKTARILDI);
        assertThat(restored.updatedByName()).isEqualTo("Üye 1");
        assertThat(restored.updatedAt()).isEqualTo(T3);
    }

    /** ST-07, ST-09, ST-10, ST-11, ST-12: IPTAL durumundaki kayıtta tekrar iptal, güncelleme, Word ve belge işlemleri reddedilir. */
    @Test
    void cancelledRecordRejectsCancelUpdateExportAndDocumentChanges() {
        recordService.create(validInput("Ayşe Yılmaz"), "Üye 1");
        currentTime.set(T1);
        recordService.cancel(1L, "Sekreter");

        // ST-07: IPTAL -> cancel.
        assertThatThrownBy(() -> recordService.cancel(1L, "Üye 2"))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("zaten iptal");
        // ST-09: IPTAL -> update.
        assertThatThrownBy(() -> recordService.update(1L, validInput("Yeni Ad"), "Üye 2"))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("İptal edilmiş kayıt değiştirilemez");
        // ST-10: IPTAL -> word export.
        assertThatThrownBy(() -> wordService.export(1L, "Üye 2"))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("İptal edilmiş kayıt Word'e aktarılamaz");
        // ST-11: IPTAL -> belge yükleme.
        assertThatThrownBy(() -> documentService.upload(1L, DocumentKind.TRANSCRIPT, "t.pdf", PDF, "Üye 2"))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("İptal edilmiş");
        // ST-12: IPTAL -> "içerikler transkriptte" kutusunu değiştirme.
        assertThatThrownBy(() -> documentService.setContentInTranscript(1L, true))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("İptal edilmiş");
    }

    /** ST-08: IPTAL olmayan aktif durumlarda restore reddedilir. */
    @ParameterizedTest
    @EnumSource(value = RecordStatus.class, names = {"OLUSTURULUYOR", "DEGISTIRILIYOR", "WORDE_AKTARILDI"})
    void restoreFromActiveStatusIsRejected(RecordStatus activeStatus) {
        recordService.create(validInput("Ayşe Yılmaz"), "Üye 1");
        if (activeStatus == RecordStatus.DEGISTIRILIYOR) {
            recordService.update(1L, validInput("Ayşe Yılmaz"), "Üye 2");
        } else if (activeStatus == RecordStatus.WORDE_AKTARILDI) {
            wordService.export(1L, "Başkan");
        }

        assertThatThrownBy(() -> recordService.restore(1L, "Üye 1"))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("iptal edilmemiş");
    }

    /** ST-14: V17 öncesinden kalan (saklanmış sonucu olmayan) kayıt açılınca canlı hesaplama döner ve güncel sayılır. */
    @Test
    void legacyRecordWithoutStoredPlacementComputesLiveEvaluationOnOpen() {
        stored = new IntibakRecord(RecordService.validate(validInput("Eski Öğrenci"), YATAY), "Üye 1", T0);
        assertThat(stored.getStoredPlacement()).isNull();

        currentTime.set(T4);
        RecordService.Detail detail = recordService.get(1L);
        assertThat(detail.status()).isEqualTo(RecordStatus.OLUSTURULUYOR);
        assertThat(detail.evaluation().placement().classLevel()).isEqualTo(1);
        assertThat(detail.evaluation().placement().semester()).isEqualTo(1);
        assertThat(detail.evaluation().placement().countedCredit()).isEqualByComparingTo("0");
        assertThat(detail.resultOutdated()).isFalse();
    }
}
