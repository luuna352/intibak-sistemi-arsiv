package tr.edu.yalova.intibak.record;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

/** TC Kimlik No doğrulama ve maskeleme testleri (test planı TC-01..TC-14). */
class TcNoTest {

    /** TC-01, TC-02: resmi algoritmayı geçen numaralar kabul edilir. */
    @ParameterizedTest
    @ValueSource(strings = {"10000000146", "11111111110", "12345678950"})
    void validTcNumbersPassChecksum(String tc) {
        assertThat(TcNo.isValid(tc)).isTrue();
    }

    /** TC-03..TC-09, TC-11..TC-13: kontrol hanesi hatalı, 0 ile başlayan, eksik/fazla haneli, harfli ve ASCII dışı. */
    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {
            "99999999999", // TC-03: istek listesindeki geçersiz örnek
            "12345678901", // TC-04: kontrol haneleri tutmuyor
            "10000000147", // TC-05: sadece 11. hane yanlış
            "10000000156", // TC-06: sadece 10. hane yanlış
            "01234567890", // TC-07: ilk hane 0
            "1000000014",  // TC-08: 10 hane (BVA alt sınır)
            "100000001460", // TC-09: 12 hane (BVA üst sınır)
            "1000000014a", // TC-11: harf içeriyor
            "   ",         // TC-12: sadece boşluk
            "\u0661\u0660\u0660\u0660\u0660\u0660\u0660\u0660\u0661\u0664\u0666" // TC-13: Arapça rakamlar
    })
    void invalidTcNumbersAreRejected(String tc) {
        assertThat(TcNo.isValid(tc)).isFalse();
    }

    /** TC-14: listede KVKK maskeleme ilk 3 ve son 3 haneyi bırakır. */
    @Test
    void maskKeepsFirstThreeAndLastThreeDigits() {
        assertThat(TcNo.mask("10000000146")).isEqualTo("100•••••146");
        assertThat(TcNo.mask("12345678901")).isEqualTo("123•••••901");
    }

    /** TC-14 sınır durumları: maskeleme geçerli 11 haneli TC varsayar; null veya 8 karakterden kısa girdide hata verir. */
    @Test
    void maskEdgeCasesForNullAndShortInputs() {
        assertThatThrownBy(() -> TcNo.mask(null)).isInstanceOf(NullPointerException.class);
        assertThatThrownBy(() -> TcNo.mask("")).isInstanceOf(IndexOutOfBoundsException.class);
        assertThatThrownBy(() -> TcNo.mask("1234567")).isInstanceOf(IndexOutOfBoundsException.class);
        assertThat(TcNo.mask("12345678")).isEqualTo("123•••••");
    }
}
