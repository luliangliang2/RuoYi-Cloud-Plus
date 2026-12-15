package org.ssssssss.magicapi.iot.orchestration;

@FunctionalInterface
public interface GatewayPluginInvoker {
    GatewayPluginResult invoke(OrchestrationNode node, GatewayContext context);
}
