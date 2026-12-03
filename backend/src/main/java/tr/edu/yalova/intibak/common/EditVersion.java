package tr.edu.yalova.intibak.common;

/** Ekran açıldığından beri değişmiş veriyi eski bir kopyayla değiştirmeyi engeller. */
public final class EditVersion {
    private EditVersion() {
    }

    public static void require(Long expected) {
        if (expected == null || expected < 0) {
            throw new BadRequestException("Düzenleme sürümü eksik veya geçersiz. Sayfayı yeniden açıp tekrar deneyin.");
        }
    }

    public static void check(Long expected, long current, String subject) {
        require(expected);
        if (expected != current) {
            throw new ConflictException(subject + " siz açtıktan sonra değiştirildi. Değişiklikleriniz kaydedilmedi."
                    + " Girdiğiniz bilgileri koruyup güncel halini yeniden açın.");
        }
    }
}
