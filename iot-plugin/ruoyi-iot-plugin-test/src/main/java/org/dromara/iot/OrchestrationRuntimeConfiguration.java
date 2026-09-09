package org.dromara.iot;

import org.ssssssss.magicapi.iot.orchestration.*;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;

import java.util.Comparator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Configuration
public class OrchestrationRuntimeConfiguration {
    @Bean
    @Profile("!prod")
    @ConditionalOnProperty(prefix = "iot.orchestration.repository", name = "type", havingValue = "memory")
    public OrchestrationRepository inMemoryOrchestrationRepository() {
        return new InMemoryOrchestrationRepository();
    }

    static final class InMemoryOrchestrationRepository implements OrchestrationRepository {
        private final Map<String, OrchestrationDefinition> definitions = new ConcurrentHashMap<>();
        @Override public java.util.List<OrchestrationDefinition> list() { return definitions.values().stream().sorted(Comparator.comparing(OrchestrationDefinition::id)).toList(); }
        @Override public java.util.Optional<OrchestrationDefinition> find(String id) { return java.util.Optional.ofNullable(definitions.get(id)); }
        @Override public OrchestrationDefinition save(OrchestrationDefinition definition) { definitions.put(definition.id(), definition); return definition; }
        @Override public void delete(String id) { definitions.remove(id); }
        @Override public OrchestrationDefinition publish(String id) { return updateStatus(id, OrchestrationDefinition.Status.PUBLISHED); }
        @Override public OrchestrationDefinition rollback(String id) { return updateStatus(id, OrchestrationDefinition.Status.ROLLED_BACK); }
        private OrchestrationDefinition updateStatus(String id, OrchestrationDefinition.Status status) {
            var current = find(id).orElseThrow(() -> new IllegalArgumentException("Orchestration not found: " + id));
            var result = new OrchestrationDefinition(current.id(), current.name(), current.version(), status, current.nodes(), current.edges(), current.metadata(), java.time.Instant.now());
            definitions.put(id, result); return result;
        }
    }
}
