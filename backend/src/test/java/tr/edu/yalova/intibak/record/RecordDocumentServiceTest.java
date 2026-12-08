package tr.edu.yalova.intibak.record;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import tr.edu.yalova.intibak.common.BadRequestException;
import tr.edu.yalova.intibak.common.NotFoundException;
import tr.edu.yalova.intibak.curriculum.CurriculumPlanRepository;
import tr.edu.yalova.intibak.grade.GradeTableRepository;
import tr.edu.yalova.intibak.setting.ActiveYearService;
import tr.edu.yalova.intibak.transfer.TransferTypeFixtures;
import tr.edu.yalova.intibak.transfer.TransferTypeRepository;

/** Kayıt belgeleri: dosya türü kontrolü, değiştirme, "içerikler transkriptte" ve aynı öğrencinin diğer kayıtları. */
class RecordDocumentServiceTest {

    private static final Instant NOW = Instant.parse("2026-11-23T10:00:00Z");
    // Resmi algoritmayı geçen örnek numara (gerçek bir kişiye ait değil).
    private static final String VALID_TC = "10000000146";
    private static final byte[] PDF = TestPdfs.onePage("deneme");

    private IntibakRecordRepository records;
    private IntibakDocumentRepository documents;
    private RecordDocumentService service;
    private IntibakRecord record;

    @BeforeEach
    void setUp() {
        records = mock(IntibakRecordRepository.class);
        documents = mock(IntibakDocumentRepository.class);
        service = new RecordDocumentService(records, documents, Clock.fixed(NOW, ZoneOffset.UTC));
        record = new IntibakRecord(RecordService.validate(input("Ankara Üniversitesi"), TransferTypeFixtures.yatay()), "Üye 1", NOW);
        when(records.findById(1L)).thenReturn(Optional.of(record));
        when(documents.summaries(1L)).thenReturn(List.of());
    }

    private static RecordService.Input input(String university) {
        return new RecordService.Input(VALID_TC, "Deneme Öğrenci", TransferTypeFixtures.YATAY_ID, university, "Mühendislik Fakültesi",
                LocalDate.of(2026, 9, 15), null, null, null, null, List.of(), null, null, true);
    }

    @Test
    void onlyRealPdfOrDocxIsAccepted() {
        // UP-05: büyük harf uzantı (.PDF / .DOCX) geçerli imza ile kabul edilir.
        assertThat(RecordDocumentService.contentTypeOf("transkript.PDF", PDF)).isEqualTo("application/pdf");
        assertThat(RecordDocumentService.contentTypeOf("icerik.docx", "PK\u0003\u0004".getBytes(StandardCharsets.ISO_8859_1)))
                .contains("wordprocessingml");
        assertThat(RecordDocumentService.contentTypeOf("ICERIK.DOCX", "PK\u0003\u0004".getBytes(StandardCharsets.ISO_8859_1)))
                .contains("wordprocessingml");
        // Adı .pdf ama içi PDF değil.
        assertThatThrownBy(() -> RecordDocumentService.contentTypeOf("sahte.pdf", "merhaba".getBytes(StandardCharsets.UTF_8)))
                .isInstanceOf(BadRequestException.class);
        // UP-03 / SEC-10: .pdf uzantılı ama içi ZIP (PK) baytları -> 400.
        assertThatThrownBy(() -> RecordDocumentService.contentTypeOf("sahte.pdf",
                "PK\u0003\u0004".getBytes(StandardCharsets.ISO_8859_1)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Sadece PDF ya da DOCX");
        // UP-04 / SEC-10: .docx uzantılı ama içi %PDF baytları -> 400.
        assertThatThrownBy(() -> RecordDocumentService.contentTypeOf("sahte.docx", PDF))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Sadece PDF ya da DOCX");
        // UP-06: eski .doc dosyası reddedilir.
        assertThatThrownBy(() -> RecordDocumentService.contentTypeOf("eski.doc", PDF))
                .hasMessageContaining("Eski Word");
        assertThatThrownBy(() -> RecordDocumentService.contentTypeOf("resim.png", PDF))
                .hasMessageContaining("Sadece PDF ya da DOCX");
    }

    /** UP-07, UP-08, UP-09: boş dosya reddedilir, tam 30 MB kabul edilir, 30 MB + 1 bayt reddedilir. */
    @Test
    void fileSizeBoundariesAreEnforced() {
        // UP-07: 0 bayt ve null reddedilir.
        assertThatThrownBy(() -> RecordDocumentService.contentTypeOf("bos.pdf", new byte[0]))
                .isInstanceOf(BadRequestException.class).hasMessage("Dosya boş.");
        assertThatThrownBy(() -> RecordDocumentService.contentTypeOf("bos.pdf", null))
                .isInstanceOf(BadRequestException.class).hasMessage("Dosya boş.");

        // UP-08: tam 30 MB (31 457 280 bayt) geçerli PDF kabul edilir.
        byte[] exactMax = new byte[(int) RecordDocumentService.MAX_BYTES];
        System.arraycopy(PDF, 0, exactMax, 0, PDF.length);
        assertThat(RecordDocumentService.contentTypeOf("tam30mb.pdf", exactMax)).isEqualTo("application/pdf");

        // UP-09: 30 MB + 1 bayt reddedilir.
        byte[] overMax = new byte[(int) RecordDocumentService.MAX_BYTES + 1];
        System.arraycopy(PDF, 0, overMax, 0, PDF.length);
        assertThatThrownBy(() -> RecordDocumentService.contentTypeOf("buyuk.pdf", overMax))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("30 MB");
    }

    /** UP-11, UP-12, SEC-11: klasör yolu / path traversal temizlenir, 300 karakterlik ad uzantıyı koruyarak 255'e kısalır. */
    @Test
    void fileNameLosesFolderPathTraversalAndTruncatesSafely() {
        assertThat(RecordDocumentService.cleanName("C:\\Users\\x\\Belgeler\\transkript.pdf")).isEqualTo("transkript.pdf");
        assertThat(RecordDocumentService.cleanName("a/b/icerik.docx")).isEqualTo("icerik.docx");
        // SEC-11: path traversal sadece son dosya adını bırakır.
        assertThat(RecordDocumentService.cleanName("../../etc/passwd.pdf")).isEqualTo("passwd.pdf");
        assertThat(RecordDocumentService.cleanName("..\\..\\Windows\\win.pdf")).isEqualTo("win.pdf");
        assertThat(RecordDocumentService.cleanName("trans\r\nkript\t.pdf")).isEqualTo("transkript.pdf");
        assertThatThrownBy(() -> RecordDocumentService.cleanName("  ")).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> RecordDocumentService.cleanName("\r\n")).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> RecordDocumentService.cleanName(null)).isInstanceOf(BadRequestException.class);

        // UP-12: tam 255 karakter korunur; 300 karakter sondan 255 karakter alınarak uzantıyı korur.
        String exact255 = "a".repeat(251) + ".pdf";
        assertThat(RecordDocumentService.cleanName(exact255)).hasSize(255).endsWith(".pdf");
        String long300 = "b".repeat(296) + ".pdf";
        assertThat(long300).hasSize(300);
        String truncated = RecordDocumentService.cleanName(long300);
        assertThat(truncated).hasSize(255).endsWith(".pdf");
    }

    /** SEC-11: upload işlemi path traversal dosya adını temizleyip veritabanına yalnızca dosya adıyla kaydeder. */
    @Test
    void uploadStoresSanitizedNameWithoutPathTraversal() {
        when(documents.findByRecordIdAndKind(1L, DocumentKind.TRANSCRIPT)).thenReturn(Optional.empty());
        org.mockito.ArgumentCaptor<IntibakDocument> saved = org.mockito.ArgumentCaptor.forClass(IntibakDocument.class);

        service.upload(1L, DocumentKind.TRANSCRIPT, "../../etc/passwd.pdf", PDF, "Üye 1");

        verify(documents).save(saved.capture());
        assertThat(saved.getValue().getFileName()).isEqualTo("passwd.pdf");
    }

    /** SEC-10 / UP-16: %PDF ile başlayıp sonu kesik bozuk PDF okunurken 500 değil BadRequestException (400) döner. */
    @Test
    void corruptedPdfRejectedCleanlyWhenReadingSections() {
        byte[] truncated = "%PDF-1.7 deneme".getBytes(StandardCharsets.US_ASCII);
        IntibakDocument broken = new IntibakDocument(1L, DocumentKind.CONTENT, "bozuk.pdf", "application/pdf",
                truncated, "Üye 1", NOW);
        when(documents.findByRecordIdAndKind(1L, DocumentKind.CONTENT)).thenReturn(Optional.of(broken));

        assertThatThrownBy(() -> service.sections(1L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("okunamadı");
    }

    @Test
    void secondUploadReplacesTheOldFile() {
        IntibakDocument old = new IntibakDocument(1L, DocumentKind.TRANSCRIPT, "eski.pdf", "application/pdf", PDF,
                "Üye 1", NOW.minusSeconds(60));
        when(documents.findByRecordIdAndKind(1L, DocumentKind.TRANSCRIPT)).thenReturn(Optional.of(old));
        byte[] newer = TestPdfs.onePage("yeni dosya");

        service.upload(1L, DocumentKind.TRANSCRIPT, "yeni.pdf", newer, "Üye 2");

        verify(documents, never()).save(any());
        assertThat(old.getFileName()).isEqualTo("yeni.pdf");
        assertThat(old.getSizeBytes()).isEqualTo(newer.length);
        assertThat(old.getUploadedByName()).isEqualTo("Üye 2");
        assertThat(old.getUploadedAt()).isEqualTo(NOW);
    }

    @Test
    void contentInTranscriptRemovesSeparateContentFileAndUploadingContentClearsIt() {
        IntibakDocument content = new IntibakDocument(1L, DocumentKind.CONTENT, "icerik.pdf", "application/pdf", PDF,
                "Üye 1", NOW);
        when(documents.findByRecordIdAndKind(1L, DocumentKind.CONTENT)).thenReturn(Optional.of(content));

        service.setContentInTranscript(1L, true);
        assertThat(record.isContentInTranscript()).isTrue();
        verify(documents).delete(content);

        when(documents.findByRecordIdAndKind(1L, DocumentKind.CONTENT)).thenReturn(Optional.empty());
        service.upload(1L, DocumentKind.CONTENT, "icerik.pdf", PDF, "Üye 1");
        assertThat(record.isContentInTranscript()).isFalse();
    }

    @Test
    void cancelledRecordTakesNoDocuments() {
        record.cancel("Üye 1", NOW);
        assertThatThrownBy(() -> service.upload(1L, DocumentKind.TRANSCRIPT, "t.pdf", PDF, "Üye 1"))
                .hasMessageContaining("İptal edilmiş");
    }

    @Test
    void lockedRecordTakesNoDocuments() {
        record.markExported("Üye 1", NOW);
        assertThatThrownBy(() -> service.upload(1L, DocumentKind.TRANSCRIPT, "t.pdf", PDF, "Üye 1"))
                .hasMessageContaining("Düzenlemeyi Aç");
    }

    @Test
    void sectionsComeFromTranscriptWhenContentIsInsideIt() throws IOException {
        record.setContentInTranscript(true);
        IntibakDocument transcript = new IntibakDocument(1L, DocumentKind.TRANSCRIPT, "transkript.docx",
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                docx("Transkript", "BİL101 Programlamaya Giriş", "Değişkenler", "Döngüler"), "Üye 1", NOW);
        when(documents.findByRecordIdAndKind(1L, DocumentKind.TRANSCRIPT)).thenReturn(Optional.of(transcript));

        RecordDocumentService.Sections sections = service.sections(1L);

        assertThat(sections.fileName()).isEqualTo("transkript.docx");
        assertThat(sections.sections()).anySatisfy(s -> {
            assertThat(s.code()).isEqualTo("BİL101");
            assertThat(s.content()).isEqualTo("Değişkenler\nDöngüler");
        });
    }

    @Test
    void missingContentDocumentIsReported() {
        when(documents.findByRecordIdAndKind(1L, DocumentKind.CONTENT)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.sections(1L))
                .isInstanceOf(NotFoundException.class)
                .hasMessageContaining("Ders içerik belgesi yüklenmemiş");
    }

    @Test
    void sameStudentListsOtherRecordsWithSameTc() {
        IntibakRecord first = new IntibakRecord(RecordService.validate(input("Birinci Üniversite"), TransferTypeFixtures.yatay()), "Üye 1", NOW);
        IntibakRecord second = new IntibakRecord(RecordService.validate(input("İkinci Üniversite"), TransferTypeFixtures.yatay()), "Üye 1", NOW);
        when(records.findByTcNoOrderByCreatedAtAsc(VALID_TC)).thenReturn(List.of(first, second));
        RecordService recordService = new RecordService(records, mock(GradeTableRepository.class),
                mock(CurriculumPlanRepository.class), mock(TransferTypeRepository.class), mock(ActiveYearService.class),
                Clock.fixed(NOW, ZoneOffset.UTC));

        assertThat(recordService.sameStudent("100 000 001 46", null))
                .extracting(RecordService.ListItem::university)
                .containsExactly("Birinci Üniversite", "İkinci Üniversite");
        // Geçersiz TC (yazılırken yarım numara): sorgu yapılmaz.
        assertThat(recordService.sameStudent("12345", null)).isEmpty();
    }

    /** UP-13: Türkçe harfli dosya adı bozulmadan saklanır. */
    @Test
    void preservesTurkishCharactersInUploadedFileName() {
        when(documents.findByRecordIdAndKind(1L, DocumentKind.CONTENT)).thenReturn(Optional.empty());
        ArgumentCaptor<IntibakDocument> saved = ArgumentCaptor.forClass(IntibakDocument.class);
        service.upload(1L, DocumentKind.CONTENT, "İçerik Belgesi ĞÜŞÖÇ.pdf", PDF, "Üye 1");
        verify(documents).save(saved.capture());
        assertThat(saved.getValue().getFileName()).isEqualTo("İçerik Belgesi ĞÜŞÖÇ.pdf");
    }

    /** UP-18: aynı türden ikinci belge yüklendiğinde öncekinin üzerine yazılır, yeni kayıt açılmaz. */
    @Test
    void uploadingSameKindReplacesExistingDocument() {
        IntibakDocument existing = new IntibakDocument(1L, DocumentKind.TRANSCRIPT, "eski.pdf", "application/pdf", PDF,
                "Üye 1", NOW);
        when(documents.findByRecordIdAndKind(1L, DocumentKind.TRANSCRIPT)).thenReturn(Optional.of(existing));

        service.upload(1L, DocumentKind.TRANSCRIPT, "yeni.pdf", PDF, "Üye 2");

        assertThat(existing.getFileName()).isEqualTo("yeni.pdf");
        assertThat(existing.getUploadedByName()).isEqualTo("Üye 2");
    }

    // Testte kullanılacak küçük bir DOCX (her satır bir paragraf).
    private static byte[] docx(String... lines) throws IOException {
        try (XWPFDocument doc = new XWPFDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            for (String line : lines) {
                doc.createParagraph().createRun().setText(line);
            }
            doc.write(out);
            return out.toByteArray();
        }
    }
}
