package tr.edu.yalova.intibak.common;

/** Çok fazla başarısız deneme (429 Too Many Requests). */
public class TooManyRequestsException extends RuntimeException {

    public TooManyRequestsException(String message) {
        super(message);
    }
}
