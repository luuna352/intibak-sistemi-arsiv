package tr.edu.yalova.intibak.record;

import java.math.BigDecimal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/**
 * Öğrencinin geldiği üniversitenin not tablosundaki bir satır (V16): harf ve puan aralığı (ör. BB = 73-80). Kayda
 * aittir, transkriptten okunur; hesapta aralığın üst sınırı kullanılır (öğrenci lehine).
 */
@Entity
@Table(name = "intibak_grade_scale")
public class IntibakGradeScale {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "record_id")
    private IntibakRecord record;

    @Column(nullable = false)
    private int position;

    @Column(nullable = false, length = 10)
    private String letter;

    @Column(name = "min_score", precision = 5, scale = 2)
    private BigDecimal minScore;

    @Column(name = "max_score", nullable = false, precision = 5, scale = 2)
    private BigDecimal maxScore;

    protected IntibakGradeScale() {
    }

    public IntibakGradeScale(int position, String letter, BigDecimal minScore, BigDecimal maxScore) {
        this.position = position;
        this.letter = letter;
        this.minScore = minScore;
        this.maxScore = maxScore;
    }

    void attachTo(IntibakRecord record) {
        this.record = record;
    }

    public int getPosition() {
        return position;
    }

    public String getLetter() {
        return letter;
    }

    public BigDecimal getMinScore() {
        return minScore;
    }

    public BigDecimal getMaxScore() {
        return maxScore;
    }
}
