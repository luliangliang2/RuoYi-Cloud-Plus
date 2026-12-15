package org.ssssssss.magicapi.iot.orchestration;

import java.util.Map;

public record OrchestrationNode(String id, OrchestrationCategory category, String pluginId, String name,
                                Map<String, Object> config, boolean enabled) {
    public OrchestrationNode {
        require(id, "id"); require(pluginId, "pluginId");
        category = java.util.Objects.requireNonNull(category, "category");
        name = name == null || name.isBlank() ? pluginId : name;
        config = config == null ? Map.of() : Map.copyOf(config);
    }
    private static void require(String value, String field) { if (value == null || value.isBlank()) throw new IllegalArgumentException(field + " must not be blank"); }
}
