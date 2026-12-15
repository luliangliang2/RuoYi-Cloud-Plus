package org.ssssssss.magicapi.iot.orchestration;

import java.time.Instant;
import java.util.List;
import java.util.Map;

public record OrchestrationDefinition(String id, String name, int version, Status status,
                                      List<OrchestrationNode> nodes, List<OrchestrationEdge> edges,
                                      Map<String, Object> metadata, Instant updatedAt) {
    public enum Status { DRAFT, PUBLISHED, ROLLED_BACK }
    public OrchestrationDefinition {
        if (id == null || id.isBlank()) throw new IllegalArgumentException("id must not be blank");
        if (name == null || name.isBlank()) throw new IllegalArgumentException("name must not be blank");
        if (version < 1) throw new IllegalArgumentException("version must be positive");
        status = status == null ? Status.DRAFT : status;
        nodes = nodes == null ? List.of() : List.copyOf(nodes);
        edges = edges == null ? List.of() : List.copyOf(edges);
        metadata = metadata == null ? Map.of() : Map.copyOf(metadata);
        updatedAt = updatedAt == null ? Instant.now() : updatedAt;
    }
    public OrchestrationDefinition draft(List<OrchestrationNode> nextNodes, List<OrchestrationEdge> nextEdges) {
        return new OrchestrationDefinition(id, name, version + 1, Status.DRAFT, nextNodes, nextEdges, metadata, Instant.now());
    }
}
