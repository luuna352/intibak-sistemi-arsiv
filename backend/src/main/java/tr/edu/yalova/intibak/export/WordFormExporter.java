package tr.edu.yalova.intibak.export;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import javax.xml.namespace.QName;

import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.apache.poi.xwpf.usermodel.XWPFRun;
import org.apache.poi.xwpf.usermodel.XWPFTable;
import org.apache.poi.xwpf.usermodel.XWPFTableCell;
import org.apache.poi.xwpf.usermodel.XWPFTableRow;
import org.apache.xmlbeans.XmlCursor;
import org.apache.xmlbeans.XmlObject;
import org.openxmlformats.schemas.wordprocessingml.x2006.main.CTR;
import org.openxmlformats.schemas.wordprocessingml.x2006.main.CTRow;
import org.openxmlformats.schemas.wordprocessingml.x2006.main.CTTbl;
import org.openxmlformats.schemas.wordprocessingml.x2006.main.CTTcPr;
import org.openxmlformats.schemas.wordprocessingml.x2006.main.CTText;
import org.openxmlformats.schemas.wordprocessingml.x2006.main.STMerge;

/**
 * İntibak formunun Word şablonunu ({@code templates/intibak-sablon.docx}) doldurur. Şablondaki {@code {{ad}}}
 * biçimindeki etiketlerin yerine değer yazılır (etiket listesi: docs/word-cikti/sablon-rehberi.md). Kayıtla ilgili
 * hiçbir şey bilmez: hangi değerin yazılacağına RecordWordService karar verir, bu sınıf sadece Word işini yapar.
 */
public final class WordFormExporter {

    // {{aktifYil}}, {{s_kod}} gibi etiketler.
    private static final Pattern TAG = Pattern.compile("\\{\\{(\\w+)}}");
    // Ders satırının 16 hücresinden ilk 8'i karşı kurumun (sol), son 8'i Yalova'nın (sağ) dersi.
    private static final int LEFT_CELLS = 8;
    // Word XML'indeki vurgu (w:highlight) ve yazı rengi (w:color) öğelerinin adları.
    private static final String W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    private static final QName HIGHLIGHT = new QName(W, "highlight");
    private static final QName COLOR = new QName(W, "color");

    private WordFormExporter() {
    }

    /** Bir eşleştirmenin dersleri: solda karşı kurum dersleri, sağda Yalova dersleri (her ders etiket → değer). */
    public record Block(List<Map<String, String>> left, List<Map<String, String>> right) {
    }

    // Tablodaki bir satır: iki tarafın değerleri ve o tarafın hücreleri üstteki satırla birleşik mi.
    private enum Merge { NONE, RESTART, CONTINUE }

    private record Row(Map<String, String> left, Merge leftMerge, Map<String, String> right, Merge rightMerge) {
    }

    /**
     * Şablonu doldurup .docx baytlarını döner.
     *
     * @param template şablon dosyasının akışı
     * @param fields   tek değerli etiketler (aktifYil, adSoyad, ..., baskanAd)
     * @param blocks   ders tablosu: her eşleştirme bir blok, sırayla
     */
    public static byte[] fill(InputStream template, Map<String, String> fields, List<Block> blocks) {
        try (XWPFDocument doc = new XWPFDocument(template); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            // Önce ders satırları çoğaltılır (satır etiketleri ders değerleriyle dolar), sonra kalan tek değerli
            // etiketler (üst bilgi, başlık, imzalar) doldurulur. Doldurulmuş ders satırları ikinci geçişte atlanır;
            // böylece ders adındaki "{{tcNo}}" gibi metinler öğrenci alanlarıyla değiştirilmez (SEC-09).
            Set<CTRow> courseRows = fillCourseRows(doc.getTables().get(0), rows(blocks));
            for (XWPFParagraph p : allParagraphs(doc, courseRows)) {
                fillParagraph(p, fields);
            }
            clearHighlights(doc);
            doc.write(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new UncheckedIOException("Word şablonu doldurulamadı", e);
        }
    }

    /**
     * Blokları tablo satırlarına çevirir. Satır sayısı iki taraftan uzun olanın ders sayısıdır. Çoğa-bir eşleştirmede
     * (karşıda 2 ders, Yalova'da 1) Yalova hücreleri dikey birleştirilir ve Yalova dersi bir kez yazılır (rehber, karar
     * 3); bire-çok eşleştirmede aynısı sol taraf için yapılır. İki tarafta da birden çok ders varsa dersler alt alta
     * yazılır, kısa tarafın kalan hücreleri boş kalır.
     */
    private static List<Row> rows(List<Block> blocks) {
        List<Row> rows = new ArrayList<>();
        for (Block b : blocks) {
            int count = Math.max(1, Math.max(b.left().size(), b.right().size()));
            boolean mergeLeft = b.left().size() == 1 && count > 1;
            boolean mergeRight = b.right().size() == 1 && count > 1;
            for (int i = 0; i < count; i++) {
                rows.add(new Row(at(b.left(), i), merge(mergeLeft, i), at(b.right(), i), merge(mergeRight, i)));
            }
        }
        return rows;
    }

    private static Map<String, String> at(List<Map<String, String>> courses, int i) {
        return i < courses.size() ? courses.get(i) : Map.of();
    }

    private static Merge merge(boolean merged, int i) {
        if (!merged) {
            return Merge.NONE;
        }
        return i == 0 ? Merge.RESTART : Merge.CONTINUE;
    }

    /**
     * {{s_kod}} etiketli şablon satırını gereken sayıda kopyalayıp doldurur. Kopyalar, satır doldurulmadan önce
     * alınır (dolu satırı kopyalamak etiketleri kaybettirirdi). Ders yoksa şablon satırı silinir.
     */
    private static Set<CTRow> fillCourseRows(XWPFTable table, List<Row> rows) {
        int index = templateRowIndex(table);
        CTTbl ct = table.getCTTbl();
        CTRow template = ct.getTrArray(index);
        if (rows.isEmpty()) {
            // removeRow hem XML satırını hem POI'nin satır listesini siler (sadece XML silinirse liste bozulur).
            table.removeRow(index);
            return Set.of();
        }
        // Kopyalar doğrudan XML'e eklenir (XWPFTable.addRow sonradan yapılan değişiklikleri her zaman yansıtmıyor).
        for (int i = 1; i < rows.size(); i++) {
            ct.insertNewTr(index + i).set(template.copy());
        }
        Set<CTRow> filled = Collections.newSetFromMap(new IdentityHashMap<>());
        for (int i = 0; i < rows.size(); i++) {
            Row row = rows.get(i);
            CTRow ctRow = ct.getTrArray(index + i);
            filled.add(ctRow);
            List<XWPFTableCell> cells = new XWPFTableRow(ctRow, table).getTableCells();
            for (int c = 0; c < cells.size(); c++) {
                boolean left = c < LEFT_CELLS;
                fillCell(cells.get(c), left ? row.left() : row.right(), left ? row.leftMerge() : row.rightMerge());
            }
        }
        return filled;
    }

    private static int templateRowIndex(XWPFTable table) {
        List<XWPFTableRow> rows = table.getRows();
        for (int i = 0; i < rows.size(); i++) {
            if (rows.get(i).getTableCells().stream().anyMatch(c -> c.getText().contains("{{s_kod}}"))) {
                return i;
            }
        }
        throw new IllegalStateException("Word şablonunda {{s_kod}} etiketli ders satırı yok");
    }

    // Birleşik hücrenin devamında yazı olmaz (Word sadece ilk hücrenin yazısını gösterir); etiketler boşaltılır.
    private static void fillCell(XWPFTableCell cell, Map<String, String> values, Merge merge) {
        Map<String, String> shown = merge == Merge.CONTINUE ? Map.of() : values;
        cell.getParagraphs().forEach(p -> fillParagraph(p, shown));
        if (merge != Merge.NONE) {
            CTTcPr pr = cell.getCTTc().isSetTcPr() ? cell.getCTTc().getTcPr() : cell.getCTTc().addNewTcPr();
            // RESTART: birleşik hücrenin ilki; CONTINUE: üstteki hücreyle birleşir.
            (pr.isSetVMerge() ? pr.getVMerge() : pr.addNewVMerge())
                    .setVal(merge == Merge.RESTART ? STMerge.RESTART : STMerge.CONTINUE);
        }
    }

    /**
     * Paragraftaki etiketleri değerleriyle değiştirir. Word bir etiketi birden çok parçaya ("run") bölebilir
     * ("{{ad" + "Soyad}}"); etiketin kapladığı parçalar bulunur, değer ilk parçaya yazılır, diğer parçalardaki etiket
     * kalıntısı silinir. Etiketin dışındaki yazıya ve biçime (kalın, boyut) dokunulmaz. Bilinmeyen etiket boş yazılır.
     */
    static void fillParagraph(XWPFParagraph p, Map<String, String> values) {
        int from = 0;
        while (true) {
            List<XWPFRun> runs = p.getRuns();
            StringBuilder full = new StringBuilder();
            int[] starts = new int[runs.size()];
            for (int i = 0; i < runs.size(); i++) {
                starts[i] = full.length();
                full.append(textOf(runs.get(i)));
            }
            Matcher m = TAG.matcher(full);
            if (!m.find(from)) {
                return;
            }
            String value = values.getOrDefault(m.group(1), "");
            if (value == null) {
                value = "";
            }
            int first = runAt(starts, m.start());
            int last = runAt(starts, m.end() - 1);
            String before = textOf(runs.get(first)).substring(0, m.start() - starts[first]);
            String after = textOf(runs.get(last)).substring(m.end() - starts[last]);
            if (first == last) {
                setText(runs.get(first), before + value + after);
            } else {
                setText(runs.get(first), before + value);
                for (int i = first + 1; i < last; i++) {
                    setText(runs.get(i), "");
                }
                setText(runs.get(last), after);
            }
            // Arama yazılan değerin arkasından sürer: değerin içinde "{{" geçse bile etiket sanılmaz.
            from = m.start() + value.length();
        }
    }

    // Verilen konumdaki harf hangi parçada (parçaların başlangıç konumları sıralı).
    private static int runAt(int[] starts, int position) {
        int run = 0;
        for (int i = 0; i < starts.length; i++) {
            if (starts[i] <= position) {
                run = i;
            }
        }
        return run;
    }

    // Parçanın yazısı (sekme gibi yazı olmayan öğeler hariç, sadece <w:t> metinleri).
    private static String textOf(XWPFRun run) {
        StringBuilder text = new StringBuilder();
        for (CTText t : run.getCTR().getTList()) {
            text.append(t.getStringValue());
        }
        return text.toString();
    }

    // Parçanın bütün <w:t> metinleri silinip tek metin yazılır (baştaki/sondaki boşluklar korunur).
    private static void setText(XWPFRun run, String text) {
        CTR ctr = run.getCTR();
        for (int i = ctr.sizeOfTArray() - 1; i >= 0; i--) {
            ctr.removeT(i);
        }
        run.setText(text);
    }

    /**
     * Şablonda doldurulacak yerler sarı yazı + kırmızı vurguyla işaretli; çıktı yazdırılacağı için temizlenir. Vurgu
     * sadece yazı parçalarında değil paragraf işaretlerinde de var; bu yüzden belgenin XML'inde vurgulu bütün
     * biçimlerden (w:rPr) vurgu ve yazı rengi silinir (sarı yazı vurgusuz okunmaz, renk varsayılana yani siyaha döner).
     */
    private static void clearHighlights(XWPFDocument doc) {
        // 1) Belge baştan sona gezilir, vurgusu olan biçimler (vurgunun üst öğesi) toplanır. Gezerken silinmez:
        //    silmek imlecin yerini kaydırırdı.
        List<XmlObject> marked = new ArrayList<>();
        try (XmlCursor cursor = doc.getDocument().newCursor()) {
            while (cursor.hasNextToken()) {
                if (cursor.toNextToken().isStart() && HIGHLIGHT.equals(cursor.getName())) {
                    try (XmlCursor parent = cursor.newCursor()) {
                        parent.toParent();
                        marked.add(parent.getObject());
                    }
                }
            }
        }
        // 2) Toplanan biçimlerden vurgu ve yazı rengi silinir.
        for (XmlObject props : marked) {
            for (QName name : List.of(HIGHLIGHT, COLOR)) {
                for (XmlObject child : props.selectChildren(name)) {
                    try (XmlCursor c = child.newCursor()) {
                        c.removeXml();
                    }
                }
            }
        }
    }

    /**
     * Gövdedeki ve tablo hücrelerindeki bütün paragraflar. Satırlar XML'den yeniden okunur: XML'e doğrudan eklenen
     * ders satırları POI'nin hazır satır listesinde (table.getRows) yoktur.
     */
    private static List<XWPFParagraph> allParagraphs(XWPFDocument doc, Set<CTRow> skipRows) {
        List<XWPFParagraph> paragraphs = new ArrayList<>(doc.getParagraphs());
        for (XWPFTable table : doc.getTables()) {
            for (CTRow ctRow : table.getCTTbl().getTrList()) {
                if (skipRows.contains(ctRow)) {
                    continue;
                }
                for (XWPFTableCell cell : new XWPFTableRow(ctRow, table).getTableCells()) {
                    paragraphs.addAll(cell.getParagraphs());
                }
            }
        }
        return paragraphs;
    }
}
