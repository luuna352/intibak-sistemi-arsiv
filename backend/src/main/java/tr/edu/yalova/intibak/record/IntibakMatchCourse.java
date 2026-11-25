package tr.edu.yalova.intibak.record;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

import tr.edu.yalova.intibak.curriculum.CourseLanguage;
import tr.edu.yalova.intibak.grade.YalovaGrade;

/** Eşleştirme satırındaki bir ders. Yalova dersi de plandan METİN olarak kopyalanır (fatura mantığı). */
@Entity
@Table(name = "intibak_match_course")
public class IntibakMatchCourse {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "match_id")
    private IntibakMatch match;

    @Column(nullable = false)
    private int position;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private MatchSide side;

    @Column(length = 20)
    private String code;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(precision = 4, scale = 1)
    private BigDecimal credit;

    @Column(precision = 4, scale = 1)
    private BigDecimal ects;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 2)
    private CourseLanguage language;

    @Column(length = 10)
    private String grade;

    // V19: karşı ders öğrencinin ders listesindeki hangi dersten geldi (dersin kimliği; liste sırası değişse de aynı
    // derse bağlı kalır). Listeden seçilmediyse ya da ders listeden silindiyse boş. semester: o dersin yarıyılı (V14).
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "source_course_id")
    private IntibakSourceCourse sourceCourse;

    @Column(length = 20)
    private String semester;

    // V17: karşı dersin notunun kaydetme anındaki Yalova karşılığı (Yalova dersinde ve çevrilemediyse boş).
    @Enumerated(EnumType.STRING)
    @Column(name = "converted_grade", length = 2)
    private YalovaGrade convertedGrade;

    // Kural 5: dersin içeriği, konu konu (V10). Dersle birlikte kaydedilir, listeden çıkan konu silinir.
    @OneToMany(mappedBy = "course", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position")
    private List<IntibakMatchTopic> topics = new ArrayList<>();

    protected IntibakMatchCourse() {
    }

    public IntibakMatchCourse(int position, MatchSide side, String code, String name, BigDecimal credit,
            BigDecimal ects, CourseLanguage language, String grade) {
        this.position = position;
        this.side = side;
        this.code = code;
        this.name = name;
        this.credit = credit;
        this.ects = ects;
        this.language = language;
        this.grade = grade;
    }

    void attachTo(IntibakMatch match) {
        this.match = match;
    }

    /** Karşı dersin öğrencinin ders listesindeki dersi ve yarıyılı (listeden seçilmediyse ders null). */
    void linkToSource(IntibakSourceCourse sourceCourse, String semester) {
        this.sourceCourse = sourceCourse;
        this.semester = semester;
    }

    /** Kaydetme anındaki not çevirisini saklar (RecordService.prepare). */
    void storeConvertedGrade(YalovaGrade grade) {
        this.convertedGrade = grade;
    }

    public YalovaGrade getConvertedGrade() {
        return convertedGrade;
    }

    public IntibakSourceCourse getSourceCourse() {
        return sourceCourse;
    }

    public String getSemester() {
        return semester;
    }

    /** Konuları ekrandaki haliyle değiştirir. */
    public void replaceTopics(List<IntibakMatchTopic> newTopics) {
        topics.clear();
        for (IntibakMatchTopic topic : newTopics) {
            topic.attachTo(this);
            topics.add(topic);
        }
    }

    public List<IntibakMatchTopic> getTopics() {
        return topics;
    }

    public MatchSide getSide() {
        return side;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public BigDecimal getCredit() {
        return credit;
    }

    public BigDecimal getEcts() {
        return ects;
    }

    public CourseLanguage getLanguage() {
        return language;
    }

    public String getGrade() {
        return grade;
    }
}
