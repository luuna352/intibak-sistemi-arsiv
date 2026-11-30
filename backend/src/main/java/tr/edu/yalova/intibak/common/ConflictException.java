package tr.edu.yalova.intibak.common;

/**
 * İstek, verinin şu anki haliyle çakışıyor (409): örn. kayıt ekran açıldıktan sonra başka biri tarafından değiştirildi.
 * Mesaj Türkçedir ve ekranda gösterilir.
 */
public class ConflictException extends RuntimeException {

    public ConflictException(String message) {
        super(message);
    }
}
