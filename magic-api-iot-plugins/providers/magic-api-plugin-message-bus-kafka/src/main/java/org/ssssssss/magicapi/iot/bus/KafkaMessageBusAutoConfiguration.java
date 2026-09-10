package org.ssssssss.magicapi.iot.bus;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.core.ConsumerFactory;
import org.springframework.kafka.core.ProducerFactory;
import org.springframework.kafka.core.DefaultKafkaProducerFactory;
import org.springframework.kafka.core.DefaultKafkaConsumerFactory;
import org.apache.kafka.clients.producer.ProducerConfig;
import org.apache.kafka.common.serialization.StringSerializer;
import org.apache.kafka.common.serialization.StringDeserializer;
import org.ssssssss.magicapi.iot.core.spi.DeviceMessageBus;
import org.ssssssss.magicapi.iot.core.spi.ProbeProviderHealthIndicator;
import org.ssssssss.magicapi.iot.plugin.api.ProviderHealthIndicator;

import java.time.Duration;
import java.util.Map;

@AutoConfiguration
@ConditionalOnProperty(prefix = "iot.providers.message-bus", name = "type", havingValue = "kafka")
@EnableConfigurationProperties(KafkaProviderProperties.class)
public class KafkaMessageBusAutoConfiguration {
	@Bean
	@ConditionalOnMissingBean(ProducerFactory.class)
	ProducerFactory<String, String> iotKafkaProducerFactory(KafkaProviderProperties properties) {
		Map<String, Object> config = new java.util.HashMap<>();
		config.put(ProducerConfig.BOOTSTRAP_SERVERS_CONFIG, properties.getBootstrapServers());
		config.put(ProducerConfig.KEY_SERIALIZER_CLASS_CONFIG, StringSerializer.class);
		config.put(ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG, StringSerializer.class);
		return new DefaultKafkaProducerFactory<>(config);
	}

	@Bean
	@ConditionalOnMissingBean(ConsumerFactory.class)
	ConsumerFactory<String, String> iotKafkaConsumerFactory(KafkaProviderProperties properties) {
		Map<String, Object> config = new java.util.HashMap<>();
		config.put(org.apache.kafka.clients.consumer.ConsumerConfig.BOOTSTRAP_SERVERS_CONFIG, properties.getBootstrapServers());
		config.put(org.apache.kafka.clients.consumer.ConsumerConfig.GROUP_ID_CONFIG, properties.getConsumerGroup());
		config.put(org.apache.kafka.clients.consumer.ConsumerConfig.KEY_DESERIALIZER_CLASS_CONFIG, StringDeserializer.class);
		config.put(org.apache.kafka.clients.consumer.ConsumerConfig.VALUE_DESERIALIZER_CLASS_CONFIG, StringDeserializer.class);
		config.put(org.apache.kafka.clients.consumer.ConsumerConfig.AUTO_OFFSET_RESET_CONFIG, "latest");
		config.put(org.apache.kafka.clients.consumer.ConsumerConfig.ENABLE_AUTO_COMMIT_CONFIG, false);
		return new DefaultKafkaConsumerFactory<>(config);
	}

	@Bean
	@ConditionalOnMissingBean(KafkaTemplate.class)
	KafkaTemplate<String, String> iotKafkaTemplate(ProducerFactory<String, String> producerFactory) {
		return new KafkaTemplate<>(producerFactory);
	}
	@Bean
	@ConditionalOnMissingBean(DeviceMessageBus.class)
	DeviceMessageBus deviceMessageBus(KafkaTemplate<String, String> kafka, ConsumerFactory<String, String> consumerFactory, ObjectMapper mapper,
			KafkaProviderProperties properties) {
		return new KafkaDeviceMessageBus(kafka, consumerFactory, mapper,
				properties.getTopic(), properties.getRetries(), properties.getRetryDelay(), properties.getMaxPending());
	}

	@Bean
	ProviderHealthIndicator kafkaMessageBusHealth(KafkaTemplate<String, String> kafka,
			org.springframework.core.env.Environment environment,
			KafkaProviderProperties properties) {
		String topic = properties.getTopic();
		return new ProbeProviderHealthIndicator("message-bus", "kafka", cacheTtl(environment),
			timeout(environment), () -> {
				var producer = kafka.getProducerFactory().createProducer();
				try {
					var partitions = producer.partitionsFor(topic);
					return ProbeProviderHealthIndicator.up(Map.of("topic", topic, "partitions", partitions.size()));
				} finally {
					producer.close(Duration.ZERO);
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
