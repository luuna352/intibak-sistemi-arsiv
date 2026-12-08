package tr.edu.yalova.intibak.record;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import tr.edu.yalova.intibak.common.BadRequestException;
import tr.edu.yalova.intibak.common.NotFoundException;
import tr.edu.yalova.intibak.curriculum.CurriculumPlan;
import tr.edu.yalova.intibak.curriculum.CurriculumPlanRepository;
import tr.edu.yalova.intibak.curriculum.PlanCourse;
import tr.edu.yalova.intibak.export.WordFormExporter;
import tr.edu.yalova.intibak.user.AppUser;
import tr.edu.yalova.intibak.user.AppUserRepository;
import tr.edu.yalova.intibak.user.Role;

/**
 * "Word'e aktar": kaydın kaydedilmiş halinden resmi intibak formunu (.docx) üretir ve kaydı "Word'e aktarıldı"
 * durumuna geçirir. Kararlar: docs/word-cikti/sablon-rehberi.md bölüm 6 (sadece sayılan dersler, çoğa-bir'de Yalova
 * hücreleri birleşik, imzada o anki görünen adlar).
 */
@Service
public class RecordWordService {

    static final String TEMPLATE = "templates/intibak-sablon.docx";
    private static final Locale TR = Locale.forLanguageTag("tr");
    private static final Pattern LEADING_NUMBER = Pattern.compile("^\\s*(\\d{1,2})");
    // Şablondaki örnek tarih biçimi: 11/08/2017.
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final RecordService records;
    private final IntibakRecordRepository repository;
    private final CurriculumPlanRepository plans;
    private final AppUserRepository users;
    // V18: her çıktı arşive yazılır (imzaya giden form sonradan aynen indirilebilsin).
    private final IntibakExportRepository exports;
    private final Clock clock;

    public RecordWordService(RecordService records, IntibakRecordRepository repository,
            CurriculumPlanRepository plans, AppUserRepository users, IntibakExportRepository exports, Clock clock) {
        this.records = records;
        this.repository = repository;
        this.plans = plans;
        this.users = users;
        this.exports = exports;
        this.clock = clock;
    }

    /** İndirilecek dosya: adı ve içeriği. */
    public record Export(String fileName, byte[] data) {
    }

    /**
     * Formu üretir ve kaydı "Word'e aktarıldı" yapar. İptal edilmiş kayıt aktarılmaz. Kayıt sonradan değiştirilirse
     * "Değiştiriliyor" durumuna döner ve yeniden aktarılması gerekir (IntibakRecord.update).
     */
    @Transactional
    public Export export(long id, String actorName) {
        // Satır kilitlenir: aynı anda ikinci bir çıktı istenirse bu bitene kadar bekler, sürüm numarası çakışmaz.
        IntibakRecord record = repository.findByIdForUpdate(id)
                .orElseThrow(() -> new NotFoundException("Kayıt bulunamadı."));
        if (record.isCancelled()) {
            throw new BadRequestException("İptal edilmiş kayıt Word'e aktarılamaz. Önce iptali geri alın.");
        }
        RecordService.Detail detail = records.get(id);
        byte[] data;
        try (InputStream template = new ClassPathResource(TEMPLATE).getInputStream()) {
            data = WordFormExporter.fill(template, fields(detail), blocks(detail));
        } catch (IOException e) {
            throw new UncheckedIOException("Word şablonu okunamadı", e);
        }
        Instant now = Instant.now(clock);
        record.markExported(actorName, now);
        String fileName = exportFileName(detail.fullName());
        // Dosya arşive yeni sürüm olarak eklenir; önceki çıktılar silinmez.
        exports.save(new IntibakExport(id, exports.maxVersion(id) + 1, fileName, data, actorName, now));
        return new Export(fileName, data);
    }

    /** Kaydın Word çıktıları (dosyasız özet, en yenisi üstte). */
    @Transactional(readOnly = true)
    public List<ExportSummary> exports(long id) {
        if (!repository.existsById(id)) {
            throw new NotFoundException("Kayıt bulunamadı.");
        }
        return exports.summaries(id);
    }

    /** Arşivdeki bir çıktının kendisi (indirme). Çıktı bu kayda ait değilse bulunamadı denir. */
    @Transactional(readOnly = true)
    public IntibakExport exportFile(long id, long exportId) {
        return exports.findByIdAndRecordId(exportId, id)
                .orElseThrow(() -> new NotFoundException("Word çıktısı bulunamadı."));
    }

    /**
     * Arşivdeki bir Word çıktısını siler. İptal edilmiş ya da Word kilidindeki kayıttan silinmez (önce "Düzenlemeyi
     * Aç" ya da iptali geri alma gerekir). Çıktı bu kayda ait değilse bulunamadı denir.
     */
    @Transactional
    public void deleteExport(long recordId, long exportId) {
        // Satır kilitlenir: eşzamanlı export() ve deleteExport() çağrıları sırayla işlenir.
        IntibakRecord record = repository.findByIdForUpdate(recordId)
                .orElseThrow(() -> new NotFoundException("Kayıt bulunamadı."));
        if (record.isCancelled()) {
            throw new BadRequestException("İptal edilmiş kaydın Word çıktısı silinemez. Önce iptali geri alın.");
        }
        if (record.isLocked()) {
            throw new BadRequestException(RecordService.LOCKED_MESSAGE);
        }
        IntibakExport export = exports.findByIdAndRecordId(exportId, recordId)
                .orElseThrow(() -> new NotFoundException("Word çıktısı bulunamadı."));
        exports.delete(export);
    }

    /** Üst bilgi, karşı kurum başlığı ve imza adları (etiket → değer). */
    Map<String, String> fields(RecordService.Detail d) {
        Map<String, String> f = new HashMap<>();
        // Şablondaki yazım: "2022 - 2023 EĞİTİM - öğretim yılı".
        f.put("aktifYil", d.academicStartYear() + " - " + (d.academicStartYear() + 1));
        f.put("adSoyad", d.fullName());
        f.put("tcNo", d.tcNo());
        f.put("yerlesilenSinif", classLevel(d) + ". SINIF");
        // Kaydın türü (Ayarlar > Kayıt Türleri'ndeki adı), şablondaki diğer üst bilgiler gibi büyük harfle.
        f.put("kayitTuru", d.transferTypeLabel().toUpperCase(TR));
        f.put("oncekiKayitTarihi", d.registrationDate() == null ? "" : d.registrationDate().format(DATE));
        f.put("gelinenKurum", institution(d.university(), d.facultyDepartment()));
        // İmzalar: Word'e aktarıldığı andaki görünen adlar (unvanıyla). Üye sonradan değişse de bu dosya değişmez.
        f.put("baskanAd", displayName(Role.KOMISYON_BASKANI));
        f.put("uye1Ad", displayName(Role.UYE_1));
        f.put("uye2Ad", displayName(Role.UYE_2));
        return f;
    }

    // Komisyonun kararı varsa o, yoksa sistemin önerisi (formda görünen sınıf).
    private static int classLevel(RecordService.Detail d) {
        return d.placementClassLevel() != null ? d.placementClassLevel()
                : d.evaluation().placement().classLevel();
    }

    /**
     * Sol başlık: üniversite + fakülte/bölüm + " BÖLÜMÜ", sağdaki Yalova başlığı gibi büyük harfle. Bölüm adı zaten
     * "BÖLÜMÜ" ile bitiyorsa tekrar eklenmez; bölüm girilmemişse sadece üniversite yazılır.
     */
    static String institution(String university, String facultyDepartment) {
        String text = Stream.of(university, facultyDepartment)
                .filter(s -> s != null && !s.isBlank())
                .map(String::trim)
                .collect(Collectors.joining(" "))
                .toUpperCase(TR);
        boolean hasDepartment = facultyDepartment != null && !facultyDepartment.isBlank();
        return hasDepartment && !text.endsWith("BÖLÜMÜ") ? text + " BÖLÜMÜ" : text;
    }

    private String displayName(Role role) {
        return users.findByRole(role).map(AppUser::getDisplayName).orElse("");
    }

    /**
     * Ders tablosu: sadece komisyonun "sayıldı" dediği satırlar. Solda karşı kurumun dersleri (kendi notuyla), sağda
     * Yalova dersleri (satırın Yalova notuyla). Yalova dersinin yarıyılı ve T / U+L saatleri kaydetme anında kayda
     * kopyalanır (V27); yalnızca üç alanın tamamı boş olan eski (V27 öncesi) satırlarda kayıttaki plandan tamamlanır.
     * Satırlar komisyonun okuyacağı sırada, Yalova yarıyılına göre (1, 2, 3 …) yazılır; yarıyılı olmayan satırlar
     * (ör. yarıyılsız seçmeli havuz dersi) sona gelir. Aynı yarıyıldakiler kayıttaki sırayı korur.
     */
    List<WordFormExporter.Block> blocks(RecordService.Detail d) {
        boolean needsPlanFallback = d.evaluation().matches().stream()
                .filter(RecordService.MatchView::counted)
                .flatMap(m -> m.yalova().stream())
                .anyMatch(RecordWordService::isLegacyUnsnapshotted);
        PlanCourseIndex planIndex = PlanCourseIndex.empty();
        if (needsPlanFallback) {
            PlanCourseIndex own = PlanCourseIndex.of(Optional.ofNullable(d.planId())
                    .flatMap(plans::findById)
                    .map(CurriculumPlan::getCourses)
                    .orElse(List.of()));
            planIndex = PlanCourseIndex.withOtherPlans(own, plans, d.planId());
        }

        List<WordFormExporter.Block> blocks = new ArrayList<>();
        for (RecordService.MatchView m : d.evaluation().matches()) {
            if (!m.counted()) {
                continue;
            }
            List<Map<String, String>> left = m.incoming().stream().map(RecordWordService::incoming).toList();
            String grade = m.grade() == null ? "" : m.grade().name();
            PlanCourseIndex index = planIndex;
            List<Map<String, String>> right = m.yalova().stream()
                    .map(c -> yalova(c, grade, isLegacyUnsnapshotted(c) ? index.find(c.code(), c.name(), c.credit(), c.ects()) : null))
                    .toList();
            blocks.add(new WordFormExporter.Block(left, right));
        }
        blocks.sort(Comparator.comparingInt(RecordWordService::semesterOrder));
        return blocks;
    }

    /** Satırın Yalova derslerindeki en küçük yarıyıl; yarıyıl yoksa en sona. "5-6" gibi yazılarda ilk sayı alınır. */
    private static int semesterOrder(WordFormExporter.Block block) {
        int min = Integer.MAX_VALUE;
        for (Map<String, String> course : block.right()) {
            Matcher m = LEADING_NUMBER.matcher(course.getOrDefault("y_yariyil", ""));
            if (m.find()) {
                min = Math.min(min, Integer.parseInt(m.group(1)));
            }
        }
        return min;
    }

    private static boolean isLegacyUnsnapshotted(RecordService.CourseView c) {
        return c.semester() == null && c.theoryHours() == null && c.practiceHours() == null;
    }

    private static Map<String, String> incoming(RecordService.CourseView c) {
        Map<String, String> m = new HashMap<>();
        m.put("s_kod", orEmpty(c.code()));
        m.put("s_yariyil", orEmpty(c.semester()));
        m.put("s_ad", c.name());
        m.put("s_kredi", number(c.credit()));
        m.put("s_akts", number(c.ects()));
        m.put("s_not", orEmpty(c.grade()));
        return m;
    }

    private static Map<String, String> yalova(RecordService.CourseView c, String grade, PlanCourse plan) {
        String semester = c.semester() != null ? c.semester()
                : (plan == null || plan.getSemester() == null ? "" : String.valueOf(plan.getSemester()));
        BigDecimal theoryHours = c.theoryHours() != null ? c.theoryHours()
                : (plan == null ? null : plan.getTheoryHours());
        BigDecimal practiceHours = c.practiceHours() != null ? c.practiceHours()
                : (plan == null ? null : plan.getPracticeHours());
        Map<String, String> m = new HashMap<>();
        m.put("y_kod", orEmpty(c.code()));
        m.put("y_yariyil", semester);
        m.put("y_ad", c.name());
        m.put("y_t", number(theoryHours));
        m.put("y_u", number(practiceHours));
        m.put("y_kredi", number(c.credit()));
        m.put("y_akts", number(c.ects()));
        m.put("y_not", grade);
        return m;
    }

    /** Başlık enjeksiyonunu önlemek için öğrenci adındaki satır sonu ve kontrol karakterleri temizlenir. */
    static String exportFileName(String fullName) {
        String clean = fullName == null ? "" : fullName.replaceAll("[\\r\\n\\p{Cntrl}]+", " ").replaceAll(" {2,}", " ").trim();
        return clean.isEmpty() ? "Intibak.docx" : "Intibak - " + clean + ".docx";
    }

    private static String orEmpty(String text) {
        return text == null ? "" : text;
    }

    // 4.0 → "4", 2.5 → "2,5" (Türkçe yazımda ondalık ayırıcı virgül).
    static String number(BigDecimal value) {
        return value == null ? "" : value.stripTrailingZeros().toPlainString().replace('.', ',');
    }
}
