package tr.edu.yalova.intibak.record;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import tr.edu.yalova.intibak.curriculum.CourseLanguage;
import tr.edu.yalova.intibak.grade.GradeTableRow;
import tr.edu.yalova.intibak.grade.YalovaGrade;
import tr.edu.yalova.intibak.transfer.TransferTypeFixtures;

/**
 * 3.6: test planındaki eşleştirme kuralları ve not çevirme testleri (bölüm 4.2, 4.3, 4.4, 4.6, 4.7, 4.8, 5.3). Not
 * tabloları uygulamadaki hazır PT1, PT2, PT3 tablolarıyla aynıdır (migration sonrası veritabanındaki satırlar). Test
 * ID'leri test planındakilerdir. Komisyona sorulan ❓ durumlar (PT1-05, PT1-14/15, NM-06/08/09/10, CB-06/07) burada
 * yoktur; cevap gelince eklenir.
 */
class MatchRulesTest {

    private static GradeTableRow score(int position, String min, String max, YalovaGrade target) {
        return new GradeTableRow(position, null, new BigDecimal(min), new BigDecimal(max), target);
    }

    private static GradeTableRow letter(int position, String letter, YalovaGrade target) {
        return new GradeTableRow(position, letter, null, null, target);
    }

    private static GradeTableRow letterScore(int position, String letter, String value, YalovaGrade target) {
        return new GradeTableRow(position, letter, new BigDecimal(value), new BigDecimal(value), target);
    }

    static final List<GradeTableRow> PT1 = List.of(
            score(0, "90", "100", YalovaGrade.AA), score(1, "85", "89", YalovaGrade.BA),
            score(2, "80", "84", YalovaGrade.BB), score(3, "75", "79", YalovaGrade.CB),
            score(4, "65", "74", YalovaGrade.CC), score(5, "58", "64", YalovaGrade.DC),
            score(6, "50", "57", YalovaGrade.DD), score(7, "40", "49", YalovaGrade.FD),
            score(8, "0", "39", YalovaGrade.FF), letter(9, "DEVAMSIZ", YalovaGrade.DZ));

    static final List<GradeTableRow> PT2 = List.of(
            letterScore(0, "A", "4.00", YalovaGrade.AA), letterScore(1, "A-", "3.70", YalovaGrade.AA),
            letterScore(2, "B+", "3.30", YalovaGrade.BA), letterScore(3, "B", "3.00", YalovaGrade.BB),
            letterScore(4, "B-", "2.70", YalovaGrade.BB), letterScore(5, "C+", "2.30", YalovaGrade.CB),
            letterScore(6, "C", "2.00", YalovaGrade.CC), letterScore(7, "C-", "1.70", YalovaGrade.CC),
            letterScore(8, "D+", "1.30", YalovaGrade.DC), letterScore(9, "D", "1.00", YalovaGrade.DD),
            letterScore(10, "F", "0.00", YalovaGrade.FF), letter(11, "F0", YalovaGrade.DZ));

    static final List<GradeTableRow> PT3 = List.of(
            letter(0, "A1", YalovaGrade.AA), letter(1, "A2", YalovaGrade.BA), letter(2, "B1", YalovaGrade.BB),
            letter(3, "B2", YalovaGrade.CB), letter(4, "C1", YalovaGrade.CC), letter(5, "C2", YalovaGrade.DC),
            letter(6, "D1", YalovaGrade.DD), letter(7, "D2", YalovaGrade.FD), letter(8, "F1", YalovaGrade.FF),
            letter(9, "F2", YalovaGrade.FF), letter(10, "F3", YalovaGrade.FF));

    // ---- 4.3 PT1 (100'lük) ----

    /**
     * PT1-01…07, 10, 11, 12: sınırlar, iki aralık arasındaki boşluk (89.5: öğrenci lehine üstteki AA), Türkçe virgül,
     * boşluk, büyük/küçük harf.
     */
    @ParameterizedTest(name = "PT1: {0} -> {1}")
    @CsvSource(delimiter = ';', value = {
        "100;AA", "90;AA", "89.5;AA", "89;BA",
        "85;BA", "84;BB", "80;BB", "79;CB", "75;CB", "74;CC", "65;CC", "64;DC", "58;DC", "57;DD", "50;DD",
        "49;FD", "40;FD", "39;FF", "0;FF",
        "72,5;CC", "'  85  ';BA", "devamsız;DZ", "DEVAMSIZ;DZ", "DZ;DZ", "dz;DZ"})
    void pt1ConvertsEveryBoundary(String grade, YalovaGrade expected) {
        assertThat(MatchCalculator.convert(grade, PT1)).isEqualTo(expected);
    }

    /** PT1-08, 09, 13: tablonun dışındaki puan ve PT1'de olmayan harf çevrilmez. */
    @ParameterizedTest(name = "PT1: {0} çevrilmez")
    @CsvSource({"-1", "-0.1", "100.1", "101", "BA"})
    void pt1RejectsOutOfRangeAndLetters(String grade) {
        assertThat(MatchCalculator.convert(grade, PT1)).isNull();
    }

    /** PT1-08, PT1-13: çevrilemeyen not satırı eksik bilgi yapar ("başka PT tablosu seçin"). */
    @Test
    void unconvertedGradeIsMissingData() {
        MatchCalculator.MatchResult r = MatchCalculator.evaluate(match(true, in("Fizik", "BA")), PT1);
        assertThat(r.grade()).isNull();
        assertThat(r.problems()).containsExactly(
                "Fizik: \"BA\" notu seçilen tabloda yok. Başka bir PT tablosu seçin; hiçbir tablo uymuyorsa"
                        + " dekanlığa/manuel incelemeye aktarılmalı.");
    }

    // ---- 4.4 PT2, PT3 ve iki adımlı çeviri ----

    /** PT2-02…06: harf büyütülür; sayı iki katsayı arasındaysa üstteki harf; F0 devamsız; 4.01 çevrilmez. */
    @ParameterizedTest(name = "PT2: {0} -> {1}")
    @CsvSource(delimiter = ';', nullValues = "null", value = {
        "a-;AA", "b+;BA", "3.5;AA", "3.30;BA", "3.29;BA", "3,00;BB", "F0;DZ", "f;FF", "4.01;null"})
    void pt2LettersAndCoefficients(String grade, YalovaGrade expected) {
        assertThat(MatchCalculator.convert(grade, PT2)).isEqualTo(expected);
    }

    /** PT3-01: A1 … F3'ün her biri. */
    @ParameterizedTest(name = "PT3: {0} -> {1}")
    @CsvSource(delimiter = ';', value = {
        "A1;AA", "A2;BA", "B1;BB", "B2;CB", "C1;CC", "C2;DC", "D1;DD", "D2;FD", "F1;FF", "F2;FF", "f3;FF"})
    void pt3EveryLetter(String grade, YalovaGrade expected) {
        assertThat(MatchCalculator.convert(grade, PT3)).isEqualTo(expected);
    }

    private static final List<MatchCalculator.ScaleRow> STUDENT_SCALE = List.of(
            new MatchCalculator.ScaleRow("bb", new BigDecimal("73"), new BigDecimal("80")),
            new MatchCalculator.ScaleRow("CB", new BigDecimal("81"), new BigDecimal("89.5")));

    /** SC-03: not öğrencinin tablosunda yoksa doğrudan PT tablosunda aranır. */
    @Test
    void letterMissingFromStudentScaleIsLookedUpInPt() {
        MatchCalculator.MatchResult r = MatchCalculator.evaluate(match(true, in("Fizik", "A1")), PT3, STUDENT_SCALE);
        assertThat(r.grade()).isEqualTo(YalovaGrade.AA);
        assertThat(r.problems()).isEmpty();
    }

    /** SC-04: sayı notu öğrenci tablosunu atlar. SC-05: tablodaki harf küçük yazılmış olsa da eşleşir. */
    @Test
    void numbersSkipStudentScaleAndLettersMatchIgnoringCase() {
        assertThat(MatchCalculator.scaleScore("85", STUDENT_SCALE)).isNull();
        assertThat(MatchCalculator.evaluate(match(true, in("Fizik", "85")), PT1, STUDENT_SCALE).grade())
                .isEqualTo(YalovaGrade.BA);
        assertThat(MatchCalculator.scaleScore("BB", STUDENT_SCALE)).isEqualByComparingTo("80");
        assertThat(MatchCalculator.evaluate(match(true, in("Fizik", "BB")), PT1, STUDENT_SCALE).grade())
                .isEqualTo(YalovaGrade.BB);
    }

    /** SC-06: ikinci adımda da boşluk kuralı işler (üst puan 89.5 → AA). */
    @Test
    void gapRuleAppliesAfterStudentScale() {
        assertThat(MatchCalculator.evaluate(match(true, in("Fizik", "CB")), PT1, STUDENT_SCALE).grade())
                .isEqualTo(YalovaGrade.AA);
    }

    /** DZ ve DEVAMSIZ tüm tablolarda (PT1, PT2, PT3, özel tablo, iki adımlı öğrenci ölçeği) DZ'ye çevrilir. */
    @Test
    void dzAndDevamsizConvertToDzAcrossAllTablesAndStudentScale() {
        List<GradeTableRow> custom = List.of(letter(0, "PEKİYİ", YalovaGrade.AA));
        for (String mark : List.of("DZ", "dz", "DEVAMSIZ", "devamsız", "devamsiz")) {
            assertThat(MatchCalculator.convert(mark, PT1)).as("PT1: %s", mark).isEqualTo(YalovaGrade.DZ);
            assertThat(MatchCalculator.convert(mark, PT2)).as("PT2: %s", mark).isEqualTo(YalovaGrade.DZ);
            assertThat(MatchCalculator.convert(mark, PT3)).as("PT3: %s", mark).isEqualTo(YalovaGrade.DZ);
            assertThat(MatchCalculator.convert(mark, custom)).as("custom: %s", mark).isEqualTo(YalovaGrade.DZ);

            MatchCalculator.MatchResult viaScale = MatchCalculator.evaluate(
                    match(true, in("Fizik", mark)), PT1, STUDENT_SCALE);
            assertThat(viaScale.grade()).as("STUDENT_SCALE: %s", mark).isEqualTo(YalovaGrade.DZ);
            assertThat(viaScale.problems()).isEmpty();
            assertThat(viaScale.warnings()).containsExactly("Başarısız not (DZ) ile ders muaf sayılmaz.");
            assertThat(viaScale.suggestCounted()).isFalse();
        }
    }

    /** BL notsuz geçiş işaretidir: çevrilmez, sayılmaz ve gerçek harf notunu girmeyi hatırlatan mesaj verir. */
    @Test
    void blEmitsSpecificReminderAndIsNotConverted() {
        for (String mark : List.of("BL", "bl", "  Bl  ")) {
            MatchCalculator.MatchResult r = MatchCalculator.evaluate(match(true, in("Fizik", mark)), PT1);
            assertThat(r.grade()).isNull();
            assertThat(r.suggestCounted()).isFalse();
            assertThat(r.problems()).containsExactly(
                    "Fizik: \"BL\" notsuz geçiş işaretidir; önceki üniversitenin transkriptindeki"
                            + " gerçek harf notunu girin.");
            assertThat(countedCredit(counted(true, mark, "5"))).isEqualByComparingTo("0");
        }
    }

    // ---- 4.6 Eşleştirme kuralları (decision table) ----

    private static MatchCalculator.CourseIn in(String name, String grade) {
        return in(name, grade, CourseLanguage.TR, "3");
    }

    private static MatchCalculator.CourseIn in(String name, String grade, CourseLanguage language, String credit) {
        return new MatchCalculator.CourseIn(null, name, credit == null ? null : new BigDecimal(credit), null, language,
                grade);
    }

    private static MatchCalculator.CourseIn yalova(String name, CourseLanguage language, boolean content) {
        return yalova(name, language, content, "3");
    }

    private static MatchCalculator.CourseIn yalova(String name, CourseLanguage language, boolean content,
            String credit) {
        return new MatchCalculator.CourseIn("BSM101", name, new BigDecimal(credit), null, language, null,
                content ? List.of(new MatchCalculator.Topic("Konu", false)) : List.of());
    }

    private static MatchCalculator.MatchIn match(boolean counted, MatchCalculator.CourseIn incoming) {
        return new MatchCalculator.MatchIn(counted, List.of(incoming),
                List.of(yalova("Fizik", CourseLanguage.TR, true)));
    }

    private static MatchCalculator.MatchResult row(List<MatchCalculator.CourseIn> incoming,
            List<MatchCalculator.CourseIn> yalova) {
        return MatchCalculator.evaluate(new MatchCalculator.MatchIn(true, incoming, yalova), PT1);
    }

    private static final CourseLanguage TR = CourseLanguage.TR;
    private static final CourseLanguage EN = CourseLanguage.EN;

    /** D1: ad aynı, dil aynı → doğrudan kabul. D8: iki ders de İngilizce ve ad aynı → doğrudan kabul. */
    @Test
    void sameNameIsDirectAccept() {
        MatchCalculator.MatchResult d1 = row(List.of(in("Veri Yapıları", "85")), List.of(yalova("veri yapıları", TR, false)));
        assertThat(d1.basis()).isEqualTo(MatchBasis.SAME_NAME);
        assertThat(d1.warnings()).isEmpty();
        assertThat(d1.suggestCounted()).isTrue();

        MatchCalculator.MatchResult d8 = row(List.of(in("Physics I", "85", EN, "3")), List.of(yalova("Physics 1", EN, false)));
        assertThat(d8.basis()).isEqualTo(MatchBasis.SAME_NAME);
        assertThat(d8.suggestCounted()).isTrue();

        // DT-E3'ün tersi: çoğa-birde her Yalova dersinin karşı tarafta aynı adlı dersi varsa doğrudan kabul.
        assertThat(row(List.of(in("Fizik 1", "85"), in("Fizik Lab", "85")),
                List.of(yalova("Fizik I", TR, false), yalova("Fizik Lab", TR, false))).basis())
                .isEqualTo(MatchBasis.SAME_NAME);
    }

    /** D2: Yalova dersi İngilizce, karşı ders Türkçe → dil uyarısı, "sayılmaz" önerisi. */
    @Test
    void englishYalovaCourseWithTurkishCourseIsNotSuggested() {
        MatchCalculator.MatchResult d2 = row(List.of(in("Algoritmalar", "85")), List.of(yalova("Algorithms", EN, true)));
        assertThat(d2.basis()).isEqualTo(MatchBasis.CONTENT);
        assertThat(d2.warnings()).containsExactly("Eğitim dili farklı: İngilizce Yalova dersi Türkçe dersle sayılmaz.");
        assertThat(d2.suggestCounted()).isFalse();
    }

    /** D3, D4, D5: karşı ders İngilizce, Yalova dersi Türkçe → uyarı yok (hazırlık şartı kalktı). */
    @Test
    void englishIncomingWithTurkishYalovaIsFine() {
        MatchCalculator.MatchResult d3 = row(List.of(in("Algorithms", "85", EN, "3")), List.of(yalova("Algoritmalar", TR, true)));
        assertThat(d3.basis()).isEqualTo(MatchBasis.CONTENT);
        assertThat(d3.warnings()).isEmpty();
        assertThat(d3.suggestCounted()).isTrue();
    }

    /** D6: Yalova dersi Türk Dili ya da Atatürk İlkeleri → ortak ders, doğrudan kabul (karşı dersin adına bakılmaz). */
    @Test
    void commonCourseIsDirectAccept() {
        MatchCalculator.MatchResult d6 = row(List.of(in("Türkçe I", "85")), List.of(yalova("Türk Dili I", TR, false)));
        assertThat(d6.basis()).isEqualTo(MatchBasis.COMMON_COURSE);
        assertThat(d6.suggestCounted()).isTrue();

        assertThat(row(List.of(in("Tarih", "85")),
                List.of(yalova("Atatürk İlkeleri ve İnkılap Tarihi I", TR, false))).basis())
                .isEqualTo(MatchBasis.COMMON_COURSE);
    }

    /** D7: ad farklı, Yalova içeriği var → içerik karşılaştırması, uyarı yok. */
    @Test
    void differentNameWithContentGoesToContentComparison() {
        MatchCalculator.MatchResult d7 = row(List.of(in("Programlamaya Giriş", "85")), List.of(yalova("Algoritmalar", TR, true)));
        assertThat(d7.basis()).isEqualTo(MatchBasis.CONTENT);
        assertThat(d7.warnings()).isEmpty();
        assertThat(d7.suggestCounted()).isTrue();
    }

    /** D9 (kural 5b): ad farklı, Yalova içeriği yok → uyarı. D10: başarısız not → uyarı. */
    @Test
    void noYalovaContentAndFailingGradeAreNotSuggested() {
        MatchCalculator.MatchResult d9 = row(List.of(in("Programlamaya Giriş", "85")), List.of(yalova("Algoritmalar", TR, false)));
        assertThat(d9.warnings()).containsExactly("Algoritmalar: " + MatchCalculator.NO_CONTENT_NO_NAME
                + "; içerik karşılaştırması yapılamaz.");
        assertThat(d9.suggestCounted()).isFalse();
        // Eksik bilgi değil, kural önerisi: komisyon sayarsa kayıt engellenmez.
        assertThat(d9.problems()).isEmpty();

        MatchCalculator.MatchResult d10 = row(List.of(in("Programlamaya Giriş", "30")), List.of(yalova("Algoritmalar", TR, true)));
        assertThat(d10.grade()).isEqualTo(YalovaGrade.FF);
        assertThat(d10.warnings()).containsExactly("Başarısız not (FF) ile ders muaf sayılmaz.");
        assertThat(d10.problems()).isEmpty();
        assertThat(d10.suggestCounted()).isFalse();
    }

    /** DT-E1: çoğa-bir satırda karşı derslerden biri Türkçeyse, İngilizce Yalova dersi için dil uyarısı çıkar. */
    @Test
    void oneTurkishCourseInManyToOneTriggersLanguageRule() {
        MatchCalculator.MatchResult r = row(List.of(in("Programming", "85", EN, "3"), in("Programlama Lab", "85")),
                List.of(yalova("Programming", EN, true)));
        assertThat(r.warnings()).anyMatch(w -> w.startsWith("Eğitim dili farklı"));
    }

    /** DT-E2: Yalova tarafında biri ortak ders biri değilse ortak ders sayılmaz. DT-E3: biri aynı adlıysa yetmez. */
    @Test
    void allYalovaCoursesMustQualify() {
        assertThat(row(List.of(in("Türkçe I", "85")),
                List.of(yalova("Türk Dili I", TR, true), yalova("Fizik", TR, true))).basis())
                .isEqualTo(MatchBasis.CONTENT);
        assertThat(row(List.of(in("Fizik", "85")),
                List.of(yalova("Fizik", TR, true), yalova("Kimya", TR, true))).basis())
                .isEqualTo(MatchBasis.CONTENT);
    }

    /** DT-E4: karşı ders ya da Yalova dersi yoksa eksik bilgi ve kural yok. DT-E5: PT seçilmemiş. */
    @Test
    void missingSideOrTableIsMissingData() {
        MatchCalculator.MatchResult noIncoming = row(List.of(), List.of(yalova("Fizik", TR, true)));
        assertThat(noIncoming.problems()).contains("Karşı kurum dersi girilmedi.");
        assertThat(noIncoming.basis()).isNull();
        assertThat(noIncoming.suggestCounted()).isFalse();

        MatchCalculator.MatchResult noYalova = row(List.of(in("Fizik", "85")), List.of());
        assertThat(noYalova.problems()).contains("Yalova dersi seçilmedi.");
        assertThat(noYalova.basis()).isNull();

        MatchCalculator.MatchResult noTable = MatchCalculator.evaluate(match(true, in("Fizik", "85")), null);
        assertThat(noTable.problems()).containsExactly("Not dönüşüm tablosu (PT) seçilmedi.");
        assertThat(noTable.grade()).isNull();
    }

    // ---- 4.7 Ad karşılaştırma ----

    /** NM-02, 03, 04, 05, 06, 12: fazla boşluk, tire, Türkçe büyük harf, I-X Roma rakamları ve sondaki nokta aynı ad sayılır. */
    @ParameterizedTest(name = "NM: \"{0}\" = \"{1}\"")
    @CsvSource(delimiter = ';', value = {
        "'  Veri   Yapıları ';veri yapıları", "Fizik - II;fizik 2", "İŞLETİM SİSTEMLERİ;işletim sistemleri",
        "Fizik IV;Fizik 4", "Fizik V;Fizik 5", "Ders VI;Ders 6", "Ders VII;Ders 7", "Ders VIII;Ders 8",
        "Ders IX;Ders 9", "Ders X;Ders 10", "FİZİK - VI.;fizik 6", "Matematik I.;Matematik 1"})
    void namesThatAreTheSame(String a, String b) {
        assertThat(MatchCalculator.normalizeName(a)).isEqualTo(MatchCalculator.normalizeName(b));
    }

    /** NM-06: kelime içindeki Roma harfleri ya da baştaki tek harfler bozulmaz. */
    @Test
    void nonRomanTokensAreNotCorrupted() {
        assertThat(MatchCalculator.normalizeName("Unix")).isEqualTo("unix");
        assertThat(MatchCalculator.normalizeName("Devre")).isEqualTo("devre");
        assertThat(MatchCalculator.normalizeName("Veri")).isEqualTo("veri");
        assertThat(MatchCalculator.normalizeName("X Işınları")).isEqualTo("x ışınları");
    }

    /** NM-07: sondaki numara farkı farklı ders demektir. */
    @Test
    void numberSuffixMakesADifferentCourse() {
        assertThat(MatchCalculator.normalizeName("Programlama"))
                .isNotEqualTo(MatchCalculator.normalizeName("Programlama I"));
    }

    /** NM-11, NM-13: boş, sadece noktalama ve tek harflik ad çökmeden sadeleşir. */
    @Test
    void oddNamesDoNotCrash() {
        assertThat(MatchCalculator.normalizeName(null)).isEmpty();
        assertThat(MatchCalculator.normalizeName("")).isEmpty();
        assertThat(MatchCalculator.normalizeName("---")).isEmpty();
        assertThat(MatchCalculator.normalizeName("I")).isEqualTo("1");
    }

    // ---- 4.8 Çoğa-bir not birleştirme ----

    private static YalovaGrade combine(String credit1, YalovaGrade g1, String credit2, YalovaGrade g2) {
        return MatchCalculator.combine(List.of(in("A", "x", TR, credit1), in("B", "x", TR, credit2)), List.of(g1, g2));
    }

    /** CB-01: tek ders kendi notu. CB-02: ortalama tam bir harfe eşitse o harf. */
    @Test
    void singleCourseAndExactAverage() {
        assertThat(MatchCalculator.combine(List.of(in("A", "x")), List.of(YalovaGrade.CB))).isEqualTo(YalovaGrade.CB);
        assertThat(combine("3", YalovaGrade.AA, "3", YalovaGrade.BB)).isEqualTo(YalovaGrade.BA);
    }

    /** CB-02 satırın içinden: iki dersin notları ayrı ayrı çevrilir, satırın notu ikisinin ortalamasıdır. */
    @Test
    void manyToOneRowGetsTheCombinedGrade() {
        MatchCalculator.MatchResult r = row(List.of(in("Fizik", "92"), in("Fizik Lab", "80")),
                List.of(yalova("Fizik", TR, true)));
        assertThat(r.incomingGrades()).containsExactly(YalovaGrade.AA, YalovaGrade.BB);
        assertThat(r.grade()).isEqualTo(YalovaGrade.BA);
    }

    /** CB-04, CB-05: bir dersin kredisi yoksa ya da 0 ise düz ortalama alınır. */
    @Test
    void missingOrZeroCreditUsesPlainAverage() {
        assertThat(combine("3", YalovaGrade.AA, null, YalovaGrade.BB)).isEqualTo(YalovaGrade.BA);
        assertThat(combine("0", YalovaGrade.AA, "3", YalovaGrade.BB)).isEqualTo(YalovaGrade.BA);
        // Kredi ağırlıklı olsaydı (0 x 4 + 3 x 3) / 3 = 3.00 → BB çıkardı.
    }

    /**
     * CB-03: krediler farklıysa ortalama krediyle ağırlıklıdır. Bu örneklerde düz ortalama başka not verir; test
     * ağırlığın gerçekten kullanıldığını ayırt eder (mutation testinde eşit kredili örnekler bunu ayırt etmiyordu).
     */
    @Test
    void unequalCreditsWeighTheAverage() {
        // (4.0 x 3 + 2.0 x 1) / 4 = 3.50 → BA. Düz ortalama 3.00 → BB olurdu.
        assertThat(combine("3", YalovaGrade.AA, "1", YalovaGrade.CC)).isEqualTo(YalovaGrade.BA);
        // (4.0 x 1 + 2.0 x 3) / 4 = 2.50 → CB. Düz ortalama 3.00 → BB olurdu.
        assertThat(combine("1", YalovaGrade.AA, "3", YalovaGrade.CC)).isEqualTo(YalovaGrade.CB);
        // (3.0 x 2 + 2.0 x 3) / 5 = 2.40, iki not arasında: öğrenci lehine üstteki CB.
        assertThat(combine("2", YalovaGrade.BB, "3", YalovaGrade.CC)).isEqualTo(YalovaGrade.CB);
    }

    /** CB-08: derslerden birinin notu çevrilemezse birleşik not yok, satır eksik bilgili. */
    @Test
    void unconvertedGradeLeavesNoCombinedGrade() {
        MatchCalculator.MatchResult r = row(List.of(in("Fizik", "85"), in("Fizik Lab", "XY")),
                List.of(yalova("Fizik", TR, true)));
        assertThat(r.incomingGrades()).containsExactly(YalovaGrade.BA, null);
        assertThat(r.grade()).isNull();
        assertThat(r.problems()).hasSize(1);
    }

    // ---- 4.2 Yerleşim ----

    /** PL-01…08: sınıf sınırları (krediye göre tür). 4. sınıf hiç önerilmez. */
    @ParameterizedTest(name = "PL: {0} kredi → {1}. sınıf {2}. dönem")
    @CsvSource({"0,1,1", "29.9,1,1", "30,2,3", "30.1,2,3", "59.9,2,3", "60,2,3", "60.1,3,5", "240,3,5"})
    void placementBoundaries(String credit, int classLevel, int semester) {
        MatchCalculator.Placement p = MatchCalculator.place(new BigDecimal(credit), TransferTypeFixtures.yatay());
        assertThat(p.classLevel()).isEqualTo(classLevel);
        assertThat(p.semester()).isEqualTo(semester);
    }

    private static MatchCalculator.MatchIn counted(boolean counted, String grade, String... yalovaCredits) {
        List<MatchCalculator.CourseIn> yalova = java.util.Arrays.stream(yalovaCredits)
                .map(c -> yalova("Fizik", TR, true, c)).toList();
        return new MatchCalculator.MatchIn(counted, List.of(in("Fizik", grade)), yalova);
    }

    private static BigDecimal countedCredit(MatchCalculator.MatchIn... matches) {
        return MatchCalculator.evaluate(List.of(matches), PT1, TransferTypeFixtures.yatay()).placement().countedCredit();
    }

    /**
     * PL-17…21: toplama sayılan ve eksik bilgisi olmayan satırın Yalova kredisi girer; sayılmayan ya da notu
     * girilmemiş satır girmez; kural uyarısı (FF) olan ama komisyonun saydığı satır girer; çoğa-bir satırda Yalova
     * derslerinin kredileri toplanır (karşı dersinki değil).
     */
    @Test
    void onlyCountedRowsWithoutMissingDataAddCredit() {
        assertThat(countedCredit(counted(true, "85", "5"))).isEqualByComparingTo("5");
        assertThat(countedCredit(counted(false, "85", "5"))).isEqualByComparingTo("0");
        assertThat(countedCredit(counted(true, "", "5"))).isEqualByComparingTo("0");
        assertThat(countedCredit(counted(true, "30", "5"))).isEqualByComparingTo("5");
        assertThat(countedCredit(counted(true, "85", "3", "4"))).isEqualByComparingTo("7");
    }

    /** AC-04: 28 kredi 1. sınıf; 3 kredilik bir ders daha sayılınca 31 kredi, 2. sınıf 3. dönem. */
    @Test
    void addingACourseMovesToSecondClass() {
        List<MatchCalculator.MatchIn> rows = new java.util.ArrayList<>(List.of(
                counted(true, "85", "10"), counted(true, "85", "10"), counted(true, "85", "8")));
        MatchCalculator.Placement before = MatchCalculator.evaluate(rows, PT1, TransferTypeFixtures.yatay()).placement();
        assertThat(before.countedCredit()).isEqualByComparingTo("28");
        assertThat(before.classLevel()).isEqualTo(1);

        rows.add(counted(true, "85", "3"));
        MatchCalculator.Placement after = MatchCalculator.evaluate(rows, PT1, TransferTypeFixtures.yatay()).placement();
        assertThat(after.countedCredit()).isEqualByComparingTo("31");
        assertThat(after.classLevel()).isEqualTo(2);
        assertThat(after.semester()).isEqualTo(3);
        assertThat(after.reason()).isEqualTo("Sayılan kredi 31 (30-60): 2. sınıf (3. dönem).");
    }
}
