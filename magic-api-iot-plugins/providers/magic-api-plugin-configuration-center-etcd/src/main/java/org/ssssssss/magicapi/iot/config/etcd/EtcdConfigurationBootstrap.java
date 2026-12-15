package org.ssssssss.magicapi.iot.config.etcd;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.etcd.jetcd.ByteSequence;
import io.etcd.jetcd.Client;
import io.etcd.jetcd.options.GetOption;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.Ordered;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;
import org.springframework.util.StringUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

/**
 * Loads the selected gateway configuration before auto-configuration binds Provider properties.
 * Only the etcd endpoint, prefix and bootstrap switch are local bootstrap settings.
 */
public final class EtcdConfigurationBootstrap implements EnvironmentPostProcessor, Ordered {
    private static final String SOURCE = "iotEtcdBootstrap";
    private static final Logger LOGGER = LoggerFactory.getLogger(EtcdConfigurationBootstrap.class);
    private static final ObjectMapper MAPPER = new ObjectMapper();

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        if (!environment.getProperty("iot.configuration-center.etcd.bootstrap.enabled", Boolean.class, true)) return;
        if (!"etcd".equalsIgnoreCase(environment.getProperty("iot.providers.configuration-center.type", ""))) return;

        String prefix = environment.getProperty("iot.configuration-center.etcd.root-prefix", "/iot/gateway/config/");
        List<String> endpoints = endpoints(environment);
        Duration timeout = environment.getProperty("iot.configuration-center.etcd.request-timeout", Duration.class,
            Duration.ofSeconds(5));
        var builder = Client.builder().endpoints(endpoints.toArray(String[]::new));
        String username = environment.getProperty("iot.configuration-center.etcd.username");
        String password = environment.getProperty("iot.configuration-center.etcd.password");
        if (StringUtils.hasText(username) && StringUtils.hasText(password)) {
            builder.user(ByteSequence.from(username, StandardCharsets.UTF_8));
            builder.password(ByteSequence.from(password, StandardCharsets.UTF_8));
        }
        try (Client client = builder.build()) {
            var response = client.getKVClient().get(ByteSequence.from(prefix, StandardCharsets.UTF_8),
                GetOption.builder().isPrefix(true).build()).get(timeout.toMillis(), TimeUnit.MILLISECONDS);
            Map<String, Object> properties = new LinkedHashMap<>();
            response.getKvs().forEach(kv -> loadEntry(prefix, kv.getKey().toString(StandardCharsets.UTF_8),
                kv.getValue().toString(StandardCharsets.UTF_8), properties));
            if (!properties.isEmpty()) environment.getPropertySources().addFirst(new MapPropertySource(SOURCE, properties));
        } catch (Exception exception) {
            boolean failFast = environment.getProperty("iot.configuration-center.etcd.bootstrap.fail-fast", Boolean.class, false);
            if (failFast) throw new IllegalStateException("Failed to load gateway configuration from etcd", exception);
            LOGGER.warn("Unable to load optional gateway configuration from etcd: {}", exception.getMessage());
        }
    }

    private static List<String> endpoints(ConfigurableEnvironment environment) {
        List<String> result = new ArrayList<>();
        for (int i = 0; ; i++) {
            String value = environment.getProperty("iot.configuration-center.etcd.endpoints[" + i + "]");
            if (!StringUtils.hasText(value)) break;
            result.add(value);
        }
        if (result.isEmpty()) result.add(environment.getProperty("iot.configuration-center.etcd.endpoint",
            "http://127.0.0.1:2379"));
        return result;
    }

    private static void loadEntry(String rootPrefix, String encodedKey, String rawValue, Map<String, Object> target) {
        if (!encodedKey.startsWith(rootPrefix)) return;
        String key;
        try {
            key = new String(Base64.getUrlDecoder().decode(encodedKey.substring(rootPrefix.length())), StandardCharsets.UTF_8);
        } catch (IllegalArgumentException ignored) {
            // Also accept plain etcd paths so operators can seed configuration with etcdctl.
            key = encodedKey.substring(rootPrefix.length());
            while (key.startsWith("/")) key = key.substring(1);
            if (!StringUtils.hasText(key)) return;
        }
        Object value;
        try {
            value = MAPPER.readValue(rawValue, new TypeReference<Object>() { });
        } catch (Exception ignored) {
            value = rawValue;
        }
        String propertyKey = "iot." + key.replace('/', '.');
        flatten(propertyKey, value, target);
        // rocketmq-spring reads these two bootstrap properties directly.
        if (propertyKey.equals("iot.providers.rocketmq.name-server")) target.put("rocketmq.name-server", value);
        if (propertyKey.equals("iot.providers.rocketmq.producer-group")) target.put("rocketmq.producer.group", value);
    }

    @SuppressWarnings("unchecked")
    private static void flatten(String key, Object value, Map<String, Object> target) {
        if (value instanceof Map<?, ?> map) {
            map.forEach((child, childValue) -> flatten(key + "." + child, childValue, target));
        } else if (value instanceof List<?> list) {
            for (int i = 0; i < list.size(); i++) flatten(key + "[" + i + "]", list.get(i), target);
        } else {
            target.put(key, value);
        }
    }

    @Override public int getOrder() { return Ordered.HIGHEST_PRECEDENCE + 20; }
}
