package org.ssssssss.magicapi.iot.orchestration;

import java.time.Instant;

public record OrchestrationExecutionLog(String nodeId, String pluginId, OrchestrationCategory category,
                                        GatewayPluginResult.Status status, long durationMs, String reason,
                                        Instant occurredAt) {
    public OrchestrationExecutionLog {
        reason = reason == null ? "" : reason;
        occurredAt = occurredAt == null ? Instant.now() : occurredAt;
    }
}
