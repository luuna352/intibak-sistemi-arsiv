package tr.edu.yalova.intibak.record;

import java.nio.charset.StandardCharsets;
import java.util.List;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import tr.edu.yalova.intibak.user.UserService;
import tr.edu.yalova.intibak.common.EditVersion;

/**
 * İntibak kayıtları. Giriş gerektirir (SecurityConfig: /api/** authenticated). Silme endpoint'i bilerek yok:
 * kayıt sadece iptal edilir ve geri alınabilir.
 */
@RestController
@RequestMapping("/api/records")
public class RecordController {

    private final RecordService service;
    private final UserService userService;
    private final RecordWordService wordService;

    public RecordController(RecordService service, UserService userService, RecordWordService wordService) {
        this.service = service;
        this.userService = userService;
        this.wordService = wordService;
    }

    // .docx dosyalarının resmi içerik türü.
    static final MediaType DOCX =
            MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.wordprocessingml.document");

    /** /api/records?q=ayşe&includeCancelled=true */
    @GetMapping
    public List<RecordService.ListItem> list(@RequestParam(required = false) String q,
            @RequestParam(defaultValue = "false") boolean includeCancelled) {
        return service.list(q, includeCancelled);
    }

    /** Aynı TC'li diğer kayıtları sorgulamak için gövde (KVKK: TC Kimlik No URL'de ve erişim loglarında görünmez). */
    public record SameStudentRequest(String tcNo, Long excludeId) {
    }

    /** POST /api/records/same-student: aynı TC'li diğer kayıtlar (formdaki "diğer kayıtlar" kutusu). */
    @PostMapping("/same-student")
    public List<RecordService.ListItem> sameStudent(@RequestBody(required = false) SameStudentRequest body) {
        if (body == null) {
            return List.of();
        }
        return service.sameStudent(body.tcNo(), body.excludeId());
    }

    @GetMapping("/status-counts")
    public List<RecordService.StatusCount> statusCounts() {
        return service.statusCounts();
    }

    /** Önizleme: formu kaydetmeden notları, sayılan krediyi ve sınıfı hesaplar (veritabanına yazmaz). */
    @PostMapping("/evaluate")
    public RecordService.Evaluation evaluate(@RequestBody RecordService.Input body) {
        return service.evaluate(body);
    }

    @GetMapping("/{id}")
    public RecordService.Detail get(@PathVariable long id) {
        return service.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RecordService.Detail create(@RequestBody RecordService.Input body, Authentication authentication) {
        return service.create(body, userService.displayNameOf(authentication));
    }

    @PutMapping("/{id}")
    public RecordService.Detail update(@PathVariable long id, @RequestBody RecordService.Input body,
            Authentication authentication) {
        EditVersion.require(body.version());
        return service.update(id, body, userService.displayNameOf(authentication));
    }

    /** "Düzenlemeyi Aç": Word çıktısı alınmış kaydın kilidini açar; açan ve zaman kaydedilir. */
    @PostMapping("/{id}/unlock")
    public RecordService.Detail unlock(@PathVariable long id, Authentication authentication) {
        return service.unlock(id, userService.displayNameOf(authentication));
    }

    @PostMapping("/{id}/cancel")
    public RecordService.Detail cancel(@PathVariable long id, Authentication authentication) {
        return service.cancel(id, userService.displayNameOf(authentication));
    }

    /**
     * "Word'e aktar": kaydın kaydedilmiş halinden resmi formu üretir, dosyayı indirir ve kaydı "Word'e aktarıldı"
     * yapar. Durum değiştirdiği için GET değil POST (CSRF korumalı). Dosya adı Türkçe harf içerebilir: UTF-8.
     * Üretilen dosya ayrıca arşive yazılır (V18).
     */
    @PostMapping("/{id}/word")
    public ResponseEntity<byte[]> word(@PathVariable long id, Authentication authentication) {
        RecordWordService.Export export = wordService.export(id, userService.displayNameOf(authentication));
        return ResponseEntity.ok()
                .contentType(DOCX)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(export.fileName(), StandardCharsets.UTF_8).build().toString())
                .body(export.data());
    }

    /** Kaydın önceki Word çıktıları (formdaki "Word çıktıları" listesi). */
    @GetMapping("/{id}/exports")
    public List<ExportSummary> exports(@PathVariable long id) {
        return wordService.exports(id);
    }

    /** Arşivdeki bir Word çıktısını indirir (dosya üretildiği gibi; kayıt sonra değişmiş olabilir). */
    @GetMapping("/{id}/exports/{exportId}/file")
    public ResponseEntity<byte[]> exportFile(@PathVariable long id, @PathVariable long exportId) {
        IntibakExport export = wordService.exportFile(id, exportId);
        return ResponseEntity.ok()
                .contentType(DOCX)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(export.getFileName(), StandardCharsets.UTF_8).build().toString())
                .body(export.getData());
    }

    /** Arşivdeki bir Word çıktısını siler (kayıt kilitli ya da iptal değilse). */
    @DeleteMapping("/{id}/exports/{exportId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteExport(@PathVariable long id, @PathVariable long exportId) {
        wordService.deleteExport(id, exportId);
    }

    @PostMapping("/{id}/restore")
    public RecordService.Detail restore(@PathVariable long id, Authentication authentication) {
        return service.restore(id, userService.displayNameOf(authentication));
    }
}
