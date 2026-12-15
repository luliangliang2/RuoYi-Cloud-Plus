package org.ssssssss.magicapi.iot.orchestration;

public record OrchestrationEdge(String from, String to) {
    public OrchestrationEdge { if (from == null || from.isBlank() || to == null || to.isBlank()) throw new IllegalArgumentException("edge endpoints must not be blank"); }
}
