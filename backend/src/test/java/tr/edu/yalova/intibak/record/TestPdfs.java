package tr.edu.yalova.intibak.record;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.encryption.AccessPermission;
import org.apache.pdfbox.pdmodel.encryption.StandardProtectionPolicy;

/** Testler için gerçek (açılabilen) PDF baytları. Yükleme PDF'in açılabildiğine baktığı için sahte bayt yetmez. */
final class TestPdfs {

    private TestPdfs() {
    }

    /** Tek boş sayfalı PDF. {@code marker} baytları farklı olsun diye belgenin konusuna yazılır. */
    static byte[] onePage(String marker) {
        return save(false, marker);
    }

    /** Açılış şifresi olan PDF (şifre bilinmeden açılamaz). */
    static byte[] passwordProtected() {
        return save(true, "şifreli");
    }

    private static byte[] save(boolean encrypt, String marker) {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            document.addPage(new PDPage());
            document.getDocumentInformation().setSubject(marker);
            if (encrypt) {
                StandardProtectionPolicy policy = new StandardProtectionPolicy("sahip", "kullanici", new AccessPermission());
                policy.setEncryptionKeyLength(128);
                document.protect(policy);
            }
            document.save(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
