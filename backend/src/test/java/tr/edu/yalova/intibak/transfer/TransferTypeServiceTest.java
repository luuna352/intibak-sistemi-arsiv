package tr.edu.yalova.intibak.transfer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import tr.edu.yalova.intibak.common.BadRequestException;

/** Ayarlar > Kayıt Türleri (S11): ekleme, düzenleme, pasif yapma, silme kuralları. */
class TransferTypeServiceTest {

    private static final Instant NOW = Instant.parse("2026-11-29T10:00:00Z");

    private TransferTypeRepository repository;
    private TransferTypeService service;
    private final List<TransferType> stored = new ArrayList<>();
    private final List<Object[]> counts = new ArrayList<>();

    @BeforeEach
    void setUp() {
        repository = mock(TransferTypeRepository.class);
        stored.add(TransferTypeFixtures.yatay());
        stored.add(TransferTypeFixtures.dgs());
        when(repository.findAll()).thenReturn(stored);
        when(repository.findAllByOrderByIdAsc()).thenReturn(stored);
        when(repository.recordCounts()).thenReturn(counts);
        when(repository.findById(any())).thenAnswer(inv -> stored.stream()
                .filter(t -> t.getId().equals(inv.getArgument(0))).findFirst());
        when(repository.save(any())).thenAnswer(inv -> TransferTypeFixtures.withId(inv.getArgument(0), 9L));
        service = new TransferTypeService(repository, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @Test
    void listShowsRuleAndUsage() {
        counts.add(new Object[] { 1L, 4L });
        List<TransferTypeService.View> list = service.list();
        assertThat(list).extracting(TransferTypeService.View::name).containsExactly("Yatay geçiş", "Dikey geçiş (DGS)");
        assertThat(list.get(0).placementLabel()).isEqualTo("Krediye göre");
        assertThat(list.get(0).recordCount()).isEqualTo(4);
        assertThat(list.get(1).placementLabel()).isEqualTo("3. sınıf (5. dönem)");
        assertThat(list.get(1).recordCount()).isZero();
    }

    @Test
    void newTypeIsActiveAndKeepsOnlyTheFieldsOfItsRule() {
        TransferTypeService.View af = service.create(
                new TransferTypeService.Input("  Af   kanunu ", ClassRule.BY_CREDIT, 3, 5, null), "Üye 1");
        assertThat(af.name()).isEqualTo("Af kanunu");
        assertThat(af.active()).isTrue();
        assertThat(af.fixedClassLevel()).isNull();
        assertThat(af.fixedSemester()).isNull();
        assertThat(af.createdByName()).isEqualTo("Üye 1");

        TransferTypeService.View fixed = service.create(
                new TransferTypeService.Input("Özel geçiş", ClassRule.FIXED, 2, 4, null), "Üye 1");
        assertThat(fixed.placementLabel()).isEqualTo("2. sınıf (4. dönem)");
    }

    @Test
    void invalidTypeIsRejected() {
        assertThatThrownBy(() -> TransferTypeService.validate(new TransferTypeService.Input(" ", ClassRule.BY_CREDIT,
                null, null, null))).isInstanceOf(BadRequestException.class).hasMessage("Tür adı girilmeli.");
        assertThatThrownBy(() -> TransferTypeService.validate(new TransferTypeService.Input("x".repeat(101),
                ClassRule.BY_CREDIT, null, null, null))).hasMessageContaining("en fazla 100");
        assertThatThrownBy(() -> TransferTypeService.validate(new TransferTypeService.Input("Af", null, null, null,
                null))).hasMessage("Sınıf kuralı seçilmeli.");
        assertThatThrownBy(() -> TransferTypeService.validate(new TransferTypeService.Input("Af", ClassRule.FIXED,
                5, 9, null))).hasMessage("Sabit sınıf 1 ile 4 arasında olmalı.");
        assertThatThrownBy(() -> TransferTypeService.validate(new TransferTypeService.Input("Af", ClassRule.FIXED,
                3, 4, null))).hasMessage("Dönem, seçilen sınıfın dönemi olmalı (3. sınıf: 5 ya da 6).");
        assertThatThrownBy(() -> TransferTypeService.validate(new TransferTypeService.Input("Af", ClassRule.FIXED,
                3, null, null))).hasMessageContaining("Dönem");
    }

    @Test
    void nameIsUniqueIgnoringTurkishCase() {
        assertThatThrownBy(() -> service.create(
                new TransferTypeService.Input("YATAY GEÇİŞ", ClassRule.BY_CREDIT, null, null, null), "Üye 1"))
                .isInstanceOf(BadRequestException.class).hasMessage("\"YATAY GEÇİŞ\" adında bir kayıt türü zaten var.");
        // Kendi adını tekrar kaydetmek sorun değil.
        TransferTypeService.View same = service.update(1L,
                new TransferTypeService.Input("Yatay Geçiş", ClassRule.BY_CREDIT, null, null, true), "Üye 2");
        assertThat(same.name()).isEqualTo("Yatay Geçiş");
        assertThat(same.updatedByName()).isEqualTo("Üye 2");
        assertThat(same.updatedAt()).isEqualTo(NOW);
    }

    @Test
    void usedTypeIsNotDeletedButCanBeMadeInactive() {
        counts.add(new Object[] { 1L, 2L });
        assertThatThrownBy(() -> service.delete(1L)).isInstanceOf(BadRequestException.class)
                .hasMessageContaining("2 kayıtta kullanılıyor");
        verify(repository, never()).delete(any());

        // DGS aktif kaldığı için Yatay geçiş pasif yapılabilir.
        TransferTypeService.View inactive = service.update(1L,
                new TransferTypeService.Input("Yatay geçiş", ClassRule.BY_CREDIT, null, null, false), "Üye 1");
        assertThat(inactive.active()).isFalse();
    }

    @Test
    void unusedTypeIsDeleted() {
        service.delete(2L);
        verify(repository).delete(stored.get(1));
    }

    @Test
    void lastActiveTypeStays() {
        service.update(1L, new TransferTypeService.Input("Yatay geçiş", ClassRule.BY_CREDIT, null, null, false), "x");
        assertThatThrownBy(() -> service.update(2L,
                new TransferTypeService.Input("Dikey geçiş (DGS)", ClassRule.FIXED, 3, 5, false), "x"))
                .hasMessage("En az bir aktif kayıt türü kalmalı.");
        assertThatThrownBy(() -> service.delete(2L)).hasMessage("En az bir aktif kayıt türü kalmalı.");
        // Pasif tür yeniden aktif yapılabilir.
        assertThat(service.update(1L, new TransferTypeService.Input("Yatay geçiş", ClassRule.BY_CREDIT, null, null,
                true), "x").active()).isTrue();
    }
}
