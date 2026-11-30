package tr.edu.yalova.intibak;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

/**
 * 0.3: gerçek PostgreSQL ile çalışan testlerin ortak ayarı. Testte {@code @Import(PostgresTestConfig.class)} denince
 * boş bir postgres:17 container'ı açılır (asıl veritabanıyla aynı sürüm) ve uygulama ona bağlanır
 * ({@code @ServiceConnection}: adres, kullanıcı ve şifre container'dan alınır). Flyway bütün migration'ları uygular,
 * Hibernate şemayı entity'lerle karşılaştırır (ddl-auto=validate). Aynı ayarı kullanan test sınıfları aynı Spring
 * bağlamını ve aynı container'ı paylaşır. Docker açık olmalı; geliştirme veritabanına (5433) dokunulmaz.
 */
@TestConfiguration(proxyBeanMethods = false)
public class PostgresTestConfig {

    @Bean
    @ServiceConnection
    PostgreSQLContainer postgres() {
        return new PostgreSQLContainer(DockerImageName.parse("postgres:17"));
    }
}
