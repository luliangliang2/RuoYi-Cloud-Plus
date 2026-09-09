package org.ssssssss.magicapi.iot.orchestration;

import java.time.Instant;
import java.util.*;

/** Executes only validated definitions through the supplied controlled plugin invoker. */
public final class OrchestrationEngine {
    public OrchestrationExecutionResult execute(OrchestrationDefinition definition, GatewayContext initialContext,
                                                GatewayPluginInvoker invoker) {
        Objects.requireNonNull(definition, "definition"); Objects.requireNonNull(initialContext, "initialContext"); Objects.requireNonNull(invoker, "invoker");
        var errors = OrchestrationValidator.validate(definition);
        if (!errors.isEmpty()) throw new IllegalArgumentException(String.join("; ", errors));
        var logs = new ArrayList<OrchestrationExecutionLog>(); var context = initialContext;
        for (var node : ordered(definition)) {
            long start = System.nanoTime(); GatewayPluginResult result;
            try { result = Objects.requireNonNull(invoker.invoke(node, context), "plugin result"); }
            catch (RuntimeException exception) { result = GatewayPluginResult.error(exception.getMessage() == null ? exception.getClass().getSimpleName() : exception.getMessage()); }
            logs.add(new OrchestrationExecutionLog(node.id(), node.pluginId(), node.category(), result.status(), (System.nanoTime() - start) / 1_000_000, result.reason(), Instant.now()));
            context = context.withAttributes(result.output());
            if (result.status() != GatewayPluginResult.Status.CONTINUE) return new OrchestrationExecutionResult(result.status(), context, logs);
        }
        return new OrchestrationExecutionResult(GatewayPluginResult.Status.CONTINUE, context, logs);
    }

    private static List<OrchestrationNode> ordered(OrchestrationDefinition definition) {
        var enabled = definition.nodes().stream().filter(OrchestrationNode::enabled).toList();
        var byId = new HashMap<String, OrchestrationNode>(); enabled.forEach(node -> byId.put(node.id(), node));
        var next = new HashMap<String, List<String>>(); var incoming = new HashMap<String, Integer>();
        enabled.forEach(node -> { next.put(node.id(), new ArrayList<>()); incoming.put(node.id(), 0); });
        definition.edges().forEach(edge -> { if (byId.containsKey(edge.from()) && byId.containsKey(edge.to())) { next.get(edge.from()).add(edge.to()); incoming.merge(edge.to(), 1, Integer::sum); } });
        var ready = new PriorityQueue<String>(Comparator.comparingInt((String id) -> byId.get(id).category().ordinal()).thenComparing(id -> id));
        incoming.forEach((id, count) -> { if (count == 0) ready.add(id); });
        var result = new ArrayList<OrchestrationNode>();
        while (!ready.isEmpty()) { String id = ready.remove(); result.add(byId.get(id)); for (String target : next.get(id)) if (incoming.merge(target, -1, Integer::sum) == 0) ready.add(target); }
        if (result.size() != enabled.size()) throw new IllegalArgumentException("Orchestration contains a cycle among enabled nodes");
        return List.copyOf(result);
    }
}
