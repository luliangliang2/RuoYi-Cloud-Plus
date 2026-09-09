package org.ssssssss.magicapi.iot.orchestration;

public enum OrchestrationCategory {
    INGRESS("ingress", "接入方式"), HANDSHAKE("handshake", "握手"), AUTHENTICATION("authentication", "鉴权"),
    PROTOCOL("protocol", "协议解析"), DISPATCH("dispatch", "协议分发"), SCRIPT("script", "脚本");

    private final String id;
    private final String name;
    OrchestrationCategory(String id, String name) { this.id = id; this.name = name; }
    public String id() { return id; }
    public String displayName() { return name; }
    public static OrchestrationCategory fromId(String id) {
        for (var value : values()) if (value.id.equals(id)) return value;
        throw new IllegalArgumentException("Unknown orchestration category: " + id);
    }
}
