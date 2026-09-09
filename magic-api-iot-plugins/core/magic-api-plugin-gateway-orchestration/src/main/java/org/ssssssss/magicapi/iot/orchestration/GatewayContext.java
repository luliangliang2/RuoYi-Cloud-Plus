package org.ssssssss.magicapi.iot.orchestration;

import java.util.LinkedHashMap;
import java.util.Map;

/** Immutable data passed between orchestration nodes. Plugins may only exchange data through this context. */
public record GatewayContext(String traceId, String connectionId, String nodeId, String transport,
                             Object rawPayload, Map<String, Object> deviceIdentity,
                             Map<String, Object> authentication, Map<String, Object> protocol,
                             Map<String, Object> message, Map<String, Object> attributes) {
    public GatewayContext {
        traceId = require(traceId, "traceId");
        connectionId = connectionId == null ? "" : connectionId;
        nodeId = nodeId == null ? "" : nodeId;
        transport = transport == null ? "" : transport;
        deviceIdentity = copy(deviceIdentity); authentication = copy(authentication); protocol = copy(protocol);
        message = copy(message); attributes = copy(attributes);
    }
    public GatewayContext withAttributes(Map<String, Object> updates) {
        var merged = new LinkedHashMap<>(attributes); if (updates != null) merged.putAll(updates);
        return new GatewayContext(traceId, connectionId, nodeId, transport, rawPayload, deviceIdentity, authentication, protocol, message, merged);
    }
    private static String require(String value, String name) { if (value == null || value.isBlank()) throw new IllegalArgumentException(name + " must not be blank"); return value; }
    private static Map<String, Object> copy(Map<String, Object> value) { return value == null ? Map.of() : Map.copyOf(value); }
}
