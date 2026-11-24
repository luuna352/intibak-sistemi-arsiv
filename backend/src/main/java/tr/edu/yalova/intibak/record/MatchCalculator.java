package tr.edu.yalova.intibak.record;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

import tr.edu.yalova.intibak.curriculum.CourseLanguage;
import tr.edu.yalova.intibak.grade.GradeTableRow;
import tr.edu.yalova.intibak.grade.YalovaGrade;

/**
 * İntibak formunun hesapları (veritabanına dokunmaz, sadece hesaplar; bu yüzden kolay test edilir):
 * 1) Karşı kurum notunu seçilen PT tablosuyla Yalova harf notuna çevirir. Kayıtta öğrencinin üniversitesinin not
 *    tablosu varsa önce harf o tablodaki aralığın üst puanına çevrilir, puan PT tablosundan geçer (iki adım).
 * 2) Bir satırda birden çok karşı ders varsa (çoğa-bir) notları kredi ağırlıklı birleştirir.
 * 3) Satırın sorunlarını iki gruba ayırır: eksik bilgi (problems: hesap yapılamaz, satır sayılamaz) ve kural
 *    önerisi (warnings: kurala göre "sayılmaz" önerilir ama komisyon yine de sayabilir; kural 8).
 * 4) Sayılan satırların Yalova kredisini toplar ve sınıf/dönemi bulur.
 * "Öğrenci lehine en yüksek karşılık" kuralı iki yerde uygulanır: puan iki aralığın arasında kalırsa üstteki aralık,
 * birleşik notun ortalaması iki harfin arasında kalırsa üstteki harf seçilir (komisyonca doğrulanacak).
 */
final class MatchCalculator {

    private static final Locale TR = Locale.forLanguageTag("tr");
    // Bu notlarla ders muaf sayılmaz (başarısız / devamsız).
    private static final Set<YalovaGrade> FAILING = Set.of(YalovaGrade.FD, YalovaGrade.FF, YalovaGrade.DZ);
    // Kural 3: adında bunlardan biri geçen Yalova dersi Türk Dili / tarih dersidir (doğrudan kabul).
    private static final List<String> COMMON_COURSE_WORDS = List.of("türk dili", "atatürk", "inkılap", "inkilap");
    // Ad karşılaştırmasında sondaki Roma rakamı sayıya çevrilir ("Fizik II" = "Fizik 2"). Türkçe küçük harfte
    // "I" -> "ı" olduğu için iki yazım da var.
    private static final Map<String, String> ROMAN = Map.of(
            "i", "1", "ı", "1", "ii", "2", "ıı", "2", "iii", "3", "ııı", "3", "iv", "4", "ıv", "4");
    // Sınıf eşikleri (sayılan toplam kredi): < 30 -> 1. sınıf, 30-60 -> 2. sınıf, > 60 -> 3. sınıf.
    static final BigDecimal SECOND_CLASS_FROM = new BigDecimal("30");
    static final BigDecimal THIRD_CLASS_ABOVE = new BigDecimal("60");
    // Kural 5b uyarısı (ekranda dersin yanındaki kırmızı ünlemle aynı metin).
    static final String NO_CONTENT_NO_NAME = "içeriği yok, isim benzerliği yok";

    private MatchCalculator() {
    }

    /**
     * Hesaba giren ders (karşı kurum ya da Yalova). Yalova dersinde grade boştur. topics: dersin içeriği, konu konu
     * (kural 5); covered sadece Yalova konularında anlamlıdır.
     */
    record CourseIn(String code, String name, BigDecimal credit, BigDecimal ects, CourseLanguage language,
            String grade, List<Topic> topics) {

        /** İçeriği girilmemiş ders (testlerde ve içerik gerekmeyen yerlerde kısa yol). */
        CourseIn(String code, String name, BigDecimal credit, BigDecimal ects, CourseLanguage language,
                String grade) {
            this(code, name, credit, ects, language, grade, List.of());
        }
    }

    /** Dersin bir konusu; covered = komisyon "bu Yalova konusu karşı derste karşılanıyor" dedi. */
    record Topic(String text, boolean covered) {
    }

    record MatchIn(boolean counted, List<CourseIn> incoming, List<CourseIn> yalova) {
    }

    /** Öğrencinin üniversitesinin not tablosundaki bir satır: harf ve puan aralığı (ör. BB 73-80). */
    record ScaleRow(String letter, BigDecimal min, BigDecimal max) {
    }

    /**
     * Bir satırın sonucu: her karşı dersin Yalova karşılığı (çevrilemediyse null), satırın birleşik notu,
     * satırdaki Yalova derslerinin kredi toplamı, eksik bilgiler (problems: satır sayılamaz) ve kural önerileri
     * (warnings: sistem "sayılmaz" önerir, karar komisyonun).
     */
    record MatchResult(List<YalovaGrade> incomingGrades, YalovaGrade grade, BigDecimal yalovaCredit,
            List<String> problems, List<String> warnings, MatchBasis basis, Integer contentPercent) {

        /** Sistemin önerisi: eksik bilgi ve kural uyarısı yoksa "sayılsın". */
        boolean suggestCounted() {
            return problems.isEmpty() && warnings.isEmpty();
        }
    }

    /** Yerleşim: sayılan toplam kredi, sınıf (1-3), dönem (1, 3, 5) ve gerekçe metni. */
    record Placement(BigDecimal countedCredit, int classLevel, int semester, String reason) {
    }

    record Evaluation(List<MatchResult> matches, Placement placement) {
    }

    /**
     * rows: seçilen PT tablosunun satırları; tablo seçilmediyse null. prep ve department: öğrencinin İngilizce
     * hazırlık durumu ve geldiği bölümün dili (kural 2b).
     */
    static Evaluation evaluate(List<MatchIn> matches, List<GradeTableRow> rows, TransferType transferType,
            PrepStatus prep, DepartmentLanguage department) {
        return evaluate(matches, rows, List.of(), transferType, prep, department);
    }

    /** scale: öğrencinin üniversitesinin not tablosu (boşsa not doğrudan PT tablosunda aranır). */
    static Evaluation evaluate(List<MatchIn> matches, List<GradeTableRow> rows, List<ScaleRow> scale,
            TransferType transferType, PrepStatus prep, DepartmentLanguage department) {
        List<MatchResult> results = new ArrayList<>();
        BigDecimal countedCredit = BigDecimal.ZERO;
        for (MatchIn match : matches) {
            MatchResult result = evaluate(match, rows, scale, prep, department);
            results.add(result);
            // Eksik bilgili satır "sayıldı" işaretli olsa bile toplama girmez (kaydetmede de engellenir). Kural
            // uyarısı olan satır ise komisyon "sayıldı" dediyse toplama girer.
            if (match.counted() && result.problems().isEmpty()) {
                countedCredit = countedCredit.add(result.yalovaCredit());
            }
        }
        return new Evaluation(results, place(countedCredit, transferType));
    }

    static MatchResult evaluate(MatchIn match, List<GradeTableRow> rows, PrepStatus prep,
            DepartmentLanguage department) {
        return evaluate(match, rows, List.of(), prep, department);
    }

    static MatchResult evaluate(MatchIn match, List<GradeTableRow> rows, List<ScaleRow> scale, PrepStatus prep,
            DepartmentLanguage department) {
        List<String> problems = new ArrayList<>();
        if (match.incoming().isEmpty()) {
            problems.add("Karşı kurum dersi girilmedi.");
        }
        if (match.yalova().isEmpty()) {
            problems.add("Yalova dersi seçilmedi.");
        }
        if (rows == null) {
            problems.add("Not dönüşüm tablosu (PT) seçilmedi.");
        }

        List<YalovaGrade> grades = new ArrayList<>();
        for (CourseIn course : match.incoming()) {
            YalovaGrade converted = null;
            if (course.grade() == null || course.grade().isBlank()) {
                problems.add(course.name() + ": not girilmedi.");
            } else if (rows != null) {
                BigDecimal top = scaleScore(course.grade(), scale);
                converted = top != null ? convert(top.toPlainString(), rows) : convert(course.grade(), rows);
                if (converted == null && top != null) {
                    problems.add(course.name() + ": \"" + course.grade().trim() + "\" öğrencinin not tablosunda "
                            + top.stripTrailingZeros().toPlainString() + " puan; bu puan seçilen tabloda yok. Puan"
                            + " tablosu (PT1, 100'lük) seçin.");
                } else if (converted == null) {
                    problems.add(course.name() + ": \"" + course.grade().trim() + "\" notu seçilen tabloda yok. Başka bir PT tablosu"
                            + " seçin; hiçbir tablo uymuyorsa dekanlığa/manuel incelemeye aktarılmalı.");
                }
            }
            grades.add(converted);
        }

        // Buradan sonrası kural önerisi: sistem "sayılmaz" der, komisyon yine de sayabilir.
        List<String> warnings = new ArrayList<>();
        YalovaGrade grade = grades.isEmpty() || grades.contains(null) ? null : combine(match.incoming(), grades);
        if (grade != null && FAILING.contains(grade)) {
            warnings.add("Başarısız not (" + grade + ") ile ders muaf sayılmaz.");
        }
        // Kural 1: İngilizce Yalova dersi, Türkçe verilmiş dersle karşılanmaz.
        boolean yalovaEnglish = match.yalova().stream().anyMatch(c -> c.language() == CourseLanguage.EN);
        boolean incomingTurkish = match.incoming().stream().anyMatch(c -> c.language() != CourseLanguage.EN);
        if (yalovaEnglish && incomingTurkish) {
            warnings.add("Eğitim dili farklı: İngilizce Yalova dersi Türkçe dersle sayılmaz.");
        }
        // Kural 2b: karşı ders İngilizceyse hazırlık şartı aranır.
        boolean incomingEnglish = match.incoming().stream().anyMatch(c -> c.language() == CourseLanguage.EN);
        String english = incomingEnglish ? englishCondition(prep, department) : null;
        if (english != null) {
            warnings.add(english);
        }
        // Kural 5b: ad farklı olduğu için içerik karşılaştırmasına düşen satırda Yalova dersinin içeriği yoksa
        // karşılaştırma yapılamaz; sistem eşleştirmeyi önermez (komisyon yine de sayabilir, kural 8).
        MatchBasis basis = basis(match);
        if (basis == MatchBasis.CONTENT) {
            for (CourseIn course : match.yalova()) {
                if (course.topics().isEmpty()) {
                    warnings.add(course.name() + ": " + NO_CONTENT_NO_NAME + "; içerik karşılaştırması yapılamaz.");
                }
            }
        }

        BigDecimal yalovaCredit = match.yalova().stream()
                .map(CourseIn::credit).filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new MatchResult(grades, grade, yalovaCredit, problems, warnings, basis, contentPercent(match));
    }

    /**
     * Kural 5: içerik örtüşme yüzdesi = karşılanan Yalova konusu / toplam Yalova konusu (satırdaki bütün Yalova
     * dersleri birlikte), en yakın tam sayıya yuvarlanır. Yalova konusu girilmemişse null. Sabit eşik yok: yüzde
     * sadece gösterilir, "sayılsın mı" önerisini değiştirmez; kararı komisyon verir.
     */
    static Integer contentPercent(MatchIn match) {
        List<Topic> topics = match.yalova().stream().flatMap(c -> c.topics().stream()).toList();
        if (topics.isEmpty()) {
            return null;
        }
        long covered = topics.stream().filter(Topic::covered).count();
        return (int) Math.round(covered * 100.0 / topics.size());
    }

    /**
     * Satır hangi kuralla değerlendirilir (kural 3, 4, 5)? İki taraftan biri boşsa null. Satırdaki bütün Yalova
     * dersleri Türk Dili / tarih dersiyse ortak ders; her Yalova dersinin karşı tarafta aynı adlı bir dersi varsa
     * aynı ad; değilse içerik karşılaştırması (kararı komisyon verir).
     */
    static MatchBasis basis(MatchIn match) {
        if (match.incoming().isEmpty() || match.yalova().isEmpty()) {
            return null;
        }
        if (match.yalova().stream().allMatch(c -> isCommonCourse(c.name()))) {
            return MatchBasis.COMMON_COURSE;
        }
        Set<String> incomingNames = match.incoming().stream()
                .map(c -> normalizeName(c.name())).collect(Collectors.toSet());
        if (match.yalova().stream().allMatch(c -> incomingNames.contains(normalizeName(c.name())))) {
            return MatchBasis.SAME_NAME;
        }
        return MatchBasis.CONTENT;
    }

    static boolean isCommonCourse(String name) {
        String normalized = normalizeName(name);
        return COMMON_COURSE_WORDS.stream().anyMatch(normalized::contains);
    }

    /**
     * Ad karşılaştırması için sadeleştirir: Türkçe küçük harf, noktalama yerine boşluk, fazla boşluklar tek boşluk,
     * sondaki I/II/III/IV sayıya çevrilir. "Fizik - II" ve "fizik 2" aynı sonucu verir. Kelime farkı aynı sayılmaz.
     */
    static String normalizeName(String name) {
        if (name == null) {
            return "";
        }
        String[] words = name.toLowerCase(TR).replaceAll("[^\\p{L}\\p{N}]+", " ").trim().split(" ");
        String last = words[words.length - 1];
        words[words.length - 1] = ROMAN.getOrDefault(last, last);
        return String.join(" ", words);
    }

    /**
     * Kural 2b: İngilizce karşı ders, öğrenci hazırlığı geçmişse (ya da sınavla muafsa) veya geldiği bölüm en az %30
     * İngilizceyse sayılabilir. Şart tutuyorsa null; tutmuyorsa ya da bilgi eksikse uyarı metni döner.
     */
    static String englishCondition(PrepStatus prep, DepartmentLanguage department) {
        if (prep == PrepStatus.PASSED || (department != null && department.isEnglish())) {
            return null;
        }
        if (prep == null || prep == PrepStatus.UNKNOWN || department == null
                || department == DepartmentLanguage.UNKNOWN) {
            return "Hazırlık şartı: İngilizce ders için öğrenci bilgilerinde \"İngilizce hazırlık\" ve \"Bölümün"
                    + " eğitim dili\" girilmeli; bilgi yokken ders sayılmaz önerilir.";
        }
        return "Hazırlık şartı: öğrenci İngilizce hazırlığı geçmemiş ve geldiği bölüm %30 İngilizce değil; İngilizce"
                + " ders sayılmaz.";
    }

    /**
     * Notu PT satırlarıyla Yalova harfine çevirir. Sayı ise ("85", "72,5") puan aralığına, değilse harf sütununa
     * bakılır (büyük/küçük harf farkı yok). Puan iki aralığın arasındaki boşluğa düşerse (örn. 89.5; 85-89 ile
     * 90-100 arası) öğrenci lehine üstteki aralık seçilir. Bulunamazsa null.
     */
    static YalovaGrade convert(String grade, List<GradeTableRow> rows) {
        String text = grade.trim();
        BigDecimal score = parse(text);
        if (score != null) {
            for (GradeTableRow row : rows) {
                if (row.getSourceMin() != null && score.compareTo(row.getSourceMin()) >= 0
                        && score.compareTo(row.getSourceMax()) <= 0) {
                    return row.getTargetLetter();
                }
            }
            // Boşluğa düşen puan: alt sınırı puandan büyük olan en yakın aralık (bir üst not).
            return rows.stream()
                    .filter(r -> r.getSourceMin() != null && r.getSourceMin().compareTo(score) > 0
                            && score.signum() >= 0)
                    .min(Comparator.comparing(GradeTableRow::getSourceMin))
                    .map(GradeTableRow::getTargetLetter)
                    .orElse(null);
        }
        String letter = text.toUpperCase(TR);
        return rows.stream()
                .filter(r -> r.getSourceLetter() != null && r.getSourceLetter().toUpperCase(TR).equals(letter))
                .map(GradeTableRow::getTargetLetter)
                .findFirst()
                .orElse(null);
    }

    /**
     * İki adımlı çevirinin ilk adımı: harf notu öğrencinin üniversitesinin tablosunda varsa aralığın üst sınırı
     * (öğrenci lehine; BB 73-80 -> 80). Not sayıysa ya da tabloda yoksa null (not doğrudan PT tablosunda aranır).
     */
    static BigDecimal scaleScore(String grade, List<ScaleRow> scale) {
        if (grade == null || scale == null || parse(grade.trim()) != null) {
            return null;
        }
        String letter = grade.trim().toUpperCase(TR);
        return scale.stream()
                .filter(r -> r.letter() != null && r.max() != null && r.letter().trim().toUpperCase(TR).equals(letter))
                .map(ScaleRow::max)
                .findFirst()
                .orElse(null);
    }

    /**
     * Satırdaki karşı derslerin notlarını birleştirir. Tek ders: kendi notu. Birden çok ders (çoğa-bir): Yalova
     * puanlarının kredi ağırlıklı ortalaması (kredi girilmemişse düz ortalama), ortalamaya eşit ya da ondan büyük
     * en düşük harfe yuvarlanır; yani iki harf arasında kalırsa üstteki (öğrenci lehine) harf verilir.
     */
    static YalovaGrade combine(List<CourseIn> incoming, List<YalovaGrade> grades) {
        if (grades.size() == 1) {
            return grades.get(0);
        }
        boolean allCredits = incoming.stream().allMatch(c -> c.credit() != null && c.credit().signum() > 0);
        BigDecimal weightedSum = BigDecimal.ZERO;
        BigDecimal totalWeight = BigDecimal.ZERO;
        for (int i = 0; i < grades.size(); i++) {
            BigDecimal weight = allCredits ? incoming.get(i).credit() : BigDecimal.ONE;
            weightedSum = weightedSum.add(grades.get(i).points().multiply(weight));
            totalWeight = totalWeight.add(weight);
        }
        BigDecimal average = weightedSum.divide(totalWeight, 4, RoundingMode.HALF_UP);
        YalovaGrade best = YalovaGrade.AA;
        for (YalovaGrade g : YalovaGrade.values()) {
            // DZ (devamsız) bir not seviyesi değil; yuvarlamada kullanılmaz.
            if (g != YalovaGrade.DZ && g.points().compareTo(average) >= 0
                    && g.points().compareTo(best.points()) < 0) {
                best = g;
            }
        }
        return best;
    }

    /**
     * Sınıf/dönem: DGS ile gelen öğrenci doğrudan 3. sınıf (5. dönem). Diğerlerinde sayılan Yalova kredisi
     * 30'dan az ise 1. sınıf (1. dönem), 30-60 arası (ikisi dahil) 2. sınıf (3. dönem), 60'tan fazla ise 3. sınıf
     * (5. dönem).
     */
    static Placement place(BigDecimal countedCredit, TransferType transferType) {
        String credit = countedCredit.stripTrailingZeros().toPlainString();
        if (transferType == TransferType.DGS) {
            return new Placement(countedCredit, 3, 5, "DGS ile gelen öğrenci 3. sınıfa (5. dönem) yerleşir.");
        }
        if (countedCredit.compareTo(SECOND_CLASS_FROM) < 0) {
            return new Placement(countedCredit, 1, 1, "Sayılan kredi " + credit + " < 30: 1. sınıf (1. dönem).");
        }
        if (countedCredit.compareTo(THIRD_CLASS_ABOVE) <= 0) {
            return new Placement(countedCredit, 2, 3, "Sayılan kredi " + credit + " (30-60): 2. sınıf (3. dönem).");
        }
        return new Placement(countedCredit, 3, 5, "Sayılan kredi " + credit + " > 60: 3. sınıf (5. dönem).");
    }

    // "85" / "72,5" / "72.5" -> sayı; harf notu ("BA", "A1") -> null.
    private static BigDecimal parse(String text) {
        try {
            return new BigDecimal(text.replace(',', '.'));
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
