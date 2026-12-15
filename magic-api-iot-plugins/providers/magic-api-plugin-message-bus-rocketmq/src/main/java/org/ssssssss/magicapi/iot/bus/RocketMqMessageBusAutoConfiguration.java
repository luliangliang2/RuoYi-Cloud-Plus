package org.ssssssss.magicapi.iot.bus;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.rocketmq.spring.core.RocketMQTemplate;
import org.apache.rocketmq.spring.autoconfigure.RocketMQAutoConfiguration;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.ssssssss.magicapi.iot.core.spi.DeviceMessageBus;
import org.ssssssss.magicapi.iot.core.spi.ProbeProviderHealthIndicator;
import org.ssssssss.magicapi.iot.plugin.api.ProviderHealthIndicator;

import java.time.Duration;
import java.util.Map;

@AutoConfiguration
@ConditionalOnProperty(prefix = "iot.providers.message-bus", name = "type", havingValue = "rocketmq")
@Import(RocketMQAutoConfiguration.class)
@EnableConfigurationProperties(RocketMqProviderProperties.class)
public class RocketMqMessageBusAutoConfiguration {
    @Bean
    @ConditionalOnMissingBean(DeviceMessageBus.class)
    DeviceMessageBus deviceMessageBus(RocketMQTemplate template, ObjectMapper mapper,
                                      RocketMqProviderProperties properties) {
        return new RocketMqDeviceMessageBus(template, mapper, properties.getNameServer(),
            properties.getTopic(), properties.getRetries());
    }

    @Bean
    ProviderHealthIndicator rocketMqMessageBusHealth(RocketMQTemplate template,
                                                     org.springframework.core.env.Environment environment,
                                                     RocketMqProviderProperties properties) {
        String topic = properties.getTopic();
        return new ProbeProviderHealthIndicator("message-bus", "rocketmq", cacheTtl(environment),
            timeout(environment), () -> {
                try {
                    var queues = template.getProducer().fetchPublishMessageQueues(topic);
                    return ProbeProviderHealthIndicator.up(Map.of(
                        "topic", topic, "queues", queues.size(), "nameServer", properties.getNameServer()));
                } catch (Exception topicFailure) {
                    var defaultQueues = template.getProducer().fetchPublishMessageQueues("TBW102");
                    return ProbeProviderHealthIndicator.degraded("Broker is reachable but configured topic has no route",
                        Map.of("topic", topic, "topicReady", false, "defaultTopicQueues", defaultQueues.size(),
                            "nameServer", properties.getNameServer()));
                }
            });
    }

    private static Duration cacheTtl(org.springframework.core.env.Environment environment) {
        return environment.getProperty("iot.health.cache-ttl", Duration.class, Duration.ofSeconds(10));
    }

    private static Duration timeout(org.springframework.core.env.Environment environment) {
        return environment.getProperty("iot.health.timeout", Duration.class, Duration.ofSeconds(3));
    }
}
