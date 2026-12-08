package tr.edu.yalova.intibak.record;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import tr.edu.yalova.intibak.common.BadRequestException;
import tr.edu.yalova.intibak.common.ConflictException;
import tr.edu.yalova.intibak.common.NotFoundException;
import tr.edu.yalova.intibak.curriculum.CourseLanguage;
import tr.edu.yalova.intibak.curriculum.CurriculumPlan;
import tr.edu.yalova.intibak.curriculum.CurriculumPlanRepository;
import tr.edu.yalova.intibak.curriculum.PlanCourse;
import tr.edu.yalova.intibak.grade.GradeTable;
import tr.edu.yalova.intibak.grade.GradeTableRepository;
import tr.edu.yalova.intibak.grade.GradeTableRow;
import tr.edu.yalova.intibak.grade.YalovaGrade;
import tr.edu.yalova.intibak.setting.ActiveYearService;
import tr.edu.yalova.intibak.transfer.TransferType;
import tr.edu.yalova.intibak.transfer.TransferTypeRepository;
import tr.edu.yalova.intibak.transfer.TransferTypeService;

/**
 * İntibak kayıtları: listeleme/arama, kayıt açma, değiştirme, iptal ve iptali geri alma; formdaki ders eşleştirme
 * tablosu ve sınıf/dönem hesabı (hesapların kendisi MatchCalculator'da). Kayıt hiçbir zaman fiziksel olarak silinmez.
 * Her işlemde yapanın o anki görünen adı kayda metin olarak yazılır ("fatura mantığı").
 */
@Service
public class RecordService {

    private static final Locale TR = Locale.forLanguageTag("tr");
    // Kayıt tarihinin "bugün"ü Türkiye saatine göre.
    private static final ZoneId TURKEY = ZoneId.of("Europe/Istanbul");
    private static final BigDecimal MAX_NUMBER = new BigDecimal("999.9");
    private static final BigDecimal MAX_SCALE_SCORE = new BigDecimal("100");
    // Bir dersin en fazla konu sayısı ve bir konunun en fazla uzunluğu (V10'daki VARCHAR(500)).
    private static final int MAX_TOPICS = 100;
    private static final int MAX_TOPIC_LENGTH = 500;
    // Öğrencinin ders listesinde en fazla bu kadar ders (4 yıllık bir transkript 60-80 ders olur).
    private static final int MAX_SOURCE_COURSES = 200;

    private final IntibakRecordRepository repository;
    private final GradeTableRepository gradeTables;
    private final CurriculumPlanRepository plans;
    private final TransferTypeRepository transferTypes;
    // Yeni kayıt açılırken formda yıl gelmezse ayarlardaki aktif yıl yazılır.
    private final ActiveYearService activeYear;
    private final Clock clock;

    public RecordService(IntibakRecordRepository repository, GradeTableRepository gradeTables,
            CurriculumPlanRepository plans, TransferTypeRepository transferTypes, ActiveYearService activeYear,
            Clock clock) {
        this.repository = repository;
        this.gradeTables = gradeTables;
        this.plans = plans;
        this.transferTypes = transferTypes;
        this.activeYear = activeYear;
        this.clock = clock;
    }

    // ---- Ekrana giden ve ekrandan gelen veriler ----

    /** Liste satırı. TC gizlenmiş gelir (123•••••901); tamamı sadece kaydın içinde görünür. */
    public record ListItem(Long id, String tcMasked, String fullName, Long transferTypeId,
            String transferTypeLabel, String university, String createdByName, Instant createdAt,
            String updatedByName, Instant updatedAt, RecordStatus status, String statusLabel) {
    }

    /** Dersin bir konusu (kural 5). covered: Yalova konusu karşı derste karşılanıyor mu (komisyon işaretler). */
    public record TopicView(String text, boolean covered) {
    }

    /**
     * Eşleştirmedeki bir ders. convertedGrade: karşı kurum notunun Yalova karşılığı (Yalova dersinde boş). topics:
     * dersin içeriği, konu konu. source: karşı dersin öğrencinin ders listesindeki sırası (listeden seçilmediyse ya
     * da Yalova dersinde boş); semester: karşı dersin ya da Yalova dersinin yarıyılı; theoryHours/practiceHours:
     * Yalova dersinin kaydetme anındaki T ve U+L saatleri (V27).
     */
    public record CourseView(String code, String name, BigDecimal credit, BigDecimal ects, CourseLanguage language,
            String grade, YalovaGrade convertedGrade, List<TopicView> topics, Integer source, String semester,
            BigDecimal theoryHours, BigDecimal practiceHours) {

        public CourseView(String code, String name, BigDecimal credit, BigDecimal ects, CourseLanguage language,
                String grade, YalovaGrade convertedGrade, List<TopicView> topics, Integer source, String semester) {
            this(code, name, credit, ects, language, grade, convertedGrade, topics, source, semester, null, null);
        }
    }

    /**
     * Öğrencinin transkriptindeki bir ders (V14; eşleşmeyenler de listede durur). id: dersin kalıcı kimliği (V19);
     * ekran kaydederken geri gönderir, böylece ders silinip yeniden yazılmaz, yerinde güncellenir. matchDismissed:
     * komisyon dersin karşılığını elle seçti ya da bilerek boşalttı (V28); ekran bu derse öneri yazmaz.
     */
    public record SourceCourseView(String code, String name, String semester, BigDecimal credit, BigDecimal ects,
            CourseLanguage language, String grade, Long id, boolean matchDismissed) {
    }

    /**
     * Eşleştirme satırı ve hesap sonucu: birleşik not, Yalova kredisi, eksik bilgiler (problems: satır sayılamaz),
     * kural önerileri (warnings: komisyon yine de sayabilir), sistemin "sayılsın mı" önerisi ve satırın hangi
     * kuralla değerlendirildiği (basis: Türk Dili / tarih, aynı ad ya da içerik karşılaştırması) ve içerik
     * örtüşme yüzdesi (contentPercent: Yalova konusu girilmemişse boş; eşik yok, kararı komisyon verir).
     */
    public record MatchView(boolean counted, List<CourseView> incoming, List<CourseView> yalova, YalovaGrade grade,
            BigDecimal yalovaCredit, List<String> problems, List<String> warnings, boolean suggestCounted,
            MatchBasis basis, String basisLabel, Integer contentPercent, String creditWarning) {
    }

    /** Formun hesap kısmı: satırların sonucu ve yerleşim (sayılan kredi, sınıf, dönem, gerekçe). */
    public record Evaluation(List<MatchView> matches, MatchCalculator.Placement placement) {
    }

    /**
     * Kayıt detayı. evaluation: kaydetme anında saklanan sonuç (Yalova notları, krediler, yerleşim önerisi; V17).
     * Kurallardan gelen uyarılar ve öneriler (problems, warnings, suggestCounted, basis, contentPercent) açılışta
     * yeniden hesaplanır. resultOutdated: şu anki not tablosu ve kurallarla hesap, saklanan sonuçtan farklı çıkıyor
     * (ör. Ayarlar'da tablo düzeltildi). Kayıt sadece "Yeniden hesapla" ile ya da hesaba giren bir bilgi (not, kredi,
     * tablo, eşleştirme) değişince yeni tablolarla hesaplanıp saklanır; ad düzeltmek gibi değişiklikler sonucu bozmaz.
     */
    public record Detail(Long id, String tcNo, String fullName, Long transferTypeId, String transferTypeLabel,
            String university, String facultyDepartment, LocalDate registrationDate, PrepStatus prepStatus,
            DepartmentLanguage departmentLanguage, RecordStatus status,
            String statusLabel, String createdByName, Instant createdAt, String updatedByName, Instant updatedAt,
            Long gradeTableId, Long planId, Evaluation evaluation, Integer placementClassLevel,
            Integer placementSemester, List<SourceCourseView> sourceCourses, int academicStartYear,
            String academicYearLabel, List<ScaleView> gradeScale, boolean resultOutdated, boolean locked,
            List<UnlockView> unlocks, long version) {
    }

    /** Word kilidinin bir açılışı: açanın o anki adı ve zamanı. */
    public record UnlockView(String unlockedByName, Instant unlockedAt) {
    }

    static final String LOCKED_MESSAGE = "Bu kaydın Word çıktısı alınmış, kayıt kilitli. Değiştirmek için önce"
            + " \"Düzenlemeyi Aç\"a basın.";

    /** Öğrencinin üniversitesinin not tablosundaki bir satır (V16): harf ve puan aralığı (ör. BB 73-80). */
    public record ScaleView(String letter, BigDecimal minScore, BigDecimal maxScore) {
    }

    /** Formdan gelen not tablosu satırı; harf ve üst puan zorunlu, alt puan bilgi içindir. */
    public record ScaleInput(String letter, BigDecimal minScore, BigDecimal maxScore) {
    }

    public record TopicInput(String text, Boolean covered) {
    }

    /**
     * Formdan gelen ders. grade sadece karşı kurum dersinde dolu olur; topics: dersin içeriği, konu konu.
     * source: karşı ders öğrencinin ders listesinden seçildiyse listedeki sırası; o zaman kod, ad, yarıyıl, kredi,
     * AKTS, dil ve not listeden alınır (bu alanlarda gelen değerler kullanılmaz). Yalova dersinde semester,
     * theoryHours ve practiceHours dolu gelmezse kaydetme anında kaydın ders planından kopyalanır (V27).
     */
    public record CourseInput(String code, String name, BigDecimal credit, BigDecimal ects, CourseLanguage language,
            String grade, List<TopicInput> topics, String semester, Integer source,
            BigDecimal theoryHours, BigDecimal practiceHours) {

        /** T ve U+L saatleri olmadan (karşı derslerde ve eski testlerde kısa yol). */
        public CourseInput(String code, String name, BigDecimal credit, BigDecimal ects, CourseLanguage language,
                String grade, List<TopicInput> topics, String semester, Integer source) {
            this(code, name, credit, ects, language, grade, topics, semester, source, null, null);
        }

        /** Listeye bağlı olmayan ders (yarıyılsız; testlerde ve Yalova derslerinde kısa yol). */
        public CourseInput(String code, String name, BigDecimal credit, BigDecimal ects, CourseLanguage language,
                String grade, List<TopicInput> topics) {
            this(code, name, credit, ects, language, grade, topics, null, null, null, null);
        }
    }

    /**
     * Öğrencinin ders listesindeki bir ders (formdaki iki sütunlu ekranın sol tarafı). id: kayıtta zaten olan dersin
     * kimliği (yeni eklenen satırda boş). Eşleştirmedeki karşı ders bu listeye istekteki sırasıyla (source) bağlanır;
     * kaydedilirken bağlantı dersin kimliğine çevrilir. matchDismissed: elle seçildi/boşaltıldı işareti (V28; boşsa
     * false).
     */
    public record SourceCourseInput(String code, String name, String semester, BigDecimal credit, BigDecimal ects,
            CourseLanguage language, String grade, Long id, Boolean matchDismissed) {

        /** Yeni ders (kimliği yok; testlerde kısa yol). */
        public SourceCourseInput(String code, String name, String semester, BigDecimal credit, BigDecimal ects,
                CourseLanguage language, String grade) {
            this(code, name, semester, credit, ects, language, grade, null, null);
        }

        /** İşaretsiz ders (testlerde kısa yol). */
        public SourceCourseInput(String code, String name, String semester, BigDecimal credit, BigDecimal ects,
                CourseLanguage language, String grade, Long id) {
            this(code, name, semester, credit, ects, language, grade, id, null);
        }
    }

    public record MatchInput(Boolean counted, List<CourseInput> incoming, List<CourseInput> yalova) {
    }

    /**
     * Formun tamamı: öğrenci bilgileri, PT, plan, eşleştirme satırları ve "Kontrol ettim / Onaylıyorum" kutusu.
     * Kutu işaretli değilse (confirmed != true) kayıt yapılmaz. placementClassLevel/placementSemester: komisyonun
     * sınıf/dönem kararı; ikisi de boşsa sistemin önerisi geçerlidir. sourceCourses: öğrencinin ders listesi.
     * academicStartYear: kaydın eğitim-öğretim yılının ilk yılı; boşsa yeni kayıtta aktif yıl, değiştirmede kaydın
     * mevcut yılı kalır. gradeScale: öğrencinin üniversitesinin not tablosu (boşsa not doğrudan PT tablosunda aranır).
     * recalculate: kayıt şu anki not tablolarıyla yeniden hesaplanıp öyle saklansın (formdaki "Yeniden hesapla" ya da
     * ekranda canlı hesap görünüyorsa). Gelmezse hesaba giren bilgiler değişmedikçe kayıttaki sonuç korunur.
     * transferTypeId: Ayarlar > Kayıt Türleri'ndeki tür; pasif tür sadece zaten o türdeki kayıtta kalabilir.
     */
    public record Input(String tcNo, String fullName, Long transferTypeId, String university,
            String facultyDepartment, LocalDate registrationDate, PrepStatus prepStatus,
            DepartmentLanguage departmentLanguage, Long gradeTableId, Long planId, List<MatchInput> matches,
            Integer placementClassLevel, Integer placementSemester, Boolean confirmed,
            List<SourceCourseInput> sourceCourses, Integer academicStartYear, List<ScaleInput> gradeScale,
            Boolean recalculate, Long version) {

        /** Sürüm olmadan (testlerde kısa yol; ekran açtığı kaydın sürümünü her zaman gönderir). */
        public Input(String tcNo, String fullName, Long transferTypeId, String university,
                String facultyDepartment, LocalDate registrationDate, PrepStatus prepStatus,
                DepartmentLanguage departmentLanguage, Long gradeTableId, Long planId, List<MatchInput> matches,
                Integer placementClassLevel, Integer placementSemester, Boolean confirmed,
                List<SourceCourseInput> sourceCourses, Integer academicStartYear, List<ScaleInput> gradeScale,
                Boolean recalculate) {
            this(tcNo, fullName, transferTypeId, university, facultyDepartment, registrationDate, prepStatus,
                    departmentLanguage, gradeTableId, planId, matches, placementClassLevel, placementSemester,
                    confirmed, sourceCourses, academicStartYear, gradeScale, recalculate, null);
        }

        /** "Yeniden hesapla" olmadan (testlerde kısa yol). */
        public Input(String tcNo, String fullName, Long transferTypeId, String university,
                String facultyDepartment, LocalDate registrationDate, PrepStatus prepStatus,
                DepartmentLanguage departmentLanguage, Long gradeTableId, Long planId, List<MatchInput> matches,
                Integer placementClassLevel, Integer placementSemester, Boolean confirmed,
                List<SourceCourseInput> sourceCourses, Integer academicStartYear, List<ScaleInput> gradeScale) {
            this(tcNo, fullName, transferTypeId, university, facultyDepartment, registrationDate, prepStatus,
                    departmentLanguage, gradeTableId, planId, matches, placementClassLevel, placementSemester,
                    confirmed, sourceCourses, academicStartYear, gradeScale, null);
        }

        /** Not tablosu olmadan (testlerde kısa yol). */
        public Input(String tcNo, String fullName, Long transferTypeId, String university,
                String facultyDepartment, LocalDate registrationDate, PrepStatus prepStatus,
                DepartmentLanguage departmentLanguage, Long gradeTableId, Long planId, List<MatchInput> matches,
                Integer placementClassLevel, Integer placementSemester, Boolean confirmed,
                List<SourceCourseInput> sourceCourses, Integer academicStartYear) {
            this(tcNo, fullName, transferTypeId, university, facultyDepartment, registrationDate, prepStatus,
                    departmentLanguage, gradeTableId, planId, matches, placementClassLevel, placementSemester,
                    confirmed, sourceCourses, academicStartYear, null);
        }

        /** Yıl gelmeden (yeni kayıtta aktif yıl kullanılır; testlerde kısa yol). */
        public Input(String tcNo, String fullName, Long transferTypeId, String university,
                String facultyDepartment, LocalDate registrationDate, PrepStatus prepStatus,
                DepartmentLanguage departmentLanguage, Long gradeTableId, Long planId, List<MatchInput> matches,
                Integer placementClassLevel, Integer placementSemester, Boolean confirmed,
                List<SourceCourseInput> sourceCourses) {
            this(tcNo, fullName, transferTypeId, university, facultyDepartment, registrationDate, prepStatus,
                    departmentLanguage, gradeTableId, planId, matches, placementClassLevel, placementSemester,
                    confirmed, sourceCourses, null);
        }

        /** Ders listesi ve yıl olmadan (eski biçim; testlerde kısa yol). */
        public Input(String tcNo, String fullName, Long transferTypeId, String university,
                String facultyDepartment, LocalDate registrationDate, PrepStatus prepStatus,
                DepartmentLanguage departmentLanguage, Long gradeTableId, Long planId, List<MatchInput> matches,
                Integer placementClassLevel, Integer placementSemester, Boolean confirmed) {
            this(tcNo, fullName, transferTypeId, university, facultyDepartment, registrationDate, prepStatus,
                    departmentLanguage, gradeTableId, planId, matches, placementClassLevel, placementSemester,
                    confirmed, null, null);
        }
    }

    /** Kayıt durumları ekranı: her durumdan kaç kayıt var. */
    public record StatusCount(RecordStatus status, String label, long count) {
    }

    // ---- İşlemler ----

    /**
     * Liste. query boş değilse TC'de ya da ad-soyadda geçen kayıtlar (büyük/küçük harf farkı yok); iptal edilenler
     * sadece includeCancelled=true ise gelir.
     */
    @Transactional(readOnly = true)
    public List<ListItem> list(String query, boolean includeCancelled) {
        List<IntibakRecord> records = includeCancelled
                ? repository.findAllByOrderByCreatedAtDesc()
                : repository.findByStatusNotOrderByCreatedAtDesc(RecordStatus.IPTAL);
        String q = query == null ? "" : query.trim().toLowerCase(TR);
        return records.stream()
                .filter(r -> q.isEmpty() || r.getTcNo().contains(q) || r.getFullName().toLowerCase(TR).contains(q))
                .map(RecordService::toListItem)
                .toList();
    }

    @Transactional(readOnly = true)
    public Detail get(long id) {
        return toDetail(find(id));
    }

    /**
     * Aynı öğrencinin (aynı TC) diğer kayıtları, iptal edilenler dahil, en eskisi üstte. Öğrenci birden çok yatay
     * geçiş yaptıysa her önceki üniversite ayrı kayıttır; komisyon BL gibi notsuz geçirilmiş dersin gerçek harfini
     * diğer kaydın transkriptinden bulur. excludeId: formda açık olan kayıt (listede tekrar görünmesin). TC geçersizse
     * boş liste (form yazılırken her harfte sorulabilir).
     */
    @Transactional(readOnly = true)
    public List<ListItem> sameStudent(String tcNo, Long excludeId) {
        String tc = tcNo == null ? "" : tcNo.replace(" ", "");
        if (!TcNo.isValid(tc)) {
            return List.of();
        }
        return repository.findByTcNoOrderByCreatedAtAsc(tc).stream()
                .filter(r -> excludeId == null || !excludeId.equals(r.getId()))
                .map(RecordService::toListItem)
                .toList();
    }

    /**
     * Önizleme: formdaki eşleştirmeyi kaydetmeden hesaplar (ekrandaki "Yalova notu", "sayılan kredi", "sınıf"
     * alanları her değişiklikte bununla güncellenir). Yarım girilmiş satırlar hata vermez, sorun olarak döner.
     */
    @Transactional(readOnly = true)
    public Evaluation evaluate(Input input) {
        List<MatchInput> matches = input == null || input.matches() == null ? List.of() : input.matches();
        List<SourceCourseInput> sources = sourcesOf(input);
        List<Lenient> lenient = matches.stream().map(m -> lenient(m, sources)).toList();
        return evaluation(lenient.stream().map(Lenient::in).toList(),
                lenient.stream().map(Lenient::incomingLinks).toList(),
                lenient.stream().map(Lenient::yalovaLinks).toList(),
                rowsOf(input == null ? null : input.gradeTableId()), lenientScale(input),
                input == null || input.transferTypeId() == null ? null
                        : transferTypes.findById(input.transferTypeId()).orElse(null));
    }

    @Transactional
    public Detail create(Input input, String actorName) {
        Prepared prepared = prepare(input, null);
        IntibakRecord record = new IntibakRecord(prepared.info(), actorName, Instant.now(clock));
        // Formda yıl seçilmediyse kayıt bu yılın (ayarlardaki aktif yılın) formudur.
        record.setAcademicStartYear(input.academicStartYear() == null ? activeYear.startYear()
                : input.academicStartYear());
        record.replaceSourceCourses(prepared.sources());
        record.replaceGradeScale(prepared.scale());
        // Önce kayıt ve ders listesi yazılır: eşleştirmedeki karşı dersler listedeki derslere kimlikle bağlanacağı
        // için o dersler veritabanında önce oluşmalı (V19).
        IntibakRecord saved = repository.save(record);
        saved.replaceMatches(input.gradeTableId(), input.planId(), prepared.matches());
        saved.decidePlacement(input.placementClassLevel(), input.placementSemester());
        // Ekranda onaylanan hesabın yerleşim kısmı da saklanır (satırların sonucu prepare'de satırlara yazıldı).
        saved.storeSuggestedPlacement(prepared.placement());
        // Veritabanına şimdi yazılır: ekrana dönen sürüm numarası son hali olsun (sonraki kaydetme bununla gelir).
        repository.flush();
        return toDetail(saved);
    }

    @Transactional
    public Detail update(long id, Input input, String actorName) {
        IntibakRecord record = find(id);
        if (record.isCancelled()) {
            throw new BadRequestException("İptal edilmiş kayıt değiştirilemez. Önce iptali geri alın.");
        }
        if (record.isLocked()) {
            throw new BadRequestException(LOCKED_MESSAGE);
        }
        // Ekran, açtığı kaydın sürümünü gönderir. Bu arada başka biri kaydetmişse (sürüm artmış) değişiklik reddedilir;
        // yoksa ikinci kaydeden birincinin değişikliğini sessizce silerdi (CC-01).
        if (input.version() != null && input.version().longValue() != record.getVersion()) {
            throw new ConflictException(changedMessage(record));
        }
        Prepared prepared = prepare(input, record);
        record.update(prepared.info(), actorName, Instant.now(clock));
        // Yıl gelmezse kaydın kendi yılı kalır: aktif yıl değişti diye eski kaydın yılı değişmez.
        if (input.academicStartYear() != null) {
            record.setAcademicStartYear(input.academicStartYear());
        }
        // Sıra önemli (V19): eski eşleştirme satırları silinir, ders listesi güncellenir ve veritabanına yazılır (yeni
        // dersler kimlik alır), sonra yeni satırlar bu derslere kimlikle bağlanarak eklenir.
        record.clearMatches();
        record.replaceSourceCourses(prepared.sources());
        record.replaceGradeScale(prepared.scale());
        repository.flush();
        record.replaceMatches(input.gradeTableId(), input.planId(), prepared.matches());
        record.decidePlacement(input.placementClassLevel(), input.placementSemester());
        // Ekranda onaylanan hesabın yerleşim kısmı da saklanır (satırların sonucu prepare'de satırlara yazıldı).
        record.storeSuggestedPlacement(prepared.placement());
        repository.flush();
        return toDetail(record);
    }

    /** "Düzenlemeyi Aç": Word kilidi açılır, kimin ne zaman açtığı kaydedilir. */
    @Transactional
    public Detail unlock(long id, String actorName) {
        IntibakRecord record = find(id);
        if (!record.isLocked()) {
            throw new BadRequestException("Kayıt kilitli değil.");
        }
        record.unlock(actorName, Instant.now(clock));
        repository.flush();
        return toDetail(record);
    }

    @Transactional
    public Detail cancel(long id, String actorName) {
        IntibakRecord record = find(id);
        if (record.isCancelled()) {
            throw new BadRequestException("Kayıt zaten iptal edilmiş.");
        }
        record.cancel(actorName, Instant.now(clock));
        repository.flush();
        return toDetail(record);
    }

    @Transactional
    public Detail restore(long id, String actorName) {
        IntibakRecord record = find(id);
        if (!record.isCancelled()) {
            throw new BadRequestException("Kayıt iptal edilmemiş.");
        }
        record.restore(actorName, Instant.now(clock));
        repository.flush();
        return toDetail(record);
    }

    /** Her durumdan kaç kayıt var (sayısı 0 olan durumlar da listelenir; B12 SQL GROUP BY ile). */
    @Transactional(readOnly = true)
    public List<StatusCount> statusCounts() {
        Map<RecordStatus, Long> counts = new HashMap<>();
        for (IntibakRecordRepository.StatusProjection row : repository.countByStatus()) {
            if (row.getStatus() != null) {
                counts.put(row.getStatus(), row.getCount());
            }
        }
        return Arrays.stream(RecordStatus.values())
                .map(s -> new StatusCount(s, s.label(), counts.getOrDefault(s, 0L)))
                .toList();
    }

    // ---- Kurallar ----

    private record Prepared(IntibakRecord.StudentInfo info, List<IntibakMatch> matches,
            List<IntibakSourceCourse> sources, List<IntibakGradeScale> scale, MatchCalculator.Placement placement) {
    }

    // Dersin hesaba girmeyen ek bilgileri: karşı derste liste sırası ve yarıyıl, Yalova dersinde yarıyıl ve T/U+L.
    private record Link(Integer source, String semester, BigDecimal theoryHours, BigDecimal practiceHours) {
        Link(Integer source, String semester) {
            this(source, semester, null, null);
        }
    }

    // Önizlemede bir satır: hesaba giren hali ve iki tarafın ek bilgileri (aynı sırayla).
    private record Lenient(MatchCalculator.MatchIn in, List<Link> incomingLinks, List<Link> yalovaLinks) {
    }

    /**
     * Kaydetmeden önceki kontroller (sırayla): onay kutusu, öğrenci bilgileri, PT ve plan, her dersin alanları,
     * "sayıldı" işaretli satırlarda eksik bilgi olmaması (kural uyarısı engel değil: karar komisyonun). Bir kural tutmazsa hiçbir şey kaydedilmez.
     */
    // existing: değiştirilen kayıt (yeni kayıtta null); ders listesindeki satırlar kimlikleriyle bunda aranır.
    private Prepared prepare(Input in, IntibakRecord existing) {
        if (in == null || !Boolean.TRUE.equals(in.confirmed())) {
            throw new BadRequestException("Kaydetmek için \"Kontrol ettim / Onaylıyorum\" kutusu işaretlenmeli.");
        }
        IntibakRecord.StudentInfo info = validate(in, transferTypeOf(in, existing));
        // Kayıt tarihi bugünden ileri olamaz. "Bugün" Türkiye saatine göredir: sunucunun saati UTC, gece 00:00-03:00
        // arasında UTC'ye göre hâlâ dün olurdu ve bugünün tarihi reddedilirdi.
        if (info.registrationDate().isAfter(LocalDate.now(clock.withZone(TURKEY)))) {
            throw new BadRequestException("Kayıt tarihi bugünden ileri olamaz.");
        }
        if (in.gradeTableId() != null && !gradeTables.existsById(in.gradeTableId())) {
            throw new BadRequestException("Seçilen not dönüşüm tablosu bulunamadı.");
        }
        CurriculumPlan plan = null;
        if (in.planId() != null) {
            plan = plans.findById(in.planId())
                    .orElseThrow(() -> new BadRequestException("Seçilen ders planı bulunamadı."));
        }
        PlanCourseIndex planIndex = PlanCourseIndex.withOtherPlans(
                plan == null ? PlanCourseIndex.empty() : PlanCourseIndex.of(plan.getCourses()), plans,
                plan == null ? null : plan.getId());
        checkPlacement(in.placementClassLevel(), in.placementSemester());
        Integer year = in.academicStartYear();
        if (year != null && (year < ActiveYearService.MIN_YEAR || year > ActiveYearService.MAX_YEAR)) {
            throw new BadRequestException("Eğitim-öğretim yılı " + ActiveYearService.MIN_YEAR + " ile "
                    + ActiveYearService.MAX_YEAR + " arasında olmalı.");
        }

        List<IntibakGradeScale> scale = gradeScale(in);

        // Öğrencinin ders listesi: her satırın adı zorunlu, sayılar ve metin uzunlukları kontrol edilir.
        List<SourceCourseInput> sources = sourcesOf(in);
        if (sources.size() > MAX_SOURCE_COURSES) {
            throw new BadRequestException("Öğrencinin ders listesine en fazla " + MAX_SOURCE_COURSES
                    + " ders girilebilir.");
        }
        List<IntibakSourceCourse> sourceEntities = new ArrayList<>();
        for (int i = 0; i < sources.size(); i++) {
            sourceEntities.add(sourceCourse(i, sources.get(i), existing));
        }

        List<MatchInput> inputs = in.matches() == null ? List.of() : in.matches();
        List<MatchCalculator.MatchIn> ins = new ArrayList<>();
        List<IntibakMatch> matches = new ArrayList<>();
        for (int i = 0; i < inputs.size(); i++) {
            MatchInput m = inputs.get(i);
            String prefix = "Eşleştirme " + (i + 1) + ". satır: ";
            List<CourseInput> incoming = m.incoming() == null ? List.of() : m.incoming();
            List<CourseInput> yalova = m.yalova() == null ? List.of() : m.yalova();
            List<IntibakMatchCourse> courses = new ArrayList<>();
            for (CourseInput c : incoming) {
                CourseInput resolved = resolveStrict(c, sources, prefix);
                IntibakMatchCourse course = course(courses.size(), MatchSide.INCOMING, resolved, prefix);
                // Karşı ders listedeki dersin kendisine bağlanır (sıra numarasına değil; V19).
                course.linkToSource(resolved.source() == null ? null : sourceEntities.get(resolved.source()),
                        text(resolved.semester(), 20, prefix + course.getName() + " yarıyılı"));
                courses.add(course);
            }
            for (CourseInput c : yalova) {
                IntibakMatchCourse course = course(courses.size(), MatchSide.YALOVA, c, prefix);
                String semester = text(c.semester(), 20, prefix + course.getName() + " yarıyılı");
                checkNumber(c.theoryHours(), prefix + course.getName() + " teorik saati");
                checkNumber(c.practiceHours(), prefix + course.getName() + " uygulama saati");
                BigDecimal theoryHours = c.theoryHours();
                BigDecimal practiceHours = c.practiceHours();
                if (semester == null && theoryHours == null && practiceHours == null) {
                    PlanCourse pc = planIndex.find(course.getCode(), course.getName(), course.getCredit(),
                            course.getEcts());
                    if (pc != null) {
                        if (pc.getSemester() != null) {
                            semester = String.valueOf(pc.getSemester());
                        }
                        theoryHours = pc.getTheoryHours();
                        practiceHours = pc.getPracticeHours();
                    }
                }
                course.snapshotPlanDetails(semester, theoryHours, practiceHours);
                courses.add(course);
            }
            boolean counted = Boolean.TRUE.equals(m.counted());
            matches.add(new IntibakMatch(i, counted, courses));
            ins.add(new MatchCalculator.MatchIn(counted, toCalc(courses, MatchSide.INCOMING),
                    toCalc(courses, MatchSide.YALOVA)));
        }

        // Kayıttaki sonuç korunur (S13): değiştirilen kayıtta hesaba giren bilgilerin hiçbiri değişmediyse (ör. sadece
        // öğrencinin adı düzeltildi) saklanan notlar, krediler ve sınıf önerisi aynen kalır; not tablosu o arada
        // değişmiş olsa bile. Şu anki tablolarla hesap ancak "Yeniden hesapla" ile ya da hesaba giren bir bilgi
        // değişince yapılır.
        if (existing != null && existing.getStoredPlacement() != null && !Boolean.TRUE.equals(in.recalculate())
                && resultInputs(existing.getGradeTableId(), toCalcScale(existing.getGradeScale()),
                        existing.getTransferType().getId(), calcInputs(existing))
                        .equals(resultInputs(in.gradeTableId(), toCalcScale(scale), info.transferType().getId(), ins))) {
            List<IntibakMatch> old = existing.getMatches();
            for (int i = 0; i < matches.size(); i++) {
                matches.get(i).storeResult(old.get(i).getYalovaGrade(), old.get(i).getYalovaCredit());
                List<IntibakMatchCourse> oldIncoming = old.get(i).coursesOn(MatchSide.INCOMING);
                List<IntibakMatchCourse> incoming = matches.get(i).coursesOn(MatchSide.INCOMING);
                for (int j = 0; j < incoming.size(); j++) {
                    incoming.get(j).storeConvertedGrade(oldIncoming.get(j).getConvertedGrade());
                }
            }
            return new Prepared(info, matches, sourceEntities, scale, existing.getStoredPlacement());
        }

        // "Sayıldı" işaretli satırda eksik bilgi olmamalı (örn. not girilmemiş ya da tabloda yok: hesap yapılamaz).
        // Dil farkı, başarısız not gibi kural uyarıları kaydı engellemez; komisyon bilerek sayabilir (kural 8).
        MatchCalculator.Evaluation result = MatchCalculator.evaluate(ins, rowsOf(in.gradeTableId()),
                toCalcScale(scale), info.transferType());
        for (int i = 0; i < ins.size(); i++) {
            MatchCalculator.MatchResult r = result.matches().get(i);
            if (ins.get(i).counted() && !r.problems().isEmpty()) {
                throw new BadRequestException("Eşleştirme " + (i + 1) + ". satır sayılamaz: "
                        + String.join(" ", r.problems()));
            }
            // Onaylanan hesap satıra yazılır (V17): kayıt sonra açılınca not tablosu değişmiş olsa da bu görünür.
            matches.get(i).storeResult(r.grade(), r.yalovaCredit());
            List<IntibakMatchCourse> incoming = matches.get(i).coursesOn(MatchSide.INCOMING);
            for (int j = 0; j < incoming.size(); j++) {
                incoming.get(j).storeConvertedGrade(r.incomingGrades().get(j));
            }
        }
        return new Prepared(info, matches, sourceEntities, scale, result.placement());
    }

    // Bir kayıtta en fazla bu kadar not satırı (harf sistemleri 8-15 satırdır).
    private static final int MAX_SCALE_ROWS = 40;

    /**
     * Öğrencinin not tablosu: her satırda harf ve üst puan zorunlu, puanlar 0-100 arası ve en fazla 2 ondalık
     * (V16 NUMERIC(5,2) ile uyumlu), alt puan üst puandan büyük olamaz, aynı harf iki kez yazılamaz ve puan
     * aralıkları üst üste binemez (iki harf aynı puanı paylaşamaz).
     */
    private static List<IntibakGradeScale> gradeScale(Input in) {
        List<ScaleInput> rows = in.gradeScale() == null ? List.of() : in.gradeScale();
        if (rows.size() > MAX_SCALE_ROWS) {
            throw new BadRequestException("Öğrencinin not tablosuna en fazla " + MAX_SCALE_ROWS + " satır girilebilir.");
        }
        List<IntibakGradeScale> result = new ArrayList<>();
        Set<String> letters = new HashSet<>();
        for (ScaleInput row : rows) {
            String prefix = "Öğrencinin not tablosu " + (result.size() + 1) + ". satır: ";
            String letter = row == null ? null : text(row.letter(), 10, prefix + "harf");
            if (letter == null || row.maxScore() == null) {
                throw new BadRequestException(prefix + "harf ve üst puan girilmeli.");
            }
            checkScaleScore(row.minScore(), prefix + letter + " alt puanı");
            checkScaleScore(row.maxScore(), prefix + letter + " üst puanı");
            if (row.minScore() != null && row.minScore().compareTo(row.maxScore()) > 0) {
                throw new BadRequestException(prefix + letter + " alt puanı üst puandan büyük olamaz.");
            }
            if (!letters.add(letter.toUpperCase(TR))) {
                throw new BadRequestException(prefix + letter + " harfi tabloda iki kez yazılmış.");
            }
            result.add(new IntibakGradeScale(result.size(), letter, row.minScore(), row.maxScore()));
        }
        return result;
    }

    // Kaydın eşleştirme satırları hesaba giren biçimde.
    private static List<MatchCalculator.MatchIn> calcInputs(IntibakRecord r) {
        return r.getMatches().stream()
                .map(m -> new MatchCalculator.MatchIn(m.isCounted(), toCalc(m.getCourses(), MatchSide.INCOMING),
                        toCalc(m.getCourses(), MatchSide.YALOVA)))
                .toList();
    }

    /**
     * Saklanan sonucu (Yalova notu, kredi, not çevirileri, sınıf önerisi) değiştirebilen bilgiler: PT tablosu, öğrencinin
     * not tablosu, geçiş türü, her satırın "sayıldı" işareti, karşı derslerin notu ve kredisi, Yalova derslerinin
     * kredisi. Ders adı, kodu, dili ve içeriği sonucu değiştirmez (sadece uyarı ve önerileri etkiler).
     */
    static List<String> resultInputs(Long gradeTableId, List<MatchCalculator.ScaleRow> scale, Long transferTypeId,
            List<MatchCalculator.MatchIn> ins) {
        List<String> key = new ArrayList<>();
        key.add("PT " + gradeTableId);
        key.add("tür " + transferTypeId);
        for (MatchCalculator.ScaleRow r : scale) {
            key.add("ölçek " + upper(r.letter()) + " " + number(r.min()) + " " + number(r.max()));
        }
        for (MatchCalculator.MatchIn m : ins) {
            key.add("satır " + m.counted());
            for (MatchCalculator.CourseIn c : m.incoming()) {
                key.add("karşı " + upper(c.grade()) + " " + number(c.credit()));
            }
            for (MatchCalculator.CourseIn c : m.yalova()) {
                key.add("yalova " + number(c.credit()));
            }
        }
        return key;
    }

    private static String upper(String text) {
        return text == null ? "" : text.trim().toUpperCase(Locale.forLanguageTag("tr"));
    }

    // 4 ile 4.0 aynı sayı.
    private static String number(BigDecimal value) {
        return value == null ? "" : value.stripTrailingZeros().toPlainString();
    }

    private static List<MatchCalculator.ScaleRow> toCalcScale(List<IntibakGradeScale> scale) {
        return scale.stream()
                .map(r -> new MatchCalculator.ScaleRow(r.getLetter(), r.getMinScore(), r.getMaxScore()))
                .toList();
    }

    // Önizlemede yarım satırlar (harfi ya da üst puanı yok) yok sayılır.
    private static List<MatchCalculator.ScaleRow> lenientScale(Input in) {
        return (in == null || in.gradeScale() == null ? List.<ScaleInput>of() : in.gradeScale()).stream()
                .filter(r -> r != null && r.letter() != null && !r.letter().isBlank() && r.maxScore() != null)
                .map(r -> new MatchCalculator.ScaleRow(r.letter().trim(), r.minScore(), r.maxScore()))
                .toList();
    }

    private static List<SourceCourseInput> sourcesOf(Input in) {
        return in == null || in.sourceCourses() == null ? List.of() : in.sourceCourses();
    }

    /**
     * Öğrencinin ders listesindeki bir satır: ad zorunlu, sayılar 0-999.9, dil boşsa TR. Kimliği verilmiş ve kayıtta
     * bulunan ders yerinde güncellenir (kimliği değişmez); kimliksiz ya da bu kayda ait olmayan kimlik yeni ders olur.
     */
    private static IntibakSourceCourse sourceCourse(int position, SourceCourseInput s, IntibakRecord existing) {
        String prefix = "Öğrencinin ders listesi " + (position + 1) + ". satır: ";
        String name = s == null ? null : text(s.name(), 200, prefix + "ders adı");
        if (name == null) {
            throw new BadRequestException(prefix + "ders adı girilmeli.");
        }
        checkNumber(s.credit(), prefix + name + " kredisi");
        checkNumber(s.ects(), prefix + name + " AKTS'si");
        String code = text(s.code(), 20, prefix + "ders kodu");
        String semester = text(s.semester(), 20, prefix + name + " yarıyılı");
        CourseLanguage language = s.language() == null ? CourseLanguage.TR : s.language();
        String grade = text(s.grade(), 10, prefix + name + " notu");
        boolean dismissed = Boolean.TRUE.equals(s.matchDismissed());
        IntibakSourceCourse old = existing == null || s.id() == null ? null
                : existing.getSourceCourses().stream().filter(c -> s.id().equals(c.getId())).findFirst().orElse(null);
        if (old != null) {
            old.update(position, code, name, semester, s.credit(), s.ects(), language, grade, dismissed);
            return old;
        }
        return new IntibakSourceCourse(position, code, name, semester, s.credit(), s.ects(), language, grade,
                dismissed);
    }

    /**
     * Karşı ders listeden seçildiyse (source dolu) bilgileri listedeki dersten alınır: ekranda listede düzeltilen
     * not ya da kredi eşleştirmeye de yansır. İçerik (topics) eşleştirmenin kendisinden gelir. Sıra numarası listede
     * yoksa null döner.
     */
    private static CourseInput resolve(CourseInput c, List<SourceCourseInput> sources) {
        if (c == null || c.source() == null) {
            return c;
        }
        if (c.source() < 0 || c.source() >= sources.size() || sources.get(c.source()) == null) {
            return null;
        }
        SourceCourseInput s = sources.get(c.source());
        return new CourseInput(s.code(), s.name(), s.credit(), s.ects(), s.language(), s.grade(), c.topics(),
                s.semester(), c.source());
    }

    // Kaydederken listede olmayan bir derse bağlanmış karşı ders hata verir (önizlemede ise sessizce atlanır).
    private static CourseInput resolveStrict(CourseInput c, List<SourceCourseInput> sources, String prefix) {
        CourseInput resolved = resolve(c, sources);
        if (resolved == null) {
            throw new BadRequestException(prefix + "karşı ders öğrencinin ders listesinde bulunamadı.");
        }
        return resolved;
    }

    /** En eski kayıt tarihi: daha öncesi geçerli bir intibak kaydı olamaz. */
    static final LocalDate MIN_REGISTRATION_DATE = LocalDate.of(2010, 1, 1);

    /**
     * Formdaki bütün alanlar zorunlu: TC (resmi algoritmayla), ad-soyad, geçiş türü, üniversite, fakülte / bölüm ve
     * kayıt tarihi (2010'dan eski olamaz). Metinler kırpılır, boş metin = değer yok.
     */
    /**
     * Formdaki tür (seçilmemişse boş; validate "Geçiş türü seçilmeli" der). Pasif tür yeni kayıtta ya da türü
     * değiştirilen kayıtta seçilemez; zaten o türdeki kayıt değiştirilirken türü kalır.
     */
    private TransferType transferTypeOf(Input in, IntibakRecord existing) {
        if (in == null || in.transferTypeId() == null) {
            return null;
        }
        TransferType type = transferTypes.findById(in.transferTypeId())
                .orElseThrow(() -> new BadRequestException("Geçiş türü bulunamadı."));
        boolean unchanged = existing != null && type.getId().equals(existing.getTransferType().getId());
        if (!type.isActive() && !unchanged) {
            throw new BadRequestException("\"" + type.getName() + "\" kayıt türü pasif; başka bir tür seçin.");
        }
        return type;
    }

    static IntibakRecord.StudentInfo validate(Input in, TransferType transferType) {
        if (in == null) {
            throw new BadRequestException("Kayıt bilgileri gelmedi.");
        }
        String tc = in.tcNo() == null ? "" : in.tcNo().replace(" ", "");
        if (!TcNo.isValid(tc)) {
            throw new BadRequestException("TC Kimlik No geçersiz (11 hane, resmi kontrol hanesi tutmalı).");
        }
        String fullName = text(in.fullName(), 200, "Ad-soyad");
        if (fullName == null) {
            throw new BadRequestException("Ad-soyad girilmeli.");
        }
        if (transferType == null) {
            throw new BadRequestException("Geçiş türü seçilmeli.");
        }
        String university = text(in.university(), 200, "Geldiği üniversite");
        if (university == null) {
            throw new BadRequestException("Geldiği üniversite girilmeli.");
        }
        String facultyDepartment = text(in.facultyDepartment(), 300, "Fakülte / bölüm");
        if (facultyDepartment == null) {
            throw new BadRequestException("Fakülte / bölüm girilmeli.");
        }
        if (in.registrationDate() == null) {
            throw new BadRequestException("Kayıt tarihi girilmeli.");
        }
        if (in.registrationDate().isBefore(MIN_REGISTRATION_DATE)) {
            throw new BadRequestException("Kayıt tarihi 2010'dan eski olamaz.");
        }
        return new IntibakRecord.StudentInfo(tc, fullName, transferType, university, facultyDepartment,
                in.registrationDate(), prepOf(in), departmentOf(in));
    }

    // Hazırlık ve bölüm dili seçilmemişse "Bilinmiyor" sayılır (kural 2b: o zaman bilgi istenir).
    private static PrepStatus prepOf(Input in) {
        return in == null || in.prepStatus() == null ? PrepStatus.UNKNOWN : in.prepStatus();
    }

    private static DepartmentLanguage departmentOf(Input in) {
        return in == null || in.departmentLanguage() == null ? DepartmentLanguage.UNKNOWN : in.departmentLanguage();
    }

    // Kaydedilecek ders: ad zorunlu, sayılar 0-999.9 ve en fazla 1 ondalık, dil boşsa TR.
    private static IntibakMatchCourse course(int position, MatchSide side, CourseInput c, String prefix) {
        String name = text(c.name(), 200, prefix + "ders adı");
        if (name == null) {
            throw new BadRequestException(prefix + (side == MatchSide.INCOMING ? "karşı kurum" : "Yalova")
                    + " dersinin adı girilmeli.");
        }
        checkNumber(c.credit(), prefix + name + " kredisi");
        checkNumber(c.ects(), prefix + name + " AKTS'si");
        String grade = side == MatchSide.INCOMING ? text(c.grade(), 10, prefix + name + " notu") : null;
        IntibakMatchCourse course = new IntibakMatchCourse(position, side, text(c.code(), 20, prefix + "ders kodu"),
                name, c.credit(), c.ects(), c.language() == null ? CourseLanguage.TR : c.language(), grade);
        List<MatchCalculator.Topic> topics = topics(c, side);
        if (topics.size() > MAX_TOPICS) {
            throw new BadRequestException(prefix + name + ": en fazla " + MAX_TOPICS + " konu girilebilir.");
        }
        List<IntibakMatchTopic> entities = new ArrayList<>();
        for (MatchCalculator.Topic t : topics) {
            if (t.text().length() > MAX_TOPIC_LENGTH) {
                throw new BadRequestException(prefix + name + ": bir konu en fazla " + MAX_TOPIC_LENGTH
                        + " karakter olabilir.");
            }
            entities.add(new IntibakMatchTopic(entities.size(), t.text(), t.covered()));
        }
        course.replaceTopics(entities);
        return course;
    }

    /**
     * Formdan gelen konular: metinler kırpılır, boş satırlar atlanır. "Karşılanıyor" işareti sadece Yalova
     * konularında anlamlıdır (karşı dersin konusunda her zaman false).
     */
    private static List<MatchCalculator.Topic> topics(CourseInput c, MatchSide side) {
        return (c.topics() == null ? List.<TopicInput>of() : c.topics()).stream()
                .filter(t -> t != null && t.text() != null && !t.text().isBlank())
                .map(t -> new MatchCalculator.Topic(t.text().trim(),
                        side == MatchSide.YALOVA && Boolean.TRUE.equals(t.covered())))
                .toList();
    }

    /**
     * Komisyonun sınıf/dönem kararı: ikisi de boş (sistemin önerisi) ya da ikisi birlikte; sınıf 1-4 ve dönem o
     * sınıfın iki döneminden biri (2. sınıf: 3 ya da 4). Veritabanındaki CHECK kuralıyla aynı; burada anlaşılır bir
     * mesaj vermek için tekrar kontrol edilir.
     */
    static final String PLACEMENT_MESSAGE = "Sınıf/dönem kararı 1. sınıf 1. dönem, 2. sınıf 3. dönem ya da 3. sınıf"
            + " 5. dönem olmalı.";

    /** Komisyonun sınıf kararı: boş (sistemin önerisi) ya da formdaki üç seçenekten biri; 4. sınıf yok. */
    static void checkPlacement(Integer classLevel, Integer semester) {
        if (classLevel == null && semester == null) {
            return;
        }
        if (!TransferTypeService.isClassChoice(classLevel, semester)) {
            throw new BadRequestException(PLACEMENT_MESSAGE);
        }
    }

    private static void checkNumber(BigDecimal value, String field) {
        if (value != null && (value.signum() < 0 || value.compareTo(MAX_NUMBER) > 0
                || value.stripTrailingZeros().scale() > 1)) {
            throw new BadRequestException(field + " 0 ile 999.9 arasında, virgülden sonra en fazla 1 haneli olmalı.");
        }
    }

    private static void checkScaleScore(BigDecimal value, String field) {
        if (value != null && (value.signum() < 0 || value.compareTo(MAX_SCALE_SCORE) > 0
                || value.stripTrailingZeros().scale() > 2)) {
            throw new BadRequestException(field + " 0 ile 100 arasında, virgülden sonra en fazla 2 haneli olmalı.");
        }
    }

    // Önizlemede yarım satırlar hata vermez: adı boş dersler ve listede bulunamayan karşı dersler yok sayılır.
    private static Lenient lenient(MatchInput m, List<SourceCourseInput> sources) {
        List<CourseInput> incoming = named((m.incoming() == null ? List.<CourseInput>of() : m.incoming()).stream()
                .map(c -> resolve(c, sources)).toList());
        List<CourseInput> yalova = named(m.yalova());
        return new Lenient(new MatchCalculator.MatchIn(Boolean.TRUE.equals(m.counted()),
                toCalcInputs(incoming, MatchSide.INCOMING), toCalcInputs(yalova, MatchSide.YALOVA)),
                incoming.stream().map(c -> new Link(c.source(), c.semester())).toList(),
                yalova.stream().map(c -> new Link(null, c.semester(), c.theoryHours(), c.practiceHours())).toList());
    }

    private static List<CourseInput> named(List<CourseInput> courses) {
        return (courses == null ? List.<CourseInput>of() : courses).stream()
                .filter(c -> c != null && c.name() != null && !c.name().isBlank())
                .toList();
    }

    private static List<MatchCalculator.CourseIn> toCalcInputs(List<CourseInput> courses, MatchSide side) {
        return courses.stream()
                .map(c -> new MatchCalculator.CourseIn(c.code(), c.name().trim(), c.credit(), c.ects(),
                        c.language() == null ? CourseLanguage.TR : c.language(), c.grade(), topics(c, side)))
                .toList();
    }

    private static List<MatchCalculator.CourseIn> toCalc(List<IntibakMatchCourse> courses, MatchSide side) {
        return courses.stream().filter(c -> c.getSide() == side)
                .map(c -> new MatchCalculator.CourseIn(c.getCode(), c.getName(), c.getCredit(), c.getEcts(),
                        c.getLanguage(), c.getGrade(), c.getTopics().stream()
                                .map(t -> new MatchCalculator.Topic(t.getText(), t.isCovered())).toList()))
                .toList();
    }

    private List<GradeTableRow> rowsOf(Long gradeTableId) {
        return gradeTableId == null ? null
                : gradeTables.findById(gradeTableId).map(GradeTable::getRows).orElse(null);
    }

    // Hesap sonucunu ekrana gidecek biçime çevirir (her karşı dersin yanına Yalova karşılığı eklenir).
    // incomingLinks / yalovaLinks: her satırın iki tarafındaki ek bilgiler (ins ile aynı sırada).
    private static Evaluation evaluation(List<MatchCalculator.MatchIn> ins, List<List<Link>> incomingLinks,
            List<List<Link>> yalovaLinks, List<GradeTableRow> rows, List<MatchCalculator.ScaleRow> scale,
            TransferType transferType) {
        MatchCalculator.Evaluation result = MatchCalculator.evaluate(ins, rows, scale, transferType);
        List<MatchView> views = new ArrayList<>();
        for (int i = 0; i < ins.size(); i++) {
            MatchCalculator.MatchIn in = ins.get(i);
            MatchCalculator.MatchResult r = result.matches().get(i);
            List<CourseView> incoming = new ArrayList<>();
            for (int j = 0; j < in.incoming().size(); j++) {
                incoming.add(view(in.incoming().get(j), r.incomingGrades().get(j), incomingLinks.get(i).get(j)));
            }
            List<CourseView> yalova = new ArrayList<>();
            for (int j = 0; j < in.yalova().size(); j++) {
                yalova.add(view(in.yalova().get(j), null, yalovaLinks.get(i).get(j)));
            }
            views.add(new MatchView(in.counted(), incoming, yalova, r.grade(), r.yalovaCredit(), r.problems(),
                    r.warnings(), r.suggestCounted(), r.basis(), r.basis() == null ? null : r.basis().label(),
                    r.contentPercent(), r.creditWarning()));
        }
        return new Evaluation(views, result.placement());
    }

    private static CourseView view(MatchCalculator.CourseIn c, YalovaGrade converted, Link link) {
        return new CourseView(c.code(), c.name(), c.credit(), c.ects(), c.language(), c.grade(), converted,
                c.topics().stream().map(t -> new TopicView(t.text(), t.covered())).toList(), link.source(),
                link.semester(), link.theoryHours(), link.practiceHours());
    }

    private static String text(String value, int max, String field) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String trimmed = value.trim();
        if (trimmed.length() > max) {
            throw new BadRequestException(field + " en fazla " + max + " karakter olabilir.");
        }
        return trimmed;
    }

    /** Kayıt ekran açıldıktan sonra değişmiş: kimin değiştirdiği (biliniyorsa) ve ne yapılacağı. */
    static String changedMessage(IntibakRecord record) {
        String who = record.getUpdatedByName() == null ? "başka biri" : record.getUpdatedByName();
        return "Bu kayıt siz açtıktan sonra " + who + " tarafından değiştirildi. Değişiklikleriniz kaydedilmedi:"
                + " sayfayı yenileyip kaydın son halini görün, sonra değişikliklerinizi yeniden yapın.";
    }

    private IntibakRecord find(long id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Kayıt bulunamadı."));
    }

    private static ListItem toListItem(IntibakRecord r) {
        return new ListItem(r.getId(), TcNo.mask(r.getTcNo()), r.getFullName(), r.getTransferType().getId(),
                r.getTransferType().getName(), r.getUniversity(), r.getCreatedByName(), r.getCreatedAt(),
                r.getUpdatedByName(), r.getUpdatedAt(), r.getStatus(), r.getStatus().label());
    }

    private Detail toDetail(IntibakRecord r) {
        List<MatchCalculator.MatchIn> ins = calcInputs(r);
        List<List<Link>> incomingLinks = r.getMatches().stream()
                .map(m -> m.coursesOn(MatchSide.INCOMING).stream()
                        .map(c -> new Link(indexOf(r.getSourceCourses(), c.getSourceCourse()), c.getSemester()))
                        .toList())
                .toList();
        List<List<Link>> yalovaLinks = r.getMatches().stream()
                .map(m -> m.coursesOn(MatchSide.YALOVA).stream()
                        .map(c -> new Link(null, c.getSemester(), c.getTheoryHours(), c.getPracticeHours()))
                        .toList())
                .toList();
        // Şu anki tablo ve kurallarla hesap: uyarılar ve öneriler buradan gelir.
        Evaluation live = evaluation(ins, incomingLinks, yalovaLinks, rowsOf(r.getGradeTableId()),
                toCalcScale(r.getGradeScale()), r.getTransferType());
        // Notlar, krediler ve yerleşim önerisi kaydetme anında saklanan değerlerdir (V17'den önceki kayıtta yoktur).
        Evaluation evaluation = stored(r, live);
        List<SourceCourseView> sources = r.getSourceCourses().stream()
                .map(s -> new SourceCourseView(s.getCode(), s.getName(), s.getSemester(), s.getCredit(), s.getEcts(),
                        s.getLanguage(), s.getGrade(), s.getId(), s.isMatchDismissed()))
                .toList();
        return new Detail(r.getId(), r.getTcNo(), r.getFullName(), r.getTransferType().getId(),
                r.getTransferType().getName(),
                r.getUniversity(), r.getFacultyDepartment(), r.getRegistrationDate(), r.getPrepStatus(),
                r.getDepartmentLanguage(), r.getStatus(),
                r.getStatus().label(), r.getCreatedByName(), r.getCreatedAt(), r.getUpdatedByName(),
                r.getUpdatedAt(), r.getGradeTableId(), r.getPlanId(), evaluation, r.getPlacementClassLevel(),
                r.getPlacementSemester(), sources, r.getAcademicStartYear(),
                ActiveYearService.label(r.getAcademicStartYear()), r.getGradeScale().stream()
                        .map(g -> new ScaleView(g.getLetter(), g.getMinScore(), g.getMaxScore())).toList(),
                !sameResult(evaluation, live), r.isLocked(), r.getUnlocks().stream()
                        .map(u -> new UnlockView(u.getUnlockedByName(), u.getUnlockedAt())).toList(),
                r.getVersion());
    }

    /**
     * Saklanan sonuç (V17): canlı hesabın notu, kredisi, not çevirileri ve yerleşim önerisi kayıttakilerle değiştirilir;
     * uyarılar canlı kalır. Kayıt V17'den önce kaydedildiyse saklanmış sonuç yoktur, canlı hesap olduğu gibi döner.
     */
    private static Evaluation stored(IntibakRecord r, Evaluation live) {
        MatchCalculator.Placement placement = r.getStoredPlacement();
        if (placement == null) {
            return live;
        }
        List<MatchView> views = new ArrayList<>();
        for (int i = 0; i < live.matches().size(); i++) {
            MatchView v = live.matches().get(i);
            IntibakMatch m = r.getMatches().get(i);
            List<IntibakMatchCourse> courses = m.coursesOn(MatchSide.INCOMING);
            List<CourseView> incoming = new ArrayList<>();
            for (int j = 0; j < v.incoming().size(); j++) {
                CourseView c = v.incoming().get(j);
                incoming.add(new CourseView(c.code(), c.name(), c.credit(), c.ects(), c.language(), c.grade(),
                        courses.get(j).getConvertedGrade(), c.topics(), c.source(), c.semester()));
            }
            views.add(new MatchView(v.counted(), incoming, v.yalova(), m.getYalovaGrade(), m.getYalovaCredit(),
                    v.problems(), v.warnings(), v.suggestCounted(), v.basis(), v.basisLabel(), v.contentPercent(),
                    v.creditWarning()));
        }
        return new Evaluation(views, placement);
    }

    // Saklanan ve canlı hesap aynı mı: satır notları, krediler, not çevirileri, sayılan kredi, sınıf ve dönem.
    // Krediler compareTo ile karşılaştırılır (4.0 ile 4 aynı sayı).
    private static boolean sameResult(Evaluation a, Evaluation b) {
        if (!sameNumber(a.placement().countedCredit(), b.placement().countedCredit())
                || a.placement().classLevel() != b.placement().classLevel()
                || a.placement().semester() != b.placement().semester()) {
            return false;
        }
        for (int i = 0; i < a.matches().size(); i++) {
            MatchView x = a.matches().get(i);
            MatchView y = b.matches().get(i);
            if (x.grade() != y.grade() || !sameNumber(x.yalovaCredit(), y.yalovaCredit())) {
                return false;
            }
            for (int j = 0; j < x.incoming().size(); j++) {
                if (x.incoming().get(j).convertedGrade() != y.incoming().get(j).convertedGrade()) {
                    return false;
                }
            }
        }
        return true;
    }

    /**
     * Bağlı dersin listedeki sırası (ekran bağlantıyı bu sırayla kurar); bağlı değilse ya da ders listeden silindiyse
     * null. Kimlikle karşılaştırılır: veritabanından okunan bağlantı, listedeki nesnenin vekili (proxy) olabilir.
     */
    private static Integer indexOf(List<IntibakSourceCourse> list, IntibakSourceCourse course) {
        if (course == null) {
            return null;
        }
        for (int i = 0; i < list.size(); i++) {
            IntibakSourceCourse s = list.get(i);
            if (s == course || (course.getId() != null && course.getId().equals(s.getId()))) {
                return i;
            }
        }
        return null;
    }

    private static boolean sameNumber(BigDecimal a, BigDecimal b) {
        return a == null ? b == null : b != null && a.compareTo(b) == 0;
    }
}
