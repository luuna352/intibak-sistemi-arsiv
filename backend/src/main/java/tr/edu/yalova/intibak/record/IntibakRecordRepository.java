package tr.edu.yalova.intibak.record;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

/** İntibak kaydı sorguları. Metot adları Spring Data tarafından SQL'e çevrilir. */
public interface IntibakRecordRepository extends JpaRepository<IntibakRecord, Long> {

    /**
     * Kaydı satırını kilitleyerek okur (Word çıktısı için). Aynı kayda aynı anda iki çıktı alınırsa ikincisi birincinin
     * bitmesini bekler; böylece iki çıktı aynı sürüm numarasını almaz (CC-03).
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from IntibakRecord r where r.id = :id")
    Optional<IntibakRecord> findByIdForUpdate(@Param("id") long id);

    /** Varsayılan liste: iptal edilmemiş kayıtlar, en yenisi üstte. */
    List<IntibakRecord> findByStatusNotOrderByCreatedAtDesc(RecordStatus status);

    /** "İptal edilenleri göster" işaretliyse: tüm kayıtlar, en yenisi üstte. */
    List<IntibakRecord> findAllByOrderByCreatedAtDesc();

    /** Aynı öğrencinin (aynı TC) bütün kayıtları, en eskisi üstte (1., 2. üniversite sırası). */
    List<IntibakRecord> findByTcNoOrderByCreatedAtAsc(String tcNo);

    /** B12 / NF-05: kayıtları belleğe çekmeden veritabanında durum başına sayım yapar. */
    interface StatusProjection {
        RecordStatus getStatus();

        long getCount();
    }

    @Query("select r.status as status, count(r) as count from IntibakRecord r group by r.status")
    List<StatusProjection> countByStatus();
}
