package tr.edu.yalova.intibak.record;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.function.Supplier;

import tr.edu.yalova.intibak.curriculum.CurriculumPlan;
import tr.edu.yalova.intibak.curriculum.CurriculumPlanRepository;
import tr.edu.yalova.intibak.curriculum.PlanCourse;

/**
 * Ders planındaki Yalova derslerini arama indeksi (V27 anlık görüntü ve eski kayıt yedeği).
 * Önce tam (kod, ad) eşleşmesi aranır; sonra BSM4XX/ÜSDXXX gibi XX yer tutucu olmayan kodla, en son adla aranır.
 * Böylece aynı planda birden çok BSM4XX seçmeli yer tutucusu varken yanlış dersin yarıyıl/saati alınmaz.
 * Ders kaydın planında yoksa (ör. sınıf sonradan değişti, eşleşme başka yılın planından seçildi) diğer planlara
 * en yeni yıldan eskiye doğru bakılır (A-14). Orada yalnızca kodu, adı, kredisi ve AKTS'si satırdakiyle birebir aynı
 * ders kabul edilir; yoksa alanlar boş kalır ve komisyon elle yazar (yanlış yarıyıl basmaktan güvenli).
 * Diğer planlar ancak gerektiğinde yüklenir.
 */
final class PlanCourseIndex {

    private static final Locale TR = Locale.forLanguageTag("tr");

    private record CodeName(String code, String name) {
    }

    private final Map<CodeName, PlanCourse> byCodeAndName = new HashMap<>();
    private final Map<String, PlanCourse> byCode = new HashMap<>();
    private final Map<String, PlanCourse> byName = new HashMap<>();
    private Supplier<List<PlanCourseIndex>> others;
    private List<PlanCourseIndex> otherIndexes;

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
        return new PlanCourseIndex(courses == null ? List.of() : courses);
    }

    /** Bu planda bulunamayan ders için diğer planlar (en yeni yıl önce). Planlar ilk gerektiğinde okunur. */
    static PlanCourseIndex withOtherPlans(PlanCourseIndex own, CurriculumPlanRepository plans, Long ownPlanId) {
        own.others = () -> {
            List<PlanCourseIndex> layers = new ArrayList<>();
            for (CurriculumPlan p : plans.findAllByOrderByStartYearAsc()) {
                if (ownPlanId == null || !Objects.equals(p.getId(), ownPlanId)) {
                    layers.add(of(p.getCourses()));
                }
            }
            Collections.reverse(layers);
            return layers;
        };
        return own;
    }

    /**
     * Önce kaydın kendi planında (kod + ad, kod, ad sırasıyla); bulunamazsa diğer planlarda yalnızca kod, ad, kredi ve
     * AKTS birebir aynıysa.
     */
    PlanCourse find(String code, String name, BigDecimal credit, BigDecimal ects) {
        PlanCourse here = findHere(code, name);
        if (here != null || others == null) {
            return here;
        }
        if (otherIndexes == null) {
            otherIndexes = others.get();
        }
        for (PlanCourseIndex other : otherIndexes) {
            PlanCourse pc = other.findExact(code, name);
            if (pc != null && sameNumber(pc.getCredit(), credit) && sameNumber(pc.getEcts(), ects)) {
                return pc;
            }
        }
        return null;
    }

    private PlanCourse findExact(String code, String name) {
        String normCode = upper(code);
        String normName = upper(name);
        return normCode.isEmpty() || normName.isEmpty() ? null : byCodeAndName.get(new CodeName(normCode, normName));
    }

    private static boolean sameNumber(BigDecimal a, BigDecimal b) {
        return a == null ? b == null : b != null && a.compareTo(b) == 0;
    }

    private PlanCourse findHere(String code, String name) {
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
