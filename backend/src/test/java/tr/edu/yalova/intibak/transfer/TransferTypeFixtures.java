package tr.edu.yalova.intibak.transfer;

import java.time.Instant;

import org.springframework.test.util.ReflectionTestUtils;

/** Testlerde kullanılan hazır kayıt türleri (V21'deki ilk iki tür, aynı kimliklerle). */
public final class TransferTypeFixtures {

    public static final Long YATAY_ID = 1L;
    public static final Long DGS_ID = 2L;

    private TransferTypeFixtures() {
    }

    public static TransferType yatay() {
        return withId(new TransferType("Yatay geçiş", ClassRule.BY_CREDIT, null, null, "Sistem", Instant.EPOCH),
                YATAY_ID);
    }

    public static TransferType dgs() {
        return withId(new TransferType("Dikey geçiş (DGS)", ClassRule.FIXED, 3, 5, "Sistem", Instant.EPOCH), DGS_ID);
    }

    public static TransferType withId(TransferType type, Long id) {
        ReflectionTestUtils.setField(type, "id", id);
        return type;
    }
}
