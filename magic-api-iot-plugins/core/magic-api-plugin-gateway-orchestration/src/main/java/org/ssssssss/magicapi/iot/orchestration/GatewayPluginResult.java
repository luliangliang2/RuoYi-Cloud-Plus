package org.ssssssss.magicapi.iot.orchestration;

import java.util.Map;

public record GatewayPluginResult(Status status, Map<String, Object> output, String reason, Object response) {
    public GatewayPluginResult {
        status = status == null ? Status.ERROR : status;
        output = output == null ? Map.of() : Map.copyOf(output);
        reason = reason == null ? "" : reason;
    }
    public static GatewayPluginResult continueWith(Map<String, Object> output) { return new GatewayPluginResult(Status.CONTINUE, output, "", null); }
    public static GatewayPluginResult error(String reason) { return new GatewayPluginResult(Status.ERROR, Map.of(), reason, null); }
    public enum Status { CONTINUE, RESPOND, FORWARD, DROP, REJECT, CLOSE, ERROR }
}
