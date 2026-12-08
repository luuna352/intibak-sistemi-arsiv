package tr.edu.yalova.intibak.record;

import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import tr.edu.yalova.intibak.curriculum.PlanCourse;

/**
 * Ders planındaki Yalova derslerini arama indeksi (V27 anlık görüntü ve eski kayıt yedeği).
 * Önce tam (kod, ad) eşleşmesi aranır; sonra BSM4XX/ÜSDXXX gibi XX yer tutucu olmayan kodla, en son adla aranır.
 * Böylece aynı planda birden çok BSM4XX seçmeli yer tutucusu varken yanlış dersin yarıyıl/saati alınmaz.
 */
final class PlanCourseIndex {

    private static final Locale TR = Locale.forLanguageTag("tr");

    private record CodeName(String code, String name) {
    }

    private final Map<CodeName, PlanCourse> byCodeAndName = new HashMap<>();
    private final Map<String, PlanCourse> byCode = new HashMap<>();
    private final Map<String, PlanCourse> byName = new HashMap<>();

    private PlanCourseIndex(List<PlanCourse> courses) {
        for (PlanCourse pc : courses) {
            String code = upper(pc.getCode());
            String name = upper(pc.getName());
            if (!code.isEmpty() && !name.isEmpty()) {
                byCodeAndName.putIfAbsent(new CodeName(code, name), pc);
            }
            if (!code.isEmpty() && !isPlaceholderCode(code)) {
                byCode.putIfAbsent(code, pc);
            }
            if (!name.isEmpty()) {
                byName.putIfAbsent(name, pc);
            }
        }
    }

    static PlanCourseIndex empty() {
        return new PlanCourseIndex(List.of());
    }

    static PlanCourseIndex of(List<PlanCourse> courses) {
        return courses == null || courses.isEmpty() ? empty() : new PlanCourseIndex(courses);
    }

    PlanCourse find(String code, String name) {
        String normCode = upper(code);
        String normName = upper(name);
        if (!normCode.isEmpty() && !normName.isEmpty()) {
            PlanCourse exact = byCodeAndName.get(new CodeName(normCode, normName));
            if (exact != null) {
                return exact;
            }
        }
        if (!normCode.isEmpty() && !isPlaceholderCode(normCode)) {
            PlanCourse byCodeMatch = byCode.get(normCode);
            if (byCodeMatch != null) {
                return byCodeMatch;
            }
        }
        return normName.isEmpty() ? null : byName.get(normName);
    }

    private static boolean isPlaceholderCode(String normalizedCode) {
        return normalizedCode.contains("XX");
    }

    private static String upper(String text) {
        return text == null ? "" : text.trim().toUpperCase(TR);
    }
}
