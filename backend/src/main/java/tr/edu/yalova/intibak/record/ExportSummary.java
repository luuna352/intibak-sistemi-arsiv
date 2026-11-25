package tr.edu.yalova.intibak.record;

import java.time.Instant;

/** Bir Word çıktısının dosyasız özeti: kaçıncı çıktı, dosya adı, boyut, aktaranın adı (fiş mantığı) ve zamanı. */
public record ExportSummary(Long id, int version, String fileName, long sizeBytes, String createdByName,
        Instant createdAt) {
}
