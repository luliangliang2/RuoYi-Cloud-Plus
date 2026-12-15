package org.ssssssss.magicapi.iot.orchestration;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum OrchestrationCategory {
    INGRESS("ingress", "接入方式"), HANDSHAKE("handshake", "握手"), AUTHENTICATION("authentication", "鉴权"),
    PROTOCOL("protocol", "协议解析"), DISPATCH("dispatch", "协议分发"), SCRIPT("script", "脚本");

    private final String id;
    private final String name;
    OrchestrationCategory(String id, String name) { this.id = id; this.name = name; }
    @JsonValue
    public String id() { return id; }
    public String displayName() { return name; }

    @JsonCreator(mode = JsonCreator.Mode.DELEGATING)
    public static OrchestrationCategory fromId(String id) {
        if (id == null || id.isBlank()) throw new IllegalArgumentException("Orchestration category must not be blank");
        String normalized = id.trim();
        for (var value : values()) {
            if (value.id.equalsIgnoreCase(normalized) || value.name().equalsIgnoreCase(normalized)) return value;
        }
        throw new IllegalArgumentException("Unknown orchestration category: " + id);
    }
}
