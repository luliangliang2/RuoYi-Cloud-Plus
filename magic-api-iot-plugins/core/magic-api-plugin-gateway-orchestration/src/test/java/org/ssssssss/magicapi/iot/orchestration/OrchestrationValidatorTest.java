package org.ssssssss.magicapi.iot.orchestration;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertEquals;

class OrchestrationValidatorTest {
    @Test
    void serializesCategoryAsStableLowercaseIdAndAcceptsLegacyUppercaseValue() throws Exception {
        var mapper = new ObjectMapper();

        assertEquals("\"ingress\"", mapper.writeValueAsString(OrchestrationCategory.INGRESS));
        assertEquals(OrchestrationCategory.INGRESS, mapper.readValue("\"ingress\"", OrchestrationCategory.class));
        assertEquals(OrchestrationCategory.INGRESS, mapper.readValue("\"INGRESS\"", OrchestrationCategory.class));
    }

    @Test
    void rejectsDuplicateEnabledStageAndCycle() {
        var first = new OrchestrationNode("ingress-1", OrchestrationCategory.INGRESS, "transport-mqtt", "MQTT", Map.of(), true);
        var second = new OrchestrationNode("ingress-2", OrchestrationCategory.INGRESS, "transport-tcp", "TCP", Map.of(), true);
        var definition = new OrchestrationDefinition("gateway", "Gateway", 1, OrchestrationDefinition.Status.DRAFT,
                List.of(first, second), List.of(new OrchestrationEdge(first.id(), second.id()), new OrchestrationEdge(second.id(), first.id())), Map.of(), null);
        var errors = OrchestrationValidator.validate(definition);
        assertTrue(errors.stream().anyMatch(error -> error.contains("只能有一个")));
        assertTrue(errors.stream().anyMatch(error -> error.contains("环路")));
    }

    @Test
    void acceptsASequentialGatewayPipeline() {
        var nodes = List.of(
                new OrchestrationNode("ingress", OrchestrationCategory.INGRESS, "transport-mqtt", "MQTT", Map.of(), true),
                new OrchestrationNode("handshake", OrchestrationCategory.HANDSHAKE, "handshake-basic", "Handshake", Map.of(), true),
                new OrchestrationNode("auth", OrchestrationCategory.AUTHENTICATION, "registry-device", "Registry", Map.of(), true),
                new OrchestrationNode("protocol", OrchestrationCategory.PROTOCOL, "protocol-raw", "Raw", Map.of(), true),
                new OrchestrationNode("dispatch", OrchestrationCategory.DISPATCH, "message-bus-kafka", "Kafka", Map.of(), true));
        var edges = List.of(new OrchestrationEdge("ingress", "handshake"), new OrchestrationEdge("handshake", "auth"),
                new OrchestrationEdge("auth", "protocol"), new OrchestrationEdge("protocol", "dispatch"));
        assertTrue(OrchestrationValidator.validate(new OrchestrationDefinition("gateway", "Gateway", 1, null, nodes, edges, Map.of(), null)).isEmpty());
    }

    @Test
    void executesThroughInvokerAndStopsOnTerminalResultWithLogs() {
        var nodes = List.of(
                new OrchestrationNode("ingress", OrchestrationCategory.INGRESS, "transport-mqtt", "MQTT", Map.of(), true),
                new OrchestrationNode("auth", OrchestrationCategory.AUTHENTICATION, "registry-device", "Registry", Map.of(), true));
        var definition = new OrchestrationDefinition("gateway", "Gateway", 1, null, nodes,
                List.of(new OrchestrationEdge("ingress", "auth")), Map.of(), null);
        var engine = new OrchestrationEngine();
        var result = engine.execute(definition, new GatewayContext("trace-1", "connection-1", "node-1", "mqtt", "payload", Map.of(), Map.of(), Map.of(), Map.of(), Map.of()),
                (node, context) -> node.id().equals("auth") ? new GatewayPluginResult(GatewayPluginResult.Status.RESPOND, Map.of("authenticated", true), "accepted", "ok") : GatewayPluginResult.continueWith(Map.of("framed", true)));
        assertEquals(GatewayPluginResult.Status.RESPOND, result.status());
        assertEquals(2, result.logs().size());
        assertEquals(true, result.context().attributes().get("authenticated"));
    }
}
