package tr.edu.yalova.intibak.record;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

import tr.edu.yalova.intibak.transfer.TransferType;

/** Bir öğrencinin intibak kaydı (V5__create_intibak_record.sql). Durum değişiklikleri bu sınıfın metotlarıyla olur. */
@Entity
@Table(name = "intibak_record")
public class IntibakRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Değişiklik sayacı (V23): her kaydetmede bir artar. Aynı kaydı iki kişi aynı anda değiştirirse ikincisi
    // reddedilir (RecordService.update); birincinin değişikliği sessizce silinmez.
    @Version
    @Column(name = "version", nullable = false)
    private long version;

    @Column(name = "tc_no", nullable = false, length = 11)
    private String tcNo;

    @Column(name = "full_name", nullable = false, length = 200)
    private String fullName;

    // Ayarlar > Kayıt Türleri'ndeki tür (V21). Tür sonradan pasif yapılsa da kayıtta kalır.
    @ManyToOne(optional = false)
    @JoinColumn(name = "transfer_type_id")
    private TransferType transferType;

    @Column(length = 200)
    private String university;

    @Column(name = "faculty_department", length = 300)
    private String facultyDepartment;

    @Column(name = "registration_date")
    private LocalDate registrationDate;

    // Kural 2b (V9): İngilizce hazırlık durumu ve geldiği bölümün eğitim dili.
    @Enumerated(EnumType.STRING)
    @Column(name = "prep_status", nullable = false, length = 20)
    private PrepStatus prepStatus = PrepStatus.UNKNOWN;

    @Enumerated(EnumType.STRING)
    @Column(name = "department_language", nullable = false, length = 20)
    private DepartmentLanguage departmentLanguage = DepartmentLanguage.UNKNOWN;

    // Değerlendirmede kullanılan not dönüşüm tablosu (PT) ve Yalova ders planı. Sadece id tutulur; plan silinse de
    // eşleştirilen Yalova dersleri aşağıdaki satırlarda metin olarak durur.
    @Column(name = "grade_table_id")
    private Long gradeTableId;

    @Column(name = "plan_id")
    private Long planId;

    // Komisyonun sınıf/dönem kararı (V8). Boşsa sistemin önerisi (MatchCalculator.place) geçerlidir.
    @Column(name = "placement_class_level")
    private Integer placementClassLevel;

    @Column(name = "placement_semester")
    private Integer placementSemester;

    // V17: sistemin kaydetme anındaki yerleşim önerisi (sayılan kredi, sınıf, dönem, gerekçe). countedCredit boşsa
    // kayıt V17'den önce kaydedilmiştir ve saklanmış sonuç yoktur.
    @Column(name = "counted_credit", precision = 6, scale = 1)
    private BigDecimal countedCredit;

    @Column(name = "suggested_class_level")
    private Integer suggestedClassLevel;

    @Column(name = "suggested_semester")
    private Integer suggestedSemester;

    @Column(name = "placement_reason", length = 300)
    private String placementReason;

    // V15: kaydın eğitim-öğretim yılının ilk yılı (2026 = "2026-2027"). Açılışta aktif yıl yazılır, komisyon
    // değiştirebilir; aktif yıl sonradan değişse de bu kayıt (ve Word çıktısı) kendi yılında kalır.
    @Column(name = "academic_start_year", nullable = false)
    private int academicStartYear;

    // V13: öğrencinin ders içerikleri transkriptin içinde mi (o zaman ayrı içerik belgesi yüklenmez).
    @Column(name = "content_in_transcript", nullable = false)
    private boolean contentInTranscript;

    // Ders eşleştirme satırları; kayıtla birlikte kaydedilir, listeden çıkan satır silinir.
    @OneToMany(mappedBy = "record", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position")
    private List<IntibakMatch> matches = new ArrayList<>();

    // V14: öğrencinin transkriptindeki bütün dersler (eşleşmeyenler dahil); kayıtla birlikte kaydedilir.
    @OneToMany(mappedBy = "record", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position")
    private List<IntibakSourceCourse> sourceCourses = new ArrayList<>();

    // V16: öğrencinin geldiği üniversitenin not tablosu (harf -> puan aralığı); kayıtla birlikte kaydedilir.
    @OneToMany(mappedBy = "record", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position")
    private List<IntibakGradeScale> gradeScale = new ArrayList<>();

    // V20: Word kilidinin açılışları (kim, ne zaman); en yenisi üstte. Satırlar silinmez.
    @OneToMany(mappedBy = "record", cascade = CascadeType.ALL)
    @OrderBy("unlockedAt desc")
    private List<IntibakUnlock> unlocks = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RecordStatus status;

    @Enumerated(EnumType.STRING)
    @Column(name = "status_before_cancel", length = 20)
    private RecordStatus statusBeforeCancel;

    @Column(name = "created_by_name", nullable = false, length = 200)
    private String createdByName;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_by_name", length = 200)
    private String updatedByName;

    @Column(name = "updated_at")
    private Instant updatedAt;

    protected IntibakRecord() {
    }

    /** Yeni kayıt "Oluşturuluyor" durumunda başlar. */
    public IntibakRecord(StudentInfo info, String createdByName, Instant createdAt) {
        apply(info);
        this.status = RecordStatus.OLUSTURULUYOR;
        this.createdByName = createdByName;
        this.createdAt = createdAt;
    }

    /** Öğrenci bilgileri; kayıt açarken ve değiştirirken aynı alanlar gelir. */
    public record StudentInfo(String tcNo, String fullName, TransferType transferType, String university,
            String facultyDepartment, LocalDate registrationDate, PrepStatus prepStatus,
            DepartmentLanguage departmentLanguage) {
    }

    /** Bilgileri değiştirir; kayıt "Değiştiriliyor" durumuna geçer (Word'e aktarılmış olsa bile yeniden aktarılmalı). */
    public void update(StudentInfo info, String actorName, Instant now) {
        apply(info);
        this.status = RecordStatus.DEGISTIRILIYOR;
        touch(actorName, now);
    }

    /** Word çıktısı alındı: kayıt "Word'e aktarıldı" durumuna geçer (sonraki değişiklik "Değiştiriliyor" yapar). */
    public void markExported(String actorName, Instant now) {
        this.status = RecordStatus.WORDE_AKTARILDI;
        touch(actorName, now);
    }

    /** Word çıktısı alınmış kayıt kilitlidir: "Düzenlemeyi Aç" ile açılmadan değiştirilemez. */
    public boolean isLocked() {
        return status == RecordStatus.WORDE_AKTARILDI;
    }

    /**
     * "Düzenlemeyi Aç": Word kilidi açılır, kayıt "Değiştiriliyor" olur (yeni Word gerekecek). Kimin ne zaman açtığı
     * kaydedilir. Kaydın içeriği değişmediği için "son değiştiren" bilgisi değişmez.
     */
    public void unlock(String actorName, Instant now) {
        unlocks.add(0, new IntibakUnlock(this, actorName, now));
        this.status = RecordStatus.DEGISTIRILIYOR;
    }

    public List<IntibakUnlock> getUnlocks() {
        return unlocks;
    }

    /** "İptal et": kayıt silinmez, listede gizlenir. Önceki durum geri alma için saklanır. */
    public void cancel(String actorName, Instant now) {
        this.statusBeforeCancel = status;
        this.status = RecordStatus.IPTAL;
        touch(actorName, now);
    }

    /** "İptali geri al": kayıt iptalden önceki durumuna döner. */
    public void restore(String actorName, Instant now) {
        this.status = statusBeforeCancel;
        this.statusBeforeCancel = null;
        touch(actorName, now);
    }

    public boolean isCancelled() {
        return status == RecordStatus.IPTAL;
    }

    public boolean isContentInTranscript() {
        return contentInTranscript;
    }

    /** İçerikler transkriptte mi (belgeler bölümündeki kutu). Kaydın durumunu değiştirmez. */
    public void setContentInTranscript(boolean contentInTranscript) {
        this.contentInTranscript = contentInTranscript;
    }

    /** Eşleştirme tablosunu (PT, plan ve satırlar) ekrandaki haliyle değiştirir. */
    public void replaceMatches(Long gradeTableId, Long planId, List<IntibakMatch> newMatches) {
        this.gradeTableId = gradeTableId;
        this.planId = planId;
        matches.clear();
        for (IntibakMatch match : newMatches) {
            match.attachTo(this);
            matches.add(match);
        }
    }

    /**
     * Öğrencinin ders listesini ekrandaki haliyle değiştirir. Listede kalan satırlar aynı nesnelerdir (RecordService
     * kimliğiyle bulup günceller), kimlikleri değişmez; listeden çıkan satır silinir, yeni satır eklenir. Sıra position
     * alanına göre.
     */
    public void replaceSourceCourses(List<IntibakSourceCourse> newCourses) {
        // Nesne kimliğiyle karşılaştırılır (equals yazılmadı): aynı satır nesnesi listede kalır.
        sourceCourses.removeIf(old -> newCourses.stream().noneMatch(c -> c == old));
        for (IntibakSourceCourse course : newCourses) {
            if (sourceCourses.stream().noneMatch(c -> c == course)) {
                course.attachTo(this);
                sourceCourses.add(course);
            }
        }
        sourceCourses.sort(java.util.Comparator.comparingInt(IntibakSourceCourse::getPosition));
    }

    /**
     * Eşleştirme satırlarını siler (PT ve plan aynı kalır). Kayıt değiştirilirken önce eski satırlar silinir; ders
     * listesi kaydedilip yeni dersler kimlik aldıktan sonra yeni satırlar eklenir (RecordService.update).
     */
    public void clearMatches() {
        matches.clear();
    }

    public List<IntibakSourceCourse> getSourceCourses() {
        return sourceCourses;
    }

    /** Öğrencinin not tablosunu ekrandaki haliyle değiştirir (eski satırlar silinir, yenileri eklenir). */
    public void replaceGradeScale(List<IntibakGradeScale> rows) {
        gradeScale.clear();
        for (IntibakGradeScale row : rows) {
            row.attachTo(this);
            gradeScale.add(row);
        }
    }

    public List<IntibakGradeScale> getGradeScale() {
        return gradeScale;
    }

    /** Kaydın eğitim-öğretim yılı (aralık kontrolü RecordService'te). Kaydın durumunu kendisi değiştirmez. */
    public void setAcademicStartYear(int academicStartYear) {
        this.academicStartYear = academicStartYear;
    }

    public int getAcademicStartYear() {
        return academicStartYear;
    }

    /** Komisyonun sınıf/dönem kararı; ikisi de null = sistemin önerisi kullanılır (kontrol RecordService'te). */
    public void decidePlacement(Integer classLevel, Integer semester) {
        this.placementClassLevel = classLevel;
        this.placementSemester = semester;
    }

    /** Sistemin kaydetme anındaki yerleşim önerisini saklar (komisyonun kararı decidePlacement ile ayrı tutulur). */
    void storeSuggestedPlacement(MatchCalculator.Placement placement) {
        this.countedCredit = placement.countedCredit();
        this.suggestedClassLevel = placement.classLevel();
        this.suggestedSemester = placement.semester();
        this.placementReason = placement.reason();
    }

    /** Saklanmış yerleşim önerisi; kayıt V17'den önce kaydedildiyse (sonuç saklanmamışsa) null. */
    MatchCalculator.Placement getStoredPlacement() {
        if (countedCredit == null || suggestedClassLevel == null || suggestedSemester == null) {
            return null;
        }
        return new MatchCalculator.Placement(countedCredit, suggestedClassLevel, suggestedSemester, placementReason);
    }

    private void apply(StudentInfo info) {
        this.tcNo = info.tcNo();
        this.fullName = info.fullName();
        this.transferType = info.transferType();
        this.university = info.university();
        this.facultyDepartment = info.facultyDepartment();
        this.registrationDate = info.registrationDate();
        this.prepStatus = info.prepStatus();
        this.departmentLanguage = info.departmentLanguage();
    }

    private void touch(String actorName, Instant now) {
        this.updatedByName = actorName;
        this.updatedAt = now;
    }

    public Long getId() {
        return id;
    }

    public long getVersion() {
        return version;
    }

    public String getTcNo() {
        return tcNo;
    }

    public String getFullName() {
        return fullName;
    }

    public TransferType getTransferType() {
        return transferType;
    }

    public String getUniversity() {
        return university;
    }

    public String getFacultyDepartment() {
        return facultyDepartment;
    }

    public LocalDate getRegistrationDate() {
        return registrationDate;
    }

    public PrepStatus getPrepStatus() {
        return prepStatus;
    }

    public DepartmentLanguage getDepartmentLanguage() {
        return departmentLanguage;
    }

    public Long getGradeTableId() {
        return gradeTableId;
    }

    public Long getPlanId() {
        return planId;
    }

    public Integer getPlacementClassLevel() {
        return placementClassLevel;
    }

    public Integer getPlacementSemester() {
        return placementSemester;
    }

    public List<IntibakMatch> getMatches() {
        return matches;
    }

    public RecordStatus getStatus() {
        return status;
    }

    public String getCreatedByName() {
        return createdByName;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public String getUpdatedByName() {
        return updatedByName;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
