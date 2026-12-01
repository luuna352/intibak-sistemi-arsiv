# Veritabanına bağlanma (DBeaver / pgAdmin)

Veritabanı Docker'da çalışan PostgreSQL 17'dir. Bu belge sunumda veritabanını göstermek için bir araçla nasıl
bağlanılacağını, gösterilecek hazır sorguları ve yedek alma / geri yükleme adımlarını anlatır.

## 1. Bağlantı bilgileri

| Alan | Değer |
|---|---|
| Host | `127.0.0.1` (ya da `localhost`) |
| Port | `5433` |
| Veritabanı | `intibak_sistemi` (asıl site) · `intibak_sistemi_test` (test sitesi) |
| Kullanıcı | `intibak_sistemi` |
| Şifre | Proje klasöründeki `.env` dosyasında, `POSTGRES_PASSWORD` satırı. Belgeye, ekran görüntüsüne ve git'e yazılmaz |
| Sürücü | PostgreSQL (araç ilk bağlantıda kendi sürücüsünü indirmek isteyebilir) |

- Port 5432 değil **5433**: 5432'yi bilgisayardaki başka bir PostgreSQL kullanıyor, ikisi aynı anda açık kalabiliyor.
- Veritabanı sadece bu bilgisayardan erişilebilir (`compose.yaml`'da `127.0.0.1:5433`). Ağdaki başka bir makine
  bağlanamaz; sunum da bu bilgisayardan yapılır.

### Bağlanmadan önce

1. Docker Desktop açık olmalı.
2. Veritabanı çalışıyor olmalı. Proje klasöründe:

```powershell
docker compose up -d
```

3. Kontrol: `docker ps` çıktısında `intibak-sistemi-postgres-1` "Up" görünmeli.

## 2. DBeaver ile

1. **Database → New Database Connection → PostgreSQL → Next.**
2. **Main** sekmesi:
   - Host `127.0.0.1`, Port `5433`, Database `intibak_sistemi` (ya da test için `intibak_sistemi_test`).
   - Authentication "Database Native"; Username `intibak_sistemi`, Password `.env`'deki şifre.
   - "Show all databases" işaretlenirse iki veritabanı da aynı bağlantının altında görünür.
3. **Connection details (General)** bölümünde:
   - Bağlantı adı: ör. "İntibak (asıl)" / "İntibak (test)".
   - **"Read-only connection" işaretlenir.** Sunumda yanlışlıkla bir satır değiştirilemez; araç değişiklik
     sorgularını reddeder.
4. **Test Connection** → "Connected" görülünce **Finish**.
5. Tablolar: bağlantı → `intibak_sistemi` → Schemas → `public` → Tables. Bir tabloya çift tıklayınca **Data**
   sekmesi satırları, **ER Diagram** sekmesi ilişkileri gösterir.

## 3. pgAdmin ile

1. Sol ağaçta **Servers → Register → Server**.
2. **General:** Name, ör. "İntibak".
3. **Connection:** Host `127.0.0.1`, Port `5433`, Maintenance database `intibak_sistemi`, Username
   `intibak_sistemi`, Password `.env`'deki şifre. "Save password" sunum bilgisayarında işaretlenmeyebilir.
4. **Save.** Ağaçta Databases altında iki veritabanı da görünür.
5. pgAdmin'de bağlantıyı salt okunur yapan bir kutu yok. Sorgu penceresinde (Query Tool) ilk satıra şu yazılır;
   o pencerede değişiklik sorguları reddedilir:

```sql
SET default_transaction_read_only = on;
```

## 4. Sunumda gösterilebilecek sorgular

Hepsi sadece okur. Kayıt tablolarında öğrenci adı ve TC kimlik numarası bulunur; öğrenci bilgisi görünecekse sunumda
test veritabanı kullanılır ya da bu sütunlar sorguya yazılmaz (aşağıdaki sorgular yazmaz).

**Tablolar arası ilişki:** `curriculum_plan` → `plan_course` (planın dersleri); `intibak_record` (kayıt) →
`intibak_source_course` (öğrencinin dersleri), `intibak_match` (eşleştirme satırı) → `intibak_match_course`
(satırdaki dersler); `grade_table` → `grade_table_row`; `intibak_export` (üretilen Word dosyaları, sürüm numarasıyla).

Ders planları ve toplam kredileri:

```sql
SELECT p.start_year AS plan, count(c.id) AS ders, sum(c.credit) AS kredi, sum(c.ects) AS akts
FROM curriculum_plan p LEFT JOIN plan_course c ON c.plan_id = p.id
GROUP BY p.start_year ORDER BY p.start_year;
```

Bir planın bir yarıyılı:

```sql
SELECT c.semester, c.code, c.name, c.credit, c.ects
FROM plan_course c JOIN curriculum_plan p ON p.id = c.plan_id
WHERE p.start_year = 2025 AND c.semester = 1
ORDER BY c.position;
```

Not dönüşüm tablosu (100'lük → Yalova harf notu):

```sql
SELECT g.code, r.source_min, r.source_max, r.source_letter, r.target_letter
FROM grade_table g JOIN grade_table_row r ON r.grade_table_id = g.id
WHERE g.code = 'PT1' ORDER BY r.position;
```

Kayıtlar (ad ve TC olmadan):

```sql
SELECT id, status, placement_class_level, placement_semester, counted_credit, version
FROM intibak_record ORDER BY id;
```

Bir kaydın eşleştirmeleri (`side`: öğrencinin dersi mi Yalova dersi mi):

```sql
SELECT m.position, m.counted, mc.side, mc.code, mc.name, mc.grade, mc.converted_grade, m.yalova_grade
FROM intibak_match m JOIN intibak_match_course mc ON mc.match_id = m.id
WHERE m.record_id = 1          -- kaydın numarası
ORDER BY m.position, mc.side, mc.position;
```

Veritabanında yapılan şema değişiklikleri (Flyway migration geçmişi):

```sql
SELECT version, description, installed_on::date
FROM flyway_schema_history ORDER BY installed_rank;
```

Kullanıcılar (şifre sütunu gösterilmez; şifreler zaten açık değil, BCrypt özeti olarak durur):

```sql
SELECT role, display_name, password_hash IS NOT NULL AS sifre_belirlendi
FROM app_user ORDER BY id;
```

## 5. Yedek alma ve geri yükleme

Sunumdan önce asıl veritabanının yedeği alınır. Yedek öğrenci bilgisi içerir: proje klasörüne ya da git'e konmaz,
paylaşılmaz.

Yedek alma (container'ın içinde alınır, sonra bilgisayara kopyalanır):

```powershell
docker exec intibak-sistemi-postgres-1 pg_dump -U intibak_sistemi -d intibak_sistemi -Fc -f /tmp/yedek.dump
```

```powershell
docker cp intibak-sistemi-postgres-1:/tmp/yedek.dump "$HOME\Documents\intibak-yedek.dump"
```

```powershell
docker exec intibak-sistemi-postgres-1 rm /tmp/yedek.dump
```

Yedeğin açıldığını denemek için ayrı, geçici bir veritabanına yüklenir (asıl veritabanına dokunulmaz):

```powershell
docker cp "$HOME\Documents\intibak-yedek.dump" intibak-sistemi-postgres-1:/tmp/yedek.dump
```

```powershell
docker exec intibak-sistemi-postgres-1 createdb -U intibak_sistemi intibak_geri_yukleme_deneme
```

```powershell
docker exec intibak-sistemi-postgres-1 pg_restore -U intibak_sistemi -d intibak_geri_yukleme_deneme --no-owner /tmp/yedek.dump
```

Satır sayıları asıl veritabanıyla karşılaştırıldıktan sonra geçici veritabanı ve dosya silinir:

```powershell
docker exec intibak-sistemi-postgres-1 dropdb -U intibak_sistemi intibak_geri_yukleme_deneme
```

```powershell
docker exec intibak-sistemi-postgres-1 rm /tmp/yedek.dump
```

Veriler Docker volume'unda (`pgdata`) durur: container durdurulup yeniden açılınca ya da bilgisayar yeniden
başlayınca kaybolmaz. `docker compose down -v` volume'u da siler; kullanılmaz.

## 6. Deneme (1 Aralık 2026, test veritabanında)

- **Bağlantı:** DBeaver ve pgAdmin'in kullandığı yolla, bilgisayarın `127.0.0.1:5433` portundan ayrı bir PostgreSQL
  istemcisiyle `intibak_sistemi_test`'e bağlanıldı (PostgreSQL 17.12). Salt okuma açıkken `UPDATE` "cannot execute
  UPDATE in a read-only transaction" hatasıyla reddedildi.
- **Sorgular:** 4. bölümdeki sorguların hepsi test veritabanında salt okuma modunda çalıştı.
- **Yedek ve geri yükleme:** test veritabanının yedeği (yaklaşık 120 KB) geçici bir veritabanına yüklendi. İkisinde
  de 3 plan, 466 ders, 33 not tablosu satırı, 4 kullanıcı, 5 kayıt türü ve 24 migration vardı. Geçici veritabanı ve
  yedek dosyası sonra silindi.
- DBeaver ve pgAdmin bu bilgisayarda kurulu değil; ekranlı deneme araç kurulunca yapılır.
