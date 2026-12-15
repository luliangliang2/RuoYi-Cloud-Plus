package org.dromara.iot;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Tag;
import org.ssssssss.magicapi.iot.orchestration.OrchestrationDefinition;
import org.ssssssss.magicapi.iot.orchestration.OrchestrationRepository;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.support.StaticListableBeanFactory;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;

class IotGatewayControllerOrchestrationTest {

    @Test
    @Tag("public")
    void createsSequentialDraftVersionsAndRejectsStaleUpdates() {
        var repository = new MemoryRepository();
        var controller = controller(repository);
        var initial = request(1);

        var first = controller.saveOrchestration("gateway", initial);
        assertEquals(HttpStatus.OK, first.getStatusCode());
        assertEquals(1, definition(first.getBody()).version());

        var second = controller.saveOrchestration("gateway", request(1));
        assertEquals(HttpStatus.OK, second.getStatusCode());
        assertEquals(2, definition(second.getBody()).version());

        var stale = controller.saveOrchestration("gateway", request(1));
        assertEquals(HttpStatus.CONFLICT, stale.getStatusCode());
        assertEquals(2, repository.find("gateway").orElseThrow().version());
    }

    private static IotGatewayController.OrchestrationWrite request(int version) {
        return new IotGatewayController.OrchestrationWrite("机器人网关", version,
                OrchestrationDefinition.Status.PUBLISHED, List.of(), List.of(), Map.of());
    }

    private static OrchestrationDefinition definition(Map<String, Object> body) {
        return (OrchestrationDefinition) body.get("definition");
    }

    private static IotGatewayController controller(OrchestrationRepository repository) {
        return new IotGatewayController(null, null, null, null, null, null, null, null, List.of(), emptyProvider(),
                null, emptyProvider(), emptyProvider(), emptyProvider(), null, null, null, emptyProvider(), null,
                null, List.of(), provider(repository));
    }

    private static <T> ObjectProvider<T> provider(T bean) {
        var factory = new StaticListableBeanFactory(Map.of("bean", bean));
        @SuppressWarnings("unchecked")
        Class<T> type = (Class<T>) bean.getClass().getInterfaces()[0];
        return factory.getBeanProvider(type);
    }

    private static <T> ObjectProvider<T> emptyProvider() {
        return new ObjectProvider<>() {
            @Override public T getObject(Object... args) { throw new org.springframework.beans.BeansException("No bean") { }; }
            @Override public T getIfAvailable() { return null; }
            @Override public T getObject() { throw new org.springframework.beans.BeansException("No bean") { }; }
            @Override public T getIfUnique() { return null; }
            @Override public java.util.Iterator<T> iterator() { return java.util.Collections.emptyIterator(); }
        };
    }

    private static final class MemoryRepository implements OrchestrationRepository {
        private final Map<String, OrchestrationDefinition> definitions = new java.util.concurrent.ConcurrentHashMap<>();
        public List<OrchestrationDefinition> list() { return List.copyOf(definitions.values()); }
        public Optional<OrchestrationDefinition> find(String id) { return Optional.ofNullable(definitions.get(id)); }
        public OrchestrationDefinition save(OrchestrationDefinition definition) { definitions.put(definition.id(), definition); return definition; }
        public void delete(String id) { definitions.remove(id); }
        public OrchestrationDefinition publish(String id) { throw new UnsupportedOperationException(); }
        public OrchestrationDefinition rollback(String id) { throw new UnsupportedOperationException(); }
    }
}
