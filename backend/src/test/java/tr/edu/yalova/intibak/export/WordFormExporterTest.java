package tr.edu.yalova.intibak.export;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.apache.poi.util.LocaleUtil;
import org.apache.poi.xwpf.extractor.XWPFWordExtractor;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFTable;
import org.apache.poi.xwpf.usermodel.XWPFTableCell;
import org.junit.jupiter.api.Test;
import org.openxmlformats.schemas.wordprocessingml.x2006.main.STMerge;

/** Gerçek şablon (templates/intibak-sablon.docx) doldurulur ve çıkan belge yeniden okunarak kontrol edilir. */
class WordFormExporterTest {

    // Şablonun ders tablosunda ders satırından önceki satırlar: üst bilgi, iki taraf başlığı, sütun başlıkları.
    private static final int HEADER_ROWS = 3;
    private static final Locale TR = Locale.forLanguageTag("tr");

    private static final Map<String, String> FIELDS = Map.of(
            "aktifYil", "2026 - 2027", "adSoyad", "Deneme Öğrenci", "tcNo", "10000000146",
            "yerlesilenSinif", "2. SINIF", "kayitTuru", "DİKEY GEÇİŞ (DGS)", "oncekiKayitTarihi", "15/09/2025",
            "gelinenKurum", "ANKARA ÜNİVERSİTESİ BİLGİSAYAR MÜHENDİSLİĞİ BÖLÜMÜ",
            "baskanAd", "Başkan Ad", "uye1Ad", "Üye Bir", "uye2Ad", "Üye İki");

    private static Map<String, String> left(String name, String grade) {
        return Map.of("s_kod", "K" + name.length(), "s_yariyil", "1", "s_ad", name, "s_kredi", "4", "s_akts", "6",
                "s_not", grade);
    }

    private static Map<String, String> right(String name, String grade) {
        return Map.of("y_kod", "BSM101", "y_yariyil", "1", "y_ad", name, "y_t", "3", "y_u", "2", "y_kredi", "4",
                "y_akts", "5", "y_not", grade);
    }

    private static XWPFDocument fill(List<WordFormExporter.Block> blocks) throws IOException {
        try (InputStream template = WordFormExporter.class.getResourceAsStream("/templates/intibak-sablon.docx")) {
            return new XWPFDocument(new ByteArrayInputStream(WordFormExporter.fill(template, FIELDS, blocks)));
        }
    }

    // Belgenin yazısı. Şablonun üst bilgisi "büyük harf" biçimli, okuyucu onu büyük harfle verir; karşılaştırma
    // bu yüzden büyük harfle yapılır. Okuyucu (POI) bu biçimi bilgisayarın diliyle büyütür; Türkçe olmayan bir
    // bilgisayarda (ör. GitHub'ın Linux makinesi) "i" → "I" olurdu. Word belgeyi Türkçe gösterdiği için burada da
    // Türkçe verilir.
    private static String text(XWPFDocument doc) throws IOException {
        Locale before = LocaleUtil.getUserLocale();
        LocaleUtil.setUserLocale(TR);
        try (XWPFWordExtractor extractor = new XWPFWordExtractor(doc)) {
            return extractor.getText().toUpperCase(TR);
        } finally {
            LocaleUtil.setUserLocale(before);
        }
    }

    @Test
    void fillsFieldsAndRemovesAllTagsAndHighlights() throws IOException {
        XWPFDocument doc = fill(List.of(new WordFormExporter.Block(List.of(left("Fizik I", "AA")),
                List.of(right("Fizik 1", "AA")))));
        String text = text(doc);

        assertThat(text).contains("2026 - 2027", "DENEME ÖĞRENCİ", "10000000146", "2. SINIF", "15/09/2025",
                "KAYIT TÜRÜ                              :  DİKEY GEÇİŞ (DGS)",
                "ANKARA ÜNİVERSİTESİ BİLGİSAYAR MÜHENDİSLİĞİ BÖLÜMÜ", "BAŞKAN AD", "ÜYE BİR", "ÜYE İKİ",
                "FİZİK I", "FİZİK 1");
        // Hiç etiket kalmamalı; sabit yazılar (senato dipnotu, unvanlar) yerinde.
        assertThat(text).doesNotContain("{{").contains("İNTİBAK KOMİSYONU BAŞKANI");
        // Şablondaki eski sabit tür listesi kalmadı; kaydın kendi türü yazılır.
        assertThat(text).doesNotContain("YATAY GEÇİŞ / YÖS");
        // Sarı yazı + kırmızı vurgu temizlendi.
        assertThat(doc.getDocument().xmlText()).doesNotContain("w:highlight");
    }

    @Test
    void manyToOneMergesYalovaCellsVertically() throws IOException {
        XWPFDocument doc = fill(List.of(
                new WordFormExporter.Block(List.of(left("Fizik I", "BA"), left("Fizik Lab", "CB")),
                        List.of(right("Fizik 1", "BB"))),
                new WordFormExporter.Block(List.of(left("Kimya", "AA")), List.of(right("Kimya", "AA")))));
        XWPFTable table = doc.getTables().get(0);

        // 2 + 1 ders satırı.
        assertThat(table.getRows()).hasSize(HEADER_ROWS + 3);
        List<XWPFTableCell> first = table.getRow(HEADER_ROWS).getTableCells();
        List<XWPFTableCell> second = table.getRow(HEADER_ROWS + 1).getTableCells();
        // Sol taraf iki ayrı ders, sağ taraf (Yalova) tek ders, iki satıra yayılmış birleşik hücre.
        assertThat(first.get(2).getText()).isEqualTo("Fizik I");
        assertThat(second.get(2).getText()).isEqualTo("Fizik Lab");
        assertThat(first.get(10).getText()).isEqualTo("Fizik 1");
        assertThat(second.get(10).getText()).isEmpty();
        assertThat(first.get(10).getCTTc().getTcPr().getVMerge().getVal()).isEqualTo(STMerge.RESTART);
        assertThat(second.get(10).getCTTc().getTcPr().getVMerge().getVal()).isEqualTo(STMerge.CONTINUE);
        // Sol hücreler birleşik değil; bire-bir satırda hiç birleşme yok.
        assertThat(first.get(2).getCTTc().getTcPr().isSetVMerge()).isFalse();
        assertThat(table.getRow(HEADER_ROWS + 2).getCell(10).getCTTc().getTcPr().isSetVMerge()).isFalse();
    }

    @Test
    void noCountedCourseLeavesNoEmptyCourseRow() throws IOException {
        XWPFDocument doc = fill(List.of());

        assertThat(doc.getTables().get(0).getRows()).hasSize(HEADER_ROWS);
        // W-05: belge bozulmaz; üst bilgi ve imzalar yerinde.
        assertThat(text(doc)).doesNotContain("{{").contains("DENEME ÖĞRENCİ", "İNTİBAK KOMİSYONU BAŞKANI");
    }

    /** W-06: tek sayılan ders tek satır olur, birleşik hücre yok. */
    @Test
    void oneCountedCourseIsOneRow() throws IOException {
        XWPFDocument doc = fill(List.of(new WordFormExporter.Block(List.of(left("Fizik I", "AA")),
                List.of(right("Fizik 1", "BA")))));
        XWPFTable table = doc.getTables().get(0);

        assertThat(table.getRows()).hasSize(HEADER_ROWS + 1);
        List<XWPFTableCell> row = table.getRow(HEADER_ROWS).getTableCells();
        assertThat(row.get(2).getText()).isEqualTo("Fizik I");
        assertThat(row.get(7).getText()).isEqualTo("AA");
        assertThat(row.get(10).getText()).isEqualTo("Fizik 1");
        assertThat(row.get(15).getText()).isEqualTo("BA");
        assertThat(row).noneMatch(c -> c.getCTTc().getTcPr() != null && c.getCTTc().getTcPr().isSetVMerge());
    }

    /** W-07: şablonda tek ders satırı var; 60 ders 60 satıra çoğaltılır, sırası ve değerleri korunur. */
    @Test
    void sixtyCountedCoursesAreSixtyRowsInOrder() throws IOException {
        List<WordFormExporter.Block> blocks = new ArrayList<>();
        for (int i = 1; i <= 60; i++) {
            blocks.add(new WordFormExporter.Block(List.of(left("Ders " + i, "AA")), List.of(right("Yalova " + i,
                    "BB"))));
        }
        XWPFDocument doc = fill(blocks);
        XWPFTable table = doc.getTables().get(0);

        assertThat(table.getRows()).hasSize(HEADER_ROWS + 60);
        for (int i = 0; i < 60; i++) {
            List<XWPFTableCell> row = table.getRow(HEADER_ROWS + i).getTableCells();
            assertThat(row.get(2).getText()).isEqualTo("Ders " + (i + 1));
            assertThat(row.get(10).getText()).isEqualTo("Yalova " + (i + 1));
        }
        assertThat(text(doc)).doesNotContain("{{");
    }

    /** W-09: Türkçe harfler belgeye olduğu gibi yazılır (ders hücreleri büyük harfe çevrilmez). */
    @Test
    void turkishLettersAreKept() throws IOException {
        String name = "Çağdaş Şiir ve Öğütücü Işık: ĞÜŞİÖÇ ğüşıöç";
        XWPFDocument doc = fill(List.of(new WordFormExporter.Block(List.of(left(name, "AA")),
                List.of(right("Türk Dili ve İnkılâp Tarihi", "AA")))));
        List<XWPFTableCell> row = doc.getTables().get(0).getRow(HEADER_ROWS).getTableCells();

        assertThat(row.get(2).getText()).isEqualTo(name);
        assertThat(row.get(10).getText()).isEqualTo("Türk Dili ve İnkılâp Tarihi");
        assertThat(text(doc)).contains("DENEME ÖĞRENCİ", "ANKARA ÜNİVERSİTESİ", "ÜYE İKİ");
    }

    /** SEC-09: ders hücresindeki şablon etiketi benzeri metin ({{adSoyad}}, {{bilinmeyen}}) ikinci geçişte değişmez. */
    @Test
    void courseCellsDoNotSubstituteHeaderTemplateTags() throws IOException {
        XWPFDocument doc = fill(List.of(new WordFormExporter.Block(
                List.of(left("Ders {{adSoyad}} {{bilinmeyen}}", "AA")),
                List.of(right("Yalova {{gelinenKurum}}", "BA")))));
        List<XWPFTableCell> row = doc.getTables().get(0).getRow(HEADER_ROWS).getTableCells();

        assertThat(row.get(2).getText()).isEqualTo("Ders {{adSoyad}} {{bilinmeyen}}");
        assertThat(row.get(10).getText()).isEqualTo("Yalova {{gelinenKurum}}");
    }

    /**
     * SEC-09: Şablon etiketi enjeksiyonu regression testi. Öğrenci adı "{{tcNo}}" ya da "{{university}}" /
     * "{{gelinenKurum}}" gibi şablon etiketi içerdiğinde ikinci kez ikame edilmez, belgede aynen görünür.
     */
    @Test
    void templateTagInStudentFullNameIsRenderedVerbatimWithoutSubstitution() throws IOException {
        for (String literalName : List.of("{{tcNo}}", "{{university}}", "{{gelinenKurum}}")) {
            Map<String, String> fields = new java.util.HashMap<>(FIELDS);
            fields.put("adSoyad", literalName);
            try (InputStream template = WordFormExporter.class.getResourceAsStream("/templates/intibak-sablon.docx");
                    XWPFDocument doc = new XWPFDocument(new ByteArrayInputStream(
                            WordFormExporter.fill(template, fields, List.of())))) {
                String xml = doc.getDocument().xmlText();
                // Ham XML'de (w:t) etiket birebir korunur; üst bilgi w:caps biçimli olduğu için POI metni büyük harfle verir.
                assertThat(xml).contains(literalName);
                assertThat(text(doc)).contains(literalName.toUpperCase(TR));
                // Gerçek TC ve üniversite yalnızca kendi alanlarında birer kez geçer, adSoyad yerine ikame edilmez.
                assertThat(countOccurrences(xml, FIELDS.get("tcNo"))).isEqualTo(1);
                assertThat(countOccurrences(xml, FIELDS.get("gelinenKurum"))).isEqualTo(1);
            }
        }
    }

    private static int countOccurrences(String haystack, String needle) {
        int count = 0;
        int from = 0;
        while ((from = haystack.indexOf(needle, from)) >= 0) {
            count++;
            from += needle.length();
        }
        return count;
    }
}
