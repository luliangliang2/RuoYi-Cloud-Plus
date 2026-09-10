package org.ssssssss.magicapi.iot.bus;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.pulsar.client.api.PulsarClient;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.ssssssss.magicapi.iot.core.spi.DeviceMessageBus;
import org.ssssssss.magicapi.iot.core.spi.ProbeProviderHealthIndicator;
import org.ssssssss.magicapi.iot.plugin.api.ProviderHealthIndicator;

import java.time.Duration;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@AutoConfiguration
@ConditionalOnProperty(prefix = "iot.providers.message-bus", name = "type", havingValue = "pulsar")
@EnableConfigurationProperties(PulsarProviderProperties.class)
public class PulsarMessageBusAutoConfiguration {
    @Bean(destroyMethod = "close")
    @ConditionalOnMissingBean
    PulsarClient pulsarClient(PulsarProviderProperties properties) throws Exception {
        return PulsarClient.builder().serviceUrl(properties.getServiceUrl()).build();
    }

    @Bean(destroyMethod = "close")
    @ConditionalOnMissingBean(DeviceMessageBus.class)
    DeviceMessageBus deviceMessageBus(PulsarClient client, ObjectMapper mapper,
                                      PulsarProviderProperties properties) throws Exception {
        return new PulsarDeviceMessageBus(client, mapper,
            properties.getTopic(), properties.getRetries(), properties.getRetryDelay().toMillis(),
            properties.getMaxPending());
    }

    @Bean
    ProviderHealthIndicator pulsarMessageBusHealth(PulsarClient client,
                                                   org.springframework.core.env.Environment environment,
                                                   PulsarProviderProperties properties) {
        String topic = properties.getTopic();
        Duration timeout = timeout(environment);
        return new ProbeProviderHealthIndicator("message-bus", "pulsar", cacheTtl(environment), timeout,
            () -> {
                var partitions = client.getPartitionsForTopic(topic).get(timeout.toMillis(), TimeUnit.MILLISECONDS);
                return ProbeProviderHealthIndicator.up(Map.of(
                    "topic", topic, "partitions", partitions.size(), "clientClosed", client.isClosed()));
            });
    }

    private static Duration cacheTtl(org.springframework.core.env.Environment environment) {
        return environment.getProperty("iot.health.cache-ttl", Duration.class, Duration.ofSeconds(10));
    }

    private static Duration timeout(org.springframework.core.env.Environment environment) {
        return environment.getProperty("iot.health.timeout", Duration.class, Duration.ofSeconds(3));
    }
}
