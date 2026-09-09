package org.ssssssss.magicapi.iot.orchestration.etcd;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.etcd.jetcd.ByteSequence;
import io.etcd.jetcd.Client;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.ssssssss.magicapi.iot.orchestration.OrchestrationRepository;
import org.ssssssss.magicapi.iot.core.spi.ProbeProviderHealthIndicator;
import org.ssssssss.magicapi.iot.plugin.api.PluginHealth;
import org.ssssssss.magicapi.iot.plugin.api.ProviderHealthIndicator;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;

@AutoConfiguration
@EnableConfigurationProperties(EtcdOrchestrationRepositoryProperties.class)
@ConditionalOnProperty(prefix = "iot.orchestration.repository", name = "type", havingValue = "etcd")
public class EtcdOrchestrationRepositoryAutoConfiguration {
    @Bean(destroyMethod = "close")
    @ConditionalOnMissingBean(OrchestrationRepository.class)
    EtcdOrchestrationRepository orchestrationRepository(EtcdOrchestrationRepositoryProperties properties, ObjectMapper mapper) {
        properties.validate();
        var builder = Client.builder().endpoints(properties.getEndpoints().toArray(String[]::new));
        if (properties.getUsername() != null && !properties.getUsername().isBlank()) {
            builder.user(ByteSequence.from(properties.getUsername(), StandardCharsets.UTF_8));
            builder.password(ByteSequence.from(properties.getPassword(), StandardCharsets.UTF_8));
        }
        return new EtcdOrchestrationRepository(builder.build(), mapper, properties);
    }

    @Bean
    ProviderHealthIndicator orchestrationRepositoryHealth(EtcdOrchestrationRepository repository, EtcdOrchestrationRepositoryProperties properties) {
        return new ProbeProviderHealthIndicator("orchestration-repository", "etcd", Duration.ofSeconds(10), Duration.ofSeconds(3),
                () -> repository.isAvailable() ? ProbeProviderHealthIndicator.up(Map.of("endpoints", properties.getEndpoints(), "rootPrefix", properties.getRootPrefix()))
                        : new PluginHealth(PluginHealth.Status.DOWN, "etcd orchestration repository is unavailable", Map.of()));
    }
}
