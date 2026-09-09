package org.ssssssss.magicapi.iot.orchestration;

import org.ssssssss.magicapi.iot.plugin.api.PluginService;

import java.util.Map;

/** Execution boundary for a node in a gateway orchestration. */
public interface GatewayPlugin extends PluginService {
    OrchestrationCategory category();
    GatewayPluginResult execute(GatewayContext context, Map<String, Object> configuration);
}
