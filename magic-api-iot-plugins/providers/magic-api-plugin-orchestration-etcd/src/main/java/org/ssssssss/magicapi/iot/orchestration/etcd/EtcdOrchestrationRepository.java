package org.ssssssss.magicapi.iot.orchestration.etcd;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.etcd.jetcd.ByteSequence;
import io.etcd.jetcd.Client;
import io.etcd.jetcd.KeyValue;
import io.etcd.jetcd.op.Cmp;
import io.etcd.jetcd.op.CmpTarget;
import io.etcd.jetcd.op.Op;
import io.etcd.jetcd.options.GetOption;
import org.ssssssss.magicapi.iot.orchestration.OrchestrationDefinition;
import org.ssssssss.magicapi.iot.orchestration.OrchestrationRepository;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.concurrent.TimeUnit;

public final class EtcdOrchestrationRepository implements OrchestrationRepository, AutoCloseable {
    private final Client client;
    private final ObjectMapper mapper;
    private final EtcdOrchestrationRepositoryProperties properties;

    public EtcdOrchestrationRepository(Client client, ObjectMapper mapper, EtcdOrchestrationRepositoryProperties properties) {
        this.client = Objects.requireNonNull(client, "client");
        this.mapper = Objects.requireNonNull(mapper, "mapper");
        this.properties = Objects.requireNonNull(properties, "properties");
    }

    @Override public List<OrchestrationDefinition> list() {
        try {
            var response = client.getKVClient().get(bytes(properties.getRootPrefix()), GetOption.builder().isPrefix(true).build()).get(timeout(), TimeUnit.MILLISECONDS);
            return response.getKvs().stream().filter(kv -> decode(kv.getKey()).endsWith("/current")).map(this::read)
                    .sorted(Comparator.comparing(OrchestrationDefinition::id)).toList();
        } catch (Exception exception) { throw failure("list orchestrations", exception); }
    }

    @Override public Optional<OrchestrationDefinition> find(String id) {
        keyPart(id);
        try {
            var response = client.getKVClient().get(currentKey(id)).get(timeout(), TimeUnit.MILLISECONDS);
            return response.getKvs().stream().findFirst().map(this::read);
        } catch (Exception exception) { throw failure("read orchestration " + id, exception); }
    }

    @Override public OrchestrationDefinition save(OrchestrationDefinition definition) {
        Objects.requireNonNull(definition, "definition");
        String id = keyPart(definition.id());
        try {
            var currentResponse = client.getKVClient().get(currentKey(definition.id())).get(timeout(), TimeUnit.MILLISECONDS);
            KeyValue currentKeyValue = currentResponse.getKvs().stream().findFirst().orElse(null);
            int actualVersion = currentKeyValue == null ? 0 : read(currentKeyValue).version();
            if (definition.version() != actualVersion + 1) throw new IllegalStateException("Orchestration version conflict: expected=" + (actualVersion + 1) + ", actual=" + definition.version());
            long currentRevision = currentKeyValue == null ? 0 : currentKeyValue.getModRevision();
            var transaction = client.getKVClient().txn().If(
                    currentRevision == 0 ? new Cmp(currentKey(definition.id()), Cmp.Op.EQUAL, CmpTarget.version(0)) : new Cmp(currentKey(definition.id()), Cmp.Op.EQUAL, CmpTarget.modRevision(currentRevision)),
                    new Cmp(versionKey(definition.id(), definition.version()), Cmp.Op.EQUAL, CmpTarget.version(0)))
                    .Then(Op.put(versionKey(definition.id(), definition.version()), bytes(write(definition)), io.etcd.jetcd.options.PutOption.DEFAULT),
                            Op.put(currentKey(definition.id()), bytes(write(definition)), io.etcd.jetcd.options.PutOption.DEFAULT))
                    .commit().get(timeout(), TimeUnit.MILLISECONDS);
            if (!transaction.isSucceeded()) throw new IllegalStateException("Orchestration version conflict: concurrent update detected");
            return definition;
        } catch (IllegalStateException exception) { throw exception; }
        catch (Exception exception) { throw failure("save orchestration " + id, exception); }
    }

    @Override public OrchestrationDefinition publish(String id) {
        OrchestrationDefinition current = require(id);
        return replaceCurrent(copy(current, OrchestrationDefinition.Status.PUBLISHED));
    }

    @Override public OrchestrationDefinition rollback(String id) {
        OrchestrationDefinition current = require(id);
        if (current.version() <= 1) return replaceCurrent(copy(current, OrchestrationDefinition.Status.ROLLED_BACK));
        try {
            var response = client.getKVClient().get(versionKey(id, current.version() - 1)).get(timeout(), TimeUnit.MILLISECONDS);
            OrchestrationDefinition previous = response.getKvs().stream().findFirst().map(this::read)
                    .orElseThrow(() -> new IllegalStateException("Previous orchestration version not found: " + id));
            return save(new OrchestrationDefinition(id, current.name(), current.version() + 1, OrchestrationDefinition.Status.ROLLED_BACK,
                    previous.nodes(), previous.edges(), previous.metadata(), null));
        } catch (IllegalStateException exception) { throw exception; }
        catch (Exception exception) { throw failure("rollback orchestration " + id, exception); }
    }

    @Override public void delete(String id) {
        keyPart(id);
        try { client.getKVClient().delete(bytes(prefix(id)), io.etcd.jetcd.options.DeleteOption.builder().isPrefix(true).build()).get(timeout(), TimeUnit.MILLISECONDS); }
        catch (Exception exception) { throw failure("delete orchestration " + id, exception); }
    }

    public boolean isAvailable() {
        try { client.getKVClient().get(bytes(properties.getRootPrefix()), GetOption.builder().withLimit(1).isPrefix(true).build()).get(timeout(), TimeUnit.MILLISECONDS); return true; }
        catch (Exception exception) { return false; }
    }

    private OrchestrationDefinition require(String id) { return find(id).orElseThrow(() -> new IllegalArgumentException("Orchestration not found: " + id)); }
    private OrchestrationDefinition replaceCurrent(OrchestrationDefinition definition) {
        try { client.getKVClient().put(currentKey(definition.id()), bytes(write(definition))).get(timeout(), TimeUnit.MILLISECONDS); return definition; }
        catch (Exception exception) { throw failure("update orchestration status " + definition.id(), exception); }
    }
    private OrchestrationDefinition copy(OrchestrationDefinition source, OrchestrationDefinition.Status status) { return new OrchestrationDefinition(source.id(), source.name(), source.version(), status, source.nodes(), source.edges(), source.metadata(), null); }
    private OrchestrationDefinition read(KeyValue value) { try { return mapper.readValue(value.getValue().toString(StandardCharsets.UTF_8), OrchestrationDefinition.class); } catch (Exception exception) { throw new IllegalStateException("Invalid orchestration record: " + decode(value.getKey()), exception); } }
    private String write(OrchestrationDefinition definition) { try { return mapper.writeValueAsString(definition); } catch (Exception exception) { throw new IllegalStateException("Failed to serialize orchestration: " + definition.id(), exception); } }
    private String keyPart(String id) { if (id == null || id.isBlank()) throw new IllegalArgumentException("orchestration id must not be blank"); return Base64.getUrlEncoder().withoutPadding().encodeToString(id.getBytes(StandardCharsets.UTF_8)); }
    private ByteSequence currentKey(String id) { return bytes(prefix(id) + "current"); }
    private ByteSequence versionKey(String id, int version) { if (version < 1) throw new IllegalArgumentException("version must be positive"); return bytes(prefix(id) + "versions/" + version); }
    private String prefix(String id) { return properties.getRootPrefix() + keyPart(id) + "/"; }
    private String decode(ByteSequence key) { return key.toString(StandardCharsets.UTF_8); }
    private static ByteSequence bytes(String value) { return ByteSequence.from(value, StandardCharsets.UTF_8); }
    private long timeout() { return properties.getRequestTimeout().toMillis(); }
    private static IllegalStateException failure(String operation, Exception exception) { return new IllegalStateException("Failed to " + operation + " in etcd", exception); }
    @Override public void close() { client.close(); }
}
