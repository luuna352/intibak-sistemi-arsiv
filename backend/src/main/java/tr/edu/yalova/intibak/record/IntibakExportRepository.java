package tr.edu.yalova.intibak.record;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Word çıktıları. Liste sorgusu dosya baytlarını okumaz; dosya sadece indirilirken yüklenir. */
public interface IntibakExportRepository extends JpaRepository<IntibakExport, Long> {

    /** Kaydın Word çıktılarının dosyasız özetleri, en yenisi üstte. */
    @Query("select new tr.edu.yalova.intibak.record.ExportSummary("
            + "e.id, e.version, e.fileName, e.sizeBytes, e.createdByName, e.createdAt) "
            + "from IntibakExport e where e.recordId = :recordId order by e.version desc")
    List<ExportSummary> summaries(@Param("recordId") Long recordId);

    /** Kaydın şimdiye kadarki en büyük çıktı numarası (hiç çıktı yoksa 0); yeni çıktı bunun bir fazlası olur. */
    @Query("select coalesce(max(e.version), 0) from IntibakExport e where e.recordId = :recordId")
    int maxVersion(@Param("recordId") Long recordId);

    // Çıktı başka bir kayda aitse bulunmaz (adresteki kayıt numarasıyla birlikte aranır).
    Optional<IntibakExport> findByIdAndRecordId(Long id, Long recordId);
}
