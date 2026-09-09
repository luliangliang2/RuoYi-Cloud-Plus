package org.ssssssss.magicapi.iot.orchestration;

import java.util.*;

public final class OrchestrationValidator {
    private OrchestrationValidator() { }
    public static List<String> validate(OrchestrationDefinition definition) {
        var errors = new ArrayList<String>();
        var ids = new HashSet<String>();
        for (var node : definition.nodes()) {
            if (!ids.add(node.id())) errors.add("节点 ID 重复: " + node.id());
        }
        var incoming = new HashMap<String, Integer>();
        var outgoing = new HashMap<String, Integer>();
        for (var edge : definition.edges()) {
            if (!ids.contains(edge.from())) errors.add("边起点不存在: " + edge.from());
            if (!ids.contains(edge.to())) errors.add("边终点不存在: " + edge.to());
            if (edge.from().equals(edge.to())) errors.add("不允许自环: " + edge.from());
            outgoing.merge(edge.from(), 1, Integer::sum); incoming.merge(edge.to(), 1, Integer::sum);
        }
        for (var category : OrchestrationCategory.values()) {
            var nodes = definition.nodes().stream().filter(n -> n.category() == category && n.enabled()).toList();
            if (nodes.size() > 1 && (category != OrchestrationCategory.SCRIPT)) errors.add("分类只能有一个启用节点: " + category.id());
        }
        boolean endpointsExist = definition.edges().stream().allMatch(edge -> ids.contains(edge.from()) && ids.contains(edge.to()));
        if (!definition.nodes().isEmpty() && endpointsExist && hasCycle(definition.nodes(), definition.edges())) errors.add("编排拓扑存在环路");
        return List.copyOf(errors);
    }
    private static boolean hasCycle(List<OrchestrationNode> nodes, List<OrchestrationEdge> edges) {
        var graph = new HashMap<String, List<String>>(); var state = new HashMap<String, Integer>();
        nodes.forEach(n -> graph.put(n.id(), new ArrayList<>())); edges.forEach(e -> graph.computeIfAbsent(e.from(), k -> new ArrayList<>()).add(e.to()));
        for (var id : graph.keySet()) if (visit(id, graph, state)) return true; return false;
    }
    private static boolean visit(String id, Map<String,List<String>> graph, Map<String,Integer> state) {
        if (state.getOrDefault(id, 0) == 1) return true; if (state.getOrDefault(id, 0) == 2) return false; state.put(id, 1);
        for (var next : graph.getOrDefault(id, List.of())) if (visit(next, graph, state)) return true; state.put(id, 2); return false;
    }
}
