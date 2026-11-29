package tr.edu.yalova.intibak.transfer;

/** Kayıt türünde sınıf/dönem önerisinin nasıl yapıldığı (V21). */
public enum ClassRule {
    /** Sayılan Yalova kredisine göre: 30'dan az 1. sınıf, 30-60 arası 2. sınıf, 60'tan fazla 3. sınıf. */
    BY_CREDIT("Krediye göre"),
    /** Kredi ne olursa olsun aynı sınıf/dönem (ör. DGS: 3. sınıf, 5. dönem). */
    FIXED("Sabit sınıf");

    private final String label;

    ClassRule(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }
}
