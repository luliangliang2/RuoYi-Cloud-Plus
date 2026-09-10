package org.ssssssss.magicapi.iot.bus;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.ArrayList;
import java.util.List;
import java.time.Duration;

@ConfigurationProperties("iot.providers.kafka")
public class KafkaProviderProperties {
    private List<String> bootstrapServers = new ArrayList<>(List.of("127.0.0.1:9092"));
    private String topic = "iot-device-messages";
    private String consumerGroup = "iot-gateway";
    private int retries = 3;
    private Duration retryDelay = Duration.ofSeconds(1);
    private int maxPending = 1000;

    public List<String> getBootstrapServers() { return bootstrapServers; }
    public void setBootstrapServers(List<String> bootstrapServers) { this.bootstrapServers = bootstrapServers; }
    public String getTopic() { return topic; }
    public void setTopic(String topic) { this.topic = topic; }
    public String getConsumerGroup() { return consumerGroup; }
    public void setConsumerGroup(String consumerGroup) { this.consumerGroup = consumerGroup; }
    public int getRetries() { return retries; }
    public void setRetries(int retries) { this.retries = retries; }
    public Duration getRetryDelay() { return retryDelay; }
    public void setRetryDelay(Duration retryDelay) { this.retryDelay = retryDelay; }
    public int getMaxPending() { return maxPending; }
    public void setMaxPending(int maxPending) { this.maxPending = maxPending; }
}
