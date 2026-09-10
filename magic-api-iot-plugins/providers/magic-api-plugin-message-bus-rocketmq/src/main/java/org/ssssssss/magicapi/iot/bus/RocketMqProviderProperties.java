package org.ssssssss.magicapi.iot.bus;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("iot.providers.rocketmq")
public class RocketMqProviderProperties {
    private String nameServer = "127.0.0.1:9876";
    private String topic = "iot-device-messages";
    private String producerGroup = "iot-gateway-producer";
    private int retries = 3;
    public String getNameServer() { return nameServer; }
    public void setNameServer(String nameServer) { this.nameServer = nameServer; }
    public String getTopic() { return topic; }
    public void setTopic(String topic) { this.topic = topic; }
    public String getProducerGroup() { return producerGroup; }
    public void setProducerGroup(String producerGroup) { this.producerGroup = producerGroup; }
    public int getRetries() { return retries; }
    public void setRetries(int retries) { this.retries = retries; }
}
