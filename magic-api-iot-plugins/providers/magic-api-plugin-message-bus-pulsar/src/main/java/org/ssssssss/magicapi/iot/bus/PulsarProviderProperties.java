package org.ssssssss.magicapi.iot.bus;

import org.springframework.boot.context.properties.ConfigurationProperties;
import java.time.Duration;

@ConfigurationProperties("iot.providers.pulsar")
public class PulsarProviderProperties {
    private String serviceUrl = "pulsar://127.0.0.1:6650";
    private String topic = "iot-device-messages";
    private int retries = 3;
    private Duration retryDelay = Duration.ofSeconds(1);
    private int maxPending = 1000;
    public String getServiceUrl() { return serviceUrl; }
    public void setServiceUrl(String serviceUrl) { this.serviceUrl = serviceUrl; }
    public String getTopic() { return topic; }
    public void setTopic(String topic) { this.topic = topic; }
    public int getRetries() { return retries; }
    public void setRetries(int retries) { this.retries = retries; }
    public Duration getRetryDelay() { return retryDelay; }
    public void setRetryDelay(Duration retryDelay) { this.retryDelay = retryDelay; }
    public int getMaxPending() { return maxPending; }
    public void setMaxPending(int maxPending) { this.maxPending = maxPending; }
}
