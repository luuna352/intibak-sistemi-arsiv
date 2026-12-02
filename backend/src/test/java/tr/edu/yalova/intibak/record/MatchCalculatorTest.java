package tr.edu.yalova.intibak.record;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.Test;


import tr.edu.yalova.intibak.curriculum.CourseLanguage;
import tr.edu.yalova.intibak.grade.GradeTableRow;
import tr.edu.yalova.intibak.grade.YalovaGrade;
import tr.edu.yalova.intibak.transfer.ClassRule;
import tr.edu.yalova.intibak.transfer.TransferType;
import tr.edu.yalova.intibak.transfer.TransferTypeFixtures;

/**
 * İntibak hesaplarının `MatchRulesTest`'te olmayan kısımları: öğrencinin not tablosu, eksik bilgi ile kural önerisinin
 * farkı, içerik yüzdesi, kredi uyumu, Ayarlar'dan gelen kayıt türüyle yerleşim. Not çevirme, eşleştirme kuralları, ad
 * karşılaştırma, çoğa-bir not ve kredi sınırları tek yerde, `MatchRulesTest`'te.
 */
class MatchCalculatorTest {

    // PT1'e benzer 100'lük tablo (85-89 ile 90-100 arasında 89.01-89.99 boşluğu var) + birkaç harf satırı.
    private static final List<GradeTableRow> ROWS = List.of(
            new GradeTableRow(0, null, new BigDecimal("90"), new BigDecimal("100"), YalovaGrade.AA),
            new GradeTableRow(1, null, new BigDecimal("85"), new BigDecimal("89"), YalovaGrade.BA),
            new GradeTableRow(2, null, new BigDecimal("75"), new BigDecimal("84"), YalovaGrade.BB),
            new GradeTableRow(3, null, new BigDecimal("0"), new BigDecimal("49"), YalovaGrade.FF),
            new GradeTableRow(4, "BB", null, null, YalovaGrade.BB),
            new GradeTableRow(5, "CB", null, null, YalovaGrade.CB));

    private static MatchCalculator.CourseIn incoming(String grade, String credit, CourseLanguage language) {
        return new MatchCalculator.CourseIn(null, "Ders " + grade, new BigDecimal(credit), null, language, grade);
    }

    private static MatchCalculator.CourseIn yalova(String credit, CourseLanguage language) {
        return new MatchCalculator.CourseIn("BSM101", "Yalova dersi", new BigDecimal(credit), null, language, null);
    }

    @Test
    void studentScaleTurnsLetterIntoTopScoreThenPt() {
        // Öğrencinin üniversitesinde BB = 73-80, AA = 90-100 (Yalova ile aynı harfler, farklı dilimler).
        List<MatchCalculator.ScaleRow> scale = List.of(
                new MatchCalculator.ScaleRow("AA", new BigDecimal("90"), new BigDecimal("100")),
                new MatchCalculator.ScaleRow("BB", new BigDecimal("73"), new BigDecimal("80")),
                new MatchCalculator.ScaleRow("DD", new BigDecimal("50"), new BigDecimal("55")));
        // Öğrenci lehine üst sınır: BB -> 80.
        assertThat(MatchCalculator.scaleScore(" bb ", scale)).isEqualByComparingTo("80");
        // Sayı ya da tabloda olmayan harf: ilk adım yok.
        assertThat(MatchCalculator.scaleScore("85", scale)).isNull();
        assertThat(MatchCalculator.scaleScore("CB", scale)).isNull();

        MatchCalculator.MatchIn bb = new MatchCalculator.MatchIn(true, List.of(incoming("BB", "4", CourseLanguage.TR)),
                List.of(yalova("4", CourseLanguage.TR)));
        // 80 -> 75-84 aralığı (BB). Tabloda doğrudan "BB" satırı da var ama iki adımlı çeviri önce gelir.
        assertThat(MatchCalculator.evaluate(bb, ROWS, scale).grade()).isEqualTo(YalovaGrade.BB);
        // DD 50-55 -> 55: PT tablosunda 50-74 arası boşluk; öğrenci lehine üstteki aralık (BB).
        MatchCalculator.MatchIn dd = new MatchCalculator.MatchIn(true, List.of(incoming("DD", "4", CourseLanguage.TR)),
                List.of(yalova("4", CourseLanguage.TR)));
        assertThat(MatchCalculator.evaluate(dd, ROWS, scale).grade()).isEqualTo(YalovaGrade.BB);
        // Tablo yoksa bugünkü gibi: "DD" harfi PT tablosunda aranır, yok -> eksik bilgi.
        assertThat(MatchCalculator.evaluate(dd, ROWS, List.of()).problems()).hasSize(1);
    }

    @Test
    void studentScaleNeedsAScoreTable() {
        // Seçilen tabloda puan aralığı yok (sadece harf): 80 puan çevrilemez, PT1 seçilmesi söylenir.
        List<GradeTableRow> lettersOnly = List.of(new GradeTableRow(0, "A1", null, null, YalovaGrade.AA));
        MatchCalculator.MatchIn bb = new MatchCalculator.MatchIn(true, List.of(incoming("BB", "4", CourseLanguage.TR)),
                List.of(yalova("4", CourseLanguage.TR)));
        List<MatchCalculator.ScaleRow> scale = List.of(
                new MatchCalculator.ScaleRow("BB", null, new BigDecimal("80")));
        assertThat(MatchCalculator.evaluate(bb, lettersOnly, scale).problems())
                .singleElement().asString().contains("80 puan", "PT1");
    }

    @Test
    void rulesOnlySuggestButMissingDataBlocks() {
        // Kural uyarıları (dil farkı, başarısız not): sistem "sayılmaz" önerir, eksik bilgi değildir.
        MatchCalculator.MatchResult language = MatchCalculator.evaluate(new MatchCalculator.MatchIn(true,
                List.of(incoming("92", "4", CourseLanguage.TR)), List.of(yalova("4", CourseLanguage.EN))), ROWS);
        assertThat(language.warnings()).anyMatch(p -> p.contains("Eğitim dili farklı"));
        assertThat(language.problems()).isEmpty();
        assertThat(language.suggestCounted()).isFalse();

        MatchCalculator.MatchResult failing = MatchCalculator.evaluate(new MatchCalculator.MatchIn(true,
                List.of(incoming("30", "4", CourseLanguage.TR)), List.of(yalova("4", CourseLanguage.TR))), ROWS);
        assertThat(failing.warnings()).anyMatch(p -> p.contains("Başarısız"));

        MatchCalculator.MatchResult noTable = MatchCalculator.evaluate(new MatchCalculator.MatchIn(true,
                List.of(incoming("92", "4", CourseLanguage.TR)), List.of(yalova("4", CourseLanguage.TR))), null);
        assertThat(noTable.problems()).anyMatch(p -> p.contains("PT"));

        MatchCalculator.MatchResult noGrade = MatchCalculator.evaluate(new MatchCalculator.MatchIn(true,
                List.of(incoming("", "4", CourseLanguage.TR)), List.of(yalova("4", CourseLanguage.TR))), ROWS);
        assertThat(noGrade.problems()).anyMatch(p -> p.contains("not girilmedi"));

        // Komisyon dil uyarılı satırı (4) bilerek saydı: krediye girer. Eksik bilgili satır (5) girmez,
        // sayılmayan satır (3) girmez.
        MatchCalculator.Evaluation evaluation = MatchCalculator.evaluate(List.of(
                new MatchCalculator.MatchIn(true, List.of(incoming("92", "4", CourseLanguage.TR)),
                        List.of(yalova("4", CourseLanguage.EN))),
                new MatchCalculator.MatchIn(true, List.of(incoming("92", "4", CourseLanguage.EN)),
                        List.of(yalova("6", CourseLanguage.EN))),
                new MatchCalculator.MatchIn(false, List.of(incoming("92", "4", CourseLanguage.TR)),
                        List.of(yalova("3", CourseLanguage.TR))),
                new MatchCalculator.MatchIn(true, List.of(incoming("XY", "4", CourseLanguage.TR)),
                        List.of(yalova("5", CourseLanguage.TR)))), ROWS, TransferTypeFixtures.yatay());
        assertThat(evaluation.placement().countedCredit()).isEqualByComparingTo("10");
    }

    private static MatchCalculator.CourseIn named(String name) {
        return new MatchCalculator.CourseIn(null, name, new BigDecimal("3"), null, CourseLanguage.TR, "92");
    }

    @Test
    void contentPercentIsCoveredYalovaTopicsOverAll() {
        MatchCalculator.CourseIn yalovaWithTopics = new MatchCalculator.CourseIn("BSM201", "Veri Yapıları",
                new BigDecimal("4"), null, CourseLanguage.TR, null, List.of(
                        new MatchCalculator.Topic("Diziler", true),
                        new MatchCalculator.Topic("Bağlı listeler", true),
                        new MatchCalculator.Topic("Ağaçlar", false)));
        MatchCalculator.MatchIn match = new MatchCalculator.MatchIn(true, List.of(named("Data Structures")),
                List.of(yalovaWithTopics));

        // 2 / 3 = %66.7 -> 67. Yüzde öneriyi değiştirmez (eşik yok, kararı komisyon verir).
        MatchCalculator.MatchResult result = MatchCalculator.evaluate(match, ROWS);
        assertThat(result.contentPercent()).isEqualTo(67);
        assertThat(result.basis()).isEqualTo(MatchBasis.CONTENT);
        assertThat(result.suggestCounted()).isTrue();
        // Yalova konusu girilmemişse yüzde yok.
        assertThat(MatchCalculator.contentPercent(new MatchCalculator.MatchIn(true, List.of(named("X")),
                List.of(named("Y"))))).isNull();
    }

    /** Kredi sınırları `MatchRulesTest.placementBoundaries`'te; burada sabit sınıflı tür ve türü seçilmemiş kayıt. */
    @Test
    void dgsAndNotYetChosenTypePlacement() {
        // DGS: kredi ne olursa olsun 3. sınıf (5. dönem).
        MatchCalculator.Placement dgs = MatchCalculator.place(BigDecimal.ZERO, TransferTypeFixtures.dgs());
        assertThat(dgs.classLevel()).isEqualTo(3);
        assertThat(dgs.semester()).isEqualTo(5);
        assertThat(dgs.reason()).isEqualTo("Dikey geçiş (DGS) ile gelen öğrenci 3. sınıfa (5. dönem) yerleşir.");
        // Tür henüz seçilmemişse (önizleme) krediye göre.
        assertThat(MatchCalculator.place(new BigDecimal("45"), null).classLevel()).isEqualTo(2);
    }

    private static MatchCalculator.CourseIn course(String credit, String ects) {
        return new MatchCalculator.CourseIn(null, "Ders", credit == null ? null : new BigDecimal(credit),
                ects == null ? null : new BigDecimal(ects), CourseLanguage.TR, "85");
    }

    private static String creditCheck(List<MatchCalculator.CourseIn> incoming, List<MatchCalculator.CourseIn> yalova) {
        return MatchCalculator.creditCheck(new MatchCalculator.MatchIn(true, incoming, yalova));
    }

    /** Kural 6 (3.5, DT-E7): gelen kredi Yalova kredisinin yarısından azsa uyarı; tam yarısı uyarı vermez. */
    @Test
    void creditBelowHalfOfYalovaGivesWarning() {
        assertThat(creditCheck(List.of(course("2", null)), List.of(course("5", null))))
                .isEqualTo("Kredi uyumsuz: gelen derslerin toplam kredisi (2), Yalova derslerinin toplam kredisinin (5)"
                        + " yarısından az.");
        assertThat(creditCheck(List.of(course("2.5", null)), List.of(course("5", null)))).isNull();
        assertThat(creditCheck(List.of(course("4", null)), List.of(course("5", null)))).isNull();
        // Çoğa-bir: iki karşı dersin kredisi toplanır (1 + 2 = 3 ≥ 5 / 2).
        assertThat(creditCheck(List.of(course("1", null), course("2", null)), List.of(course("5", null)))).isNull();
    }

    /** Kural 6: bir tarafta kredi yoksa AKTS'ye bakılır; ikisi de eksikse kontrol yapılmaz. */
    @Test
    void creditCheckFallsBackToEctsThenSkips() {
        assertThat(creditCheck(List.of(course(null, "2")), List.of(course("3", "6"))))
                .isEqualTo("AKTS uyumsuz: gelen derslerin toplam AKTS'si (2), Yalova derslerinin toplam AKTS'sinin (6)"
                        + " yarısından az.");
        assertThat(creditCheck(List.of(course(null, "3")), List.of(course("3", "6")))).isNull();
        assertThat(creditCheck(List.of(course(null, null)), List.of(course("3", "6")))).isNull();
        assertThat(creditCheck(List.of(), List.of(course("3", "6")))).isNull();
    }

    /** S2: kredi uyarısı öneriyi değiştirmez (sistem yine "sayılır" der, satır sadece kırmızı olur). */
    @Test
    void creditWarningDoesNotChangeSuggestion() {
        MatchCalculator.MatchResult r = MatchCalculator.evaluate(
                new MatchCalculator.MatchIn(true, List.of(course("1", "2")), List.of(course("5", "6"))), ROWS);
        assertThat(r.creditWarning()).startsWith("Kredi uyumsuz");
        assertThat(r.warnings()).isEmpty();
        assertThat(r.suggestCounted()).isTrue();
    }

    /** S11: sınıf kuralı Ayarlar'daki türden gelir; yeni bir sabit sınıflı tür kendi sınıf/dönemine yerleşir. */
    @Test
    void fixedTypeFromSettingsPlacesAtItsOwnClass() {
        TransferType second = new TransferType("Özel geçiş", ClassRule.FIXED, 2, 3, "Üye 1", java.time.Instant.EPOCH);
        MatchCalculator.Placement p = MatchCalculator.place(new BigDecimal("90"), second);
        assertThat(p.classLevel()).isEqualTo(2);
        assertThat(p.semester()).isEqualTo(3);

        TransferType byCredit = new TransferType("Af", ClassRule.BY_CREDIT, null, null, "Üye 1", java.time.Instant.EPOCH);
        assertThat(MatchCalculator.place(new BigDecimal("90"), byCredit).classLevel()).isEqualTo(3);
        assertThat(MatchCalculator.place(new BigDecimal("10"), byCredit).classLevel()).isEqualTo(1);
    }
}
