package org.ssssssss.magicapi.iot.orchestration;

import java.util.List;
import java.util.Optional;

public interface OrchestrationRepository {
    List<OrchestrationDefinition> list();
    Optional<OrchestrationDefinition> find(String id);
    OrchestrationDefinition save(OrchestrationDefinition definition);
    void delete(String id);
    OrchestrationDefinition publish(String id);
    OrchestrationDefinition rollback(String id);
}
