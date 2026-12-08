package tr.edu.yalova.intibak.record;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.zip.Deflater;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import tr.edu.yalova.intibak.common.ApiExceptionHandler;
import tr.edu.yalova.intibak.common.BadRequestException;
import tr.edu.yalova.intibak.content.ContentDocument;

/**
 * Yükleme sınırları ve bozuk/taranmış belge davranışı (C-01): istek boyutu hatasının cevabı, yazısız PDF ve "zip bomb"
 * DOCX. MockMvc servlet'in multipart sınırlarını (30 MB / 31 MB) uygulamadığı için istek sınırı hata yakalayıcıya
 * doğrudan verilen istisnayla denenir.
 */
class RecordDocumentLimitsTest {

    /** UP-10: istek boyutu sınırı (31 MB) aşılınca Spring'in fırlattığı istisna 400 ve "en fazla 30 MB" mesajına çevrilir. */
    @Test
    void requestOverTheServletLimitBecomes400WithTheThirtyMbMessage() {
        ProblemDetail problem = new ApiExceptionHandler()
                .tooLarge(new MaxUploadSizeExceededException(31L * 1024 * 1024));

        assertThat(problem.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST.value());
        assertThat(problem.getDetail()).isEqualTo("Dosya en fazla 30 MB olabilir.");
    }

    /** UP-15: yazısız (taranmış/resim) PDF yüklenirken kabul edilir, içeriği okunurken "Belgede yazı bulunamadı" der. */
    @Test
    void scannedPdfWithoutTextIsAcceptedOnUploadButHasNoReadableText() {
        byte[] scanned = TestPdfs.onePage("taranmış");

        assertThat(RecordDocumentService.contentTypeOf("taranmis.pdf", scanned)).isEqualTo("application/pdf");
        assertThatThrownBy(() -> ContentDocument.text("taranmis.pdf", scanned))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Belgede yazı bulunamadı");
    }

    /** UP-19: sıkıştırma oranı çok yüksek "zip bomb" DOCX yüklenirken kabul edilir ama okunurken temiz biçimde reddedilir. */
    @Test
    void zipBombDocxIsRejectedCleanlyWhenRead() throws IOException {
        byte[] bomb = zipBomb(200L * 1024 * 1024);
        // Sıkıştırılmış hâli küçük kalmalı (test belleği güvenli).
        assertThat(bomb.length).isLessThan(2 * 1024 * 1024);

        assertThat(RecordDocumentService.contentTypeOf("bomba.docx", bomb)).contains("wordprocessingml");
        assertThatThrownBy(() -> ContentDocument.text("bomba.docx", bomb))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Dosya okunamadı");
        // Reddin nedeni gerçekten POI'nin sıkıştırma oranı korumasıdır (eksik dosya gibi başka bir hata değil).
        assertThatThrownBy(() -> new org.apache.poi.xwpf.usermodel.XWPFDocument(new java.io.ByteArrayInputStream(bomb)))
                .hasMessageContaining("Zip bomb");
    }

    // Tek girdisi `size` bayt tekrarlı veri olan zip; parça parça yazılır, büyük dizi oluşturulmaz.
    private static byte[] zipBomb(long size) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(out)) {
            zip.setLevel(Deflater.BEST_COMPRESSION);
            zip.putNextEntry(new ZipEntry("[Content_Types].xml"));
            byte[] chunk = new byte[1024 * 1024];
            java.util.Arrays.fill(chunk, (byte) 'A');
            for (long written = 0; written < size; written += chunk.length) {
                zip.write(chunk);
            }
            zip.closeEntry();
        }
        return out.toByteArray();
    }
}
