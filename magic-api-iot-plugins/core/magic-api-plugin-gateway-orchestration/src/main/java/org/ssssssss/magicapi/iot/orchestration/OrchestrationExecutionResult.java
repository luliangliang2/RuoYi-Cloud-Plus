package org.ssssssss.magicapi.iot.orchestration;

import java.util.List;

public record OrchestrationExecutionResult(GatewayPluginResult.Status status, GatewayContext context,
                                           List<OrchestrationExecutionLog> logs) {
    public OrchestrationExecutionResult {
        status = status == null ? GatewayPluginResult.Status.ERROR : status;
        logs = logs == null ? List.of() : List.copyOf(logs);
    }
}
