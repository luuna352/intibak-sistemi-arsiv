package tr.edu.yalova.intibak.curriculum;

import java.util.Locale;

/**
 * Seçmeli havuzu dersinin türü (V22). Teknik: bölümün teknik seçmelileri ("5-6. yarıyıl teknik seçmeli",
 * "7-8. yarıyıl teknik seçmeli"). Sosyal: bölüm dışı seçmeliler; eski planlarda "sosyal seçmeli", 2025-2026 planında
 * "üniversite seçmeli" adıyla aynı dersler (SSD101...). Yarıyıl dersleri (zorunlu ya da "BSM4XX Teknik Seçmeli Ders"
 * gibi yer tutucular) havuz dersi olmadığı için türü yoktur.
 */
public enum ElectiveType {
    TEKNIK,
    SOSYAL;

    private static final Locale TR = Locale.forLanguageTag("tr-TR");

    /**
     * Excel'de tür sütunu yok; tür havuzun adından okunur: adında "teknik" geçen havuz teknik, diğerleri sosyal
     * seçmelidir. Ekranda tür ayrıca değiştirilebilir. Yarıyıl dersinin (semester dolu) türü yoktur: null.
     */
    public static ElectiveType of(Integer semester, String groupName) {
        if (semester != null) {
            return null;
        }
        return groupName != null && groupName.toLowerCase(TR).contains("teknik") ? TEKNIK : SOSYAL;
    }
}
