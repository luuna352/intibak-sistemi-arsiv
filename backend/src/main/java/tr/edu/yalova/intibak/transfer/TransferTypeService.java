package tr.edu.yalova.intibak.transfer;

import java.time.Clock;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import tr.edu.yalova.intibak.common.BadRequestException;
import tr.edu.yalova.intibak.common.NotFoundException;

/**
 * Ayarlar > Kayıt Türleri (S11). Yeni tür (ör. yeni bir af) veritabanına girmeden buradan eklenir. Her türün sınıf
 * kuralı vardır: krediye göre ya da sabit sınıf/dönem (DGS: 3. sınıf, 5. dönem). Kayıtlarda kullanılan tür silinmez,
 * pasif yapılır; pasif tür yeni kayıtta seçilemez, onu kullanan eski kayıtta durur.
 */
@Service
public class TransferTypeService {

    static final int MAX_NAME = 100;
    static final int MAX_FIXED_CLASS = 3;
    static final String FIXED_CLASS_MESSAGE = "Sabit sınıf / dönem 1. sınıf 1. dönem, 2. sınıf 3. dönem ya da 3. sınıf"
            + " 5. dönem olmalı.";
    private static final Locale TR = Locale.forLanguageTag("tr");

    private final TransferTypeRepository repository;
    private final Clock clock;

    public TransferTypeService(TransferTypeRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    /**
     * Ekrandaki satır. placementLabel: "Krediye göre" ya da "3. sınıf (5. dönem)". recordCount: türü kullanan kayıt
     * sayısı (iptal edilenler dahil); 0 değilse tür silinemez.
     */
    public record View(Long id, String name, ClassRule classRule, Integer fixedClassLevel, Integer fixedSemester,
            String placementLabel, boolean active, long recordCount, String createdByName, Instant createdAt,
            String updatedByName, Instant updatedAt) {
    }

    /** Formdan gelen tür. fixedClassLevel/fixedSemester sadece FIXED'da okunur. active boşsa aktif sayılır. */
    public record Input(String name, ClassRule classRule, Integer fixedClassLevel, Integer fixedSemester,
            Boolean active) {
    }

    /** Doğrulanmış değerler (ad kırpılmış; krediye göre kuralda sınıf/dönem boş). */
    record Valid(String name, ClassRule classRule, Integer fixedClassLevel, Integer fixedSemester) {
    }

    @Transactional(readOnly = true)
    public List<View> list() {
        Map<Long, Long> counts = counts();
        return repository.findAllByOrderByIdAsc().stream().map(t -> view(t, counts.getOrDefault(t.getId(), 0L)))
                .toList();
    }

    @Transactional
    public View create(Input in, String actorName) {
        Valid v = validate(in);
        checkUniqueName(v.name(), null);
        TransferType saved = repository.save(new TransferType(v.name(), v.classRule(), v.fixedClassLevel(),
                v.fixedSemester(), actorName, Instant.now(clock)));
        return view(saved, 0L);
    }

    @Transactional
    public View update(long id, Input in, String actorName) {
        TransferType type = find(id);
        Valid v = validate(in);
        checkUniqueName(v.name(), id);
        boolean active = in.active() == null || in.active();
        if (!active && type.isActive() && activeCountExcept(id) == 0) {
            throw new BadRequestException("En az bir aktif kayıt türü kalmalı.");
        }
        type.update(v.name(), v.classRule(), v.fixedClassLevel(), v.fixedSemester(), active, actorName,
                Instant.now(clock));
        return view(type, counts().getOrDefault(id, 0L));
    }

    /** Sadece hiçbir kayıtta kullanılmayan tür silinir (ör. yanlış eklenmiş); kullanılan tür pasif yapılır. */
    @Transactional
    public void delete(long id) {
        TransferType type = find(id);
        long used = counts().getOrDefault(id, 0L);
        if (used > 0) {
            throw new BadRequestException("Bu tür " + used + " kayıtta kullanılıyor, silinemez. Yeni kayıtlarda"
                    + " çıkmasın isterseniz pasif yapın.");
        }
        if (type.isActive() && activeCountExcept(id) == 0) {
            throw new BadRequestException("En az bir aktif kayıt türü kalmalı.");
        }
        repository.delete(type);
    }

    static Valid validate(Input in) {
        String name = in == null || in.name() == null ? "" : in.name().trim().replaceAll("\\s+", " ");
        if (name.isEmpty()) {
            throw new BadRequestException("Tür adı girilmeli.");
        }
        if (name.length() > MAX_NAME) {
            throw new BadRequestException("Tür adı en fazla " + MAX_NAME + " karakter olabilir.");
        }
        if (in.classRule() == null) {
            throw new BadRequestException("Sınıf kuralı seçilmeli.");
        }
        if (in.classRule() == ClassRule.BY_CREDIT) {
            return new Valid(name, ClassRule.BY_CREDIT, null, null);
        }
        Integer level = in.fixedClassLevel();
        Integer semester = in.fixedSemester();
        if (!isClassChoice(level, semester)) {
            throw new BadRequestException(FIXED_CLASS_MESSAGE);
        }
        return new Valid(name, ClassRule.FIXED, level, semester);
    }

    /**
     * Formdaki sınıf seçeneklerinden biri mi (2.5): 1. sınıf 1. dönem, 2. sınıf 3. dönem, 3. sınıf 5. dönem. Yatay Geçiş
     * Yönergesi'ne göre lisansın son iki yarıyılına (4. sınıf) geçiş yapılamaz. Kayıt türünün sabit sınıfı ve kayıttaki
     * sınıf kararı aynı kuralla kontrol edilir.
     */
    public static boolean isClassChoice(Integer level, Integer semester) {
        return level != null && semester != null && level >= 1 && level <= MAX_FIXED_CLASS
                && semester == level * 2 - 1;
    }

    private void checkUniqueName(String name, Long exceptId) {
        String key = name.toLowerCase(TR);
        boolean taken = repository.findAll().stream()
                .anyMatch(t -> !t.getId().equals(exceptId) && t.getName().toLowerCase(TR).equals(key));
        if (taken) {
            throw new BadRequestException("\"" + name + "\" adında bir kayıt türü zaten var.");
        }
    }

    private long activeCountExcept(long id) {
        return repository.findAll().stream().filter(t -> t.isActive() && !t.getId().equals(id)).count();
    }

    private Map<Long, Long> counts() {
        Map<Long, Long> counts = new HashMap<>();
        for (Object[] row : repository.recordCounts()) {
            counts.put((Long) row[0], (Long) row[1]);
        }
        return counts;
    }

    private TransferType find(long id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Kayıt türü bulunamadı."));
    }

    private static View view(TransferType t, long recordCount) {
        return new View(t.getId(), t.getName(), t.getClassRule(), t.getFixedClassLevel(), t.getFixedSemester(),
                t.placementLabel(), t.isActive(), recordCount, t.getCreatedByName(), t.getCreatedAt(),
                t.getUpdatedByName(), t.getUpdatedAt());
    }
}
