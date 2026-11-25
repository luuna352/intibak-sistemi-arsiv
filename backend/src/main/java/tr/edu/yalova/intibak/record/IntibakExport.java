package tr.edu.yalova.intibak.record;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Kaydın bir Word çıktısı (V18__create_intibak_export.sql): "Word'e aktar" ile üretilen dosya, değişmeden saklanır.
 * IntibakDocument gibi kayda sadece id ile bağlıdır: kayıt açılırken dosya baytları boşuna yüklenmesin; liste baytsız
 * özet sorgusuyla yapılır (IntibakExportRepository).
 */
@Entity
@Table(name = "intibak_export")
public class IntibakExport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "record_id", nullable = false)
    private Long recordId;

    @Column(nullable = false)
    private int version;

    @Column(name = "file_name", nullable = false, length = 255)
    private String fileName;

    @Column(name = "size_bytes", nullable = false)
    private long sizeBytes;

    @Column(nullable = false)
    private byte[] data;

    @Column(name = "created_by_name", nullable = false, length = 200)
    private String createdByName;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected IntibakExport() {
    }

    public IntibakExport(Long recordId, int version, String fileName, byte[] data, String createdByName,
            Instant createdAt) {
        this.recordId = recordId;
        this.version = version;
        this.fileName = fileName;
        this.data = data;
        this.sizeBytes = data.length;
        this.createdByName = createdByName;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public Long getRecordId() {
        return recordId;
    }

    public int getVersion() {
        return version;
    }

    public String getFileName() {
        return fileName;
    }

    public long getSizeBytes() {
        return sizeBytes;
    }

    public byte[] getData() {
        return data;
    }

    public String getCreatedByName() {
        return createdByName;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
