package tr.edu.yalova.intibak.common;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.ErrorResponse;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import tools.jackson.core.JacksonException;
import tools.jackson.core.exc.InputCoercionException;
import tools.jackson.databind.exc.MismatchedInputException;

/**
 * Controller'lardan fırlayan exception'ları JSON hata cevabına çevirir. Cevap biçimi ProblemDetail (RFC 9457):
 * {"status": 400, "detail": "Görünen ad boş olamaz.", ...}. Frontend "detail" alanını ekranda gösterir.
 */
@RestControllerAdvice
public class ApiExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    static final String UNEXPECTED = "Beklenmeyen bir hata oldu; işlem yapılmadı. Tekrar deneyin; sürerse sistem"
            + " sorumlusuna bildirin.";

    // Bozuk istekte alan adı Türkçe gösterilir; listede olmayan alan adı olduğu gibi yazılır.
    private static final Map<String, String> FIELD_LABELS = Map.ofEntries(
            Map.entry("startYear", "Yıl"), Map.entry("academicStartYear", "Eğitim yılı"),
            Map.entry("registrationDate", "Kayıt tarihi"), Map.entry("credit", "Kredi"), Map.entry("ects", "AKTS"),
            Map.entry("theory", "Teorik saat"), Map.entry("practice", "Uygulama saati"),
            Map.entry("semester", "Yarıyıl"), Map.entry("transferTypeId", "Kayıt türü"),
            Map.entry("gradeTableId", "Not dönüşüm tablosu"), Map.entry("planId", "Ders planı"),
            Map.entry("placementClassLevel", "Sınıf"), Map.entry("placementSemester", "Dönem"),
            Map.entry("version", "Kayıt sürümü"), Map.entry("displayName", "Görünen ad"));

    @ExceptionHandler(BadRequestException.class)
    public ProblemDetail badRequest(BadRequestException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, e.getMessage());
    }

    @ExceptionHandler(NotFoundException.class)
    public ProblemDetail notFound(NotFoundException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, e.getMessage());
    }

    @ExceptionHandler(ConflictException.class)
    public ProblemDetail conflict(ConflictException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, e.getMessage());
    }

    // İki istek aynı kaydı aynı anda yazarsa (sürüm kontrolünü ikisi de aynı anda geçti) veritabanına yazarken
    // ikincisi @Version yüzünden reddedilir. Değişiklik kaybolmaz; kullanıcı yenileyip tekrar dener.
    @ExceptionHandler(ObjectOptimisticLockingFailureException.class)
    public ProblemDetail concurrentChange(ObjectOptimisticLockingFailureException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "Bu kayıt aynı anda başka biri tarafından"
                + " değiştirildi. Değişiklikleriniz kaydedilmedi: sayfayı yenileyip tekrar deneyin.");
    }

    @ExceptionHandler(LoginFailedException.class)
    public ProblemDetail loginFailed(LoginFailedException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, e.getMessage());
    }

    // SEC-02: aynı bilgisayardan bir role çok fazla yanlış şifre (LoginRateLimiter).
    @ExceptionHandler(TooManyRequestsException.class)
    public ProblemDetail tooManyRequests(TooManyRequestsException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS, e.getMessage());
    }

    // Yüklenen dosya application.properties'teki sınırı (30 MB) aşarsa Spring bu exception'ı fırlatır.
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ProblemDetail tooLarge(MaxUploadSizeExceededException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Dosya en fazla 30 MB olabilir.");
    }

    // 0.5 (A1, NUM-09, DT-05, AY-07): bozuk JSON, boş gövde, sayı yerine yazı, olmayan tarih (2026-02-30). Spring'in
    // İngilizce genel 400'ü yerine hangi alanın neden okunamadığını söyleyen Türkçe mesaj.
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ProblemDetail unreadable(HttpMessageNotReadableException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, unreadableMessage(e));
    }

    static String unreadableMessage(HttpMessageNotReadableException e) {
        JacksonException json = null;
        for (Throwable t = e; t != null && t != t.getCause(); t = t.getCause()) {
            if (t instanceof JacksonException j) {
                json = j;
                break;
            }
        }
        if (json == null) {
            String text = String.valueOf(e.getMessage());
            return text.startsWith("Required request body is missing") ? "İstek boş geldi; gönderilecek bilgi yok."
                    : "İstek okunamadı: gönderilen bilgi bozuk.";
        }
        String field = fieldOf(json.getPath());
        if (field == null) {
            return "İstek okunamadı: gönderilen bilgi bozuk (JSON biçimi hatalı).";
        }
        String label = "\"" + FIELD_LABELS.getOrDefault(field, field) + "\"";
        // Sayı, alanın tutabileceğinden büyük (örn. yıl için 99999999999).
        if (json instanceof InputCoercionException) {
            return label + " geçersiz: sayı çok büyük.";
        }
        Class<?> type = json instanceof MismatchedInputException m ? m.getTargetType() : null;
        if (type == LocalDate.class) {
            return label + " geçersiz: tarih YYYY-AA-GG biçiminde ve takvimde olan bir gün olmalı (örn. 2026-09-15).";
        }
        if (type == Integer.class || type == int.class || type == Long.class || type == long.class) {
            return label + " geçersiz: tam sayı olmalı.";
        }
        if (type == BigDecimal.class || type == Double.class || type == double.class) {
            return label + " geçersiz: sayı olmalı.";
        }
        if (type != null && type.isEnum()) {
            return label + " geçersiz: listedeki seçeneklerden biri olmalı.";
        }
        return label + " geçersiz.";
    }

    // Yoldaki en içteki alan adı (örn. matches[0].incoming[1].credit -> credit).
    private static String fieldOf(List<JacksonException.Reference> path) {
        for (int i = path.size() - 1; i >= 0; i--) {
            String name = path.get(i).getPropertyName();
            if (name != null) {
                return name;
            }
        }
        return null;
    }

    // Adresteki değer yanlış türde (örn. /api/records/abc).
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ProblemDetail badPathValue(MethodArgumentTypeMismatchException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST,
                "Adresteki \"" + e.getName() + "\" değeri geçersiz.");
    }

    /**
     * 0.5 (API-19): başka yerde yakalanmayan her hata. Kullanıcıya iç ayrıntı (yığın izi, SQL) gitmez; Türkçe genel
     * mesaj gider, ayrıntı sunucu günlüğüne yazılır. Spring'in kendi 4xx hataları (adres yok, yöntem yanlış) kendi
     * durum kodlarıyla kalır; yetki hataları güvenlik katmanına bırakılır (401 / 403).
     */
    @ExceptionHandler(Exception.class)
    public ProblemDetail unexpected(Exception e) throws Exception {
        if (e instanceof AccessDeniedException || e instanceof AuthenticationException) {
            throw e;
        }
        if (e instanceof ErrorResponse response && response.getStatusCode().is4xxClientError()) {
            HttpStatusCode status = response.getStatusCode();
            String detail = switch (status.value()) {
                case 404 -> "İstenen adres bulunamadı.";
                case 405 -> "Bu işlem bu adreste yapılamaz.";
                default -> "İstek geçersiz (HTTP " + status.value() + ").";
            };
            return ProblemDetail.forStatusAndDetail(status, detail);
        }
        log.error("Beklenmeyen hata", e);
        return ProblemDetail.forStatusAndDetail(HttpStatus.INTERNAL_SERVER_ERROR, UNEXPECTED);
    }

    // @Valid ile işaretli istek gövdesindeki kurallar (@NotBlank, @Size ...) tutmazsa: ilk hatanın mesajı döner.
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail invalid(MethodArgumentNotValidException e) {
        String message = e.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(error -> error.getDefaultMessage())
                .orElse("İstek geçersiz.");
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, message);
    }
}
