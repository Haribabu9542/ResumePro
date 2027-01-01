package com.resumepro.ai.provider.anthropic;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.resumepro.ai.config.AiProperties;
import com.resumepro.ai.provider.AbstractHttpProvider;
import com.resumepro.ai.provider.AiCompletion;
import com.resumepro.ai.provider.AiException;
import com.resumepro.ai.provider.AiModelInfo;
import com.resumepro.ai.provider.AiRequest;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Anthropic Claude provider (native Messages API). API key via ANTHROPIC_API_KEY env var.
 * Streaming uses Anthropic SSE events (message_start, content_block_delta, message_delta).
 */
@Component
public class AnthropicProvider extends AbstractHttpProvider {

    public static final String ANTHROPIC_VERSION = "2023-06-01";

    private final AiProperties.ProviderConfig config;
    private final int globalTimeoutMs;
    private final Map<String, AiModelInfo> modelInfos;

    public AnthropicProvider(AiProperties properties, ObjectMapper mapper) {
        super(mapper);
        this.config = properties.provider("anthropic");
        this.globalTimeoutMs = properties.getTimeoutMs();
        this.modelInfos = new LinkedHashMap<>();
        for (AiProperties.ModelConfig mc : config.getModels()) {
            modelInfos.put(mc.getId(), new AiModelInfo(
                    mc.getId(), mc.getDisplayName(), id(),
                    mc.getContextWindow(), mc.getMaxOutputTokens(),
                    mc.getInputPricePerMillion(), mc.getOutputPricePerMillion(),
                    mc.isStreaming(), mc.isJsonMode()));
        }
    }

    @Override
    public String id() { return "anthropic"; }

    @Override
    public String displayName() {
        return config.getDisplayName().isBlank() ? "Anthropic Claude" : config.getDisplayName();
    }

    @Override
    public boolean isEnabled() { return config.effectiveEnabled(); }

    @Override
    public List<AiModelInfo> models() { return new ArrayList<>(modelInfos.values()); }

    @Override
    public AiModelInfo model(String modelId) { return modelInfos.get(modelId); }

    @Override
    protected int timeoutMs() {
        return config.getTimeoutMs() > 0 ? config.getTimeoutMs() : globalTimeoutMs;
    }

    private String messagesUrl() {
        String base = config.getBaseUrl();
        return base.endsWith("/") ? base + "v1/messages" : base + "/v1/messages";
    }

    private Map<String, String> authHeaders() {
        return Map.of(
                "x-api-key", config.getApiKey(),
                "anthropic-version", ANTHROPIC_VERSION);
    }

    private Map<String, Object> buildPayload(AiRequest request, boolean stream) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("model", request.modelId());
        payload.put("max_tokens", Math.max(request.maxTokens(), 1024));
        payload.put("temperature", request.temperature());
        payload.put("system", request.system() == null ? "" : request.system());
        payload.put("messages", List.of(Map.of("role", "user", "content", request.user())));
        if (stream) payload.put("stream", true);
        return payload;
    }

    @Override
    public AiCompletion complete(AiRequest request) {
        HttpResult result = postJson(messagesUrl(), authHeaders(), buildPayload(request, false));
        ensureSuccess(result);
        JsonNode root = readJson(result.body());
        StringBuilder text = new StringBuilder();
        if (root.path("content").isArray()) {
            for (JsonNode block : root.get("content")) {
                if ("text".equals(block.path("type").asText())) {
                    text.append(block.path("text").asText(""));
                }
            }
        }
        if (text.isEmpty()) {
            throw new AiException(id(), 200, "Empty response from " + displayName(), false);
        }
        Integer promptTokens = root.path("usage").hasNonNull("input_tokens")
                ? root.path("usage").get("input_tokens").asInt() : null;
        Integer completionTokens = root.path("usage").hasNonNull("output_tokens")
                ? root.path("usage").get("output_tokens").asInt() : null;
        return new AiCompletion(text.toString(), promptTokens, completionTokens, request.modelId(), id());
    }

    @Override
    public AiCompletion streamComplete(AiRequest request, StreamHandler handler) {
        if (!supportsStreaming(request.modelId())) {
            return complete(request);
        }
        StringBuilder aggregated = new StringBuilder();
        Integer[] promptTokens = {null};
        Integer[] completionTokens = {null};
        streamSse(messagesUrl(), authHeaders(), buildPayload(request, true), node -> {
            String type = node.path("type").asText("");
            switch (type) {
                case "content_block_delta" -> {
                    JsonNode delta = node.path("delta");
                    if ("text_delta".equals(delta.path("type").asText()) && delta.hasNonNull("text")) {
                        String token = delta.get("text").asText();
                        aggregated.append(token);
                        handler.onToken(token);
                    }
                }
                case "message_start" -> {
                    JsonNode usage = node.path("message").path("usage");
                    if (usage.hasNonNull("input_tokens")) promptTokens[0] = usage.get("input_tokens").asInt();
                }
                case "message_delta" -> {
                    JsonNode usage = node.path("usage");
                    if (usage.hasNonNull("output_tokens")) completionTokens[0] = usage.get("output_tokens").asInt();
                }
                case "message_stop" -> { return false; }
                case "error" -> throw new AiException(id(), 200,
                        extractErrorMessage(node, "Upstream stream error from " + displayName()), false);
                default -> { }
            }
            return true;
        });
        return new AiCompletion(aggregated.toString(), promptTokens[0], completionTokens[0], request.modelId(), id());
    }
}
