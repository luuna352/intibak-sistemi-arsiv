package tr.edu.yalova.intibak.transfer;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface TransferTypeRepository extends JpaRepository<TransferType, Long> {

    /** Ekleniş sırasıyla (ilk beşi eski sabit listenin sırası). */
    List<TransferType> findAllByOrderByIdAsc();

    /** Her türün kaç kayıtta kullanıldığı: [tür kimliği, kayıt sayısı] (iptal edilenler dahil). */
    @Query("select r.transferType.id, count(r) from IntibakRecord r group by r.transferType.id")
    List<Object[]> recordCounts();
}
