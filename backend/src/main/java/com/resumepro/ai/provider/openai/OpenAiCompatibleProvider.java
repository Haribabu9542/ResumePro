package com.resumepro.ai.provider.openai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.resumepro.ai.config.AiProperties;
import com.resumepro.ai.provider.AbstractHttpProvider;
import com.resumepro.ai.provider.AiCompletion;
import com.resumepro.ai.provider.AiException;
import com.resumepro.ai.provider.AiModelInfo;
import com.resumepro.ai.provider.AiRequest;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Base for all providers implementing the OpenAI Chat Completions API shape:
 * OpenAI, DeepSeek, Groq and local Ollama (OpenAI-compatible endpoint).
 */
public abstract class OpenAiCompatibleProvider extends AbstractHttpProvider {

    private final AiProperties.ProviderConfig config;
    private final int globalTimeoutMs;
    private final Map<String, AiModelInfo> modelInfos;

    protected OpenAiCompatibleProvider(ObjectMapper mapper,
                                       AiProperties.ProviderConfig config,
                                       int globalTimeoutMs) {
        super(mapper);
        this.config = config;
        this.globalTimeoutMs = globalTimeoutMs;
        this.modelInfos = new LinkedHashMap<>();
        for (AiProperties.ModelConfig mc : config.getModels()) {
            modelInfos.put(mc.getId(), new AiModelInfo(
                    mc.getId(), mc.getDisplayName(), id(),
                    mc.getContextWindow(), mc.getMaxOutputTokens(),
                    mc.getInputPricePerMillion(), mc.getOutputPricePerMillion(),
                    mc.isStreaming(), mc.isJsonMode()));
        }
    }

    /** Fully-qualified chat completions URL (no trailing slash). */
    protected abstract String completionsUrl();

    @Override
    public boolean isEnabled() {
        return config.effectiveEnabled();
    }

    @Override
    public List<AiModelInfo> models() {
        return new ArrayList<>(modelInfos.values());
    }

    @Override
    public AiModelInfo model(String modelId) {
        return modelInfos.get(modelId);
    }

    @Override
    protected int timeoutMs() {
        return config.getTimeoutMs() > 0 ? config.getTimeoutMs() : globalTimeoutMs;
    }

    // ------------------------------------------------------------------
    // Payload shaping
    // ------------------------------------------------------------------

    private Map<String, Object> buildPayload(AiRequest request, boolean stream) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("model", request.modelId());
        List<Map<String, String>> messages = new ArrayList<>(2);
        if (request.system() != null && !request.system().isBlank()) {
            messages.add(Map.of("role", "system", "content", request.system()));
        }
        messages.add(Map.of("role", "user", "content", request.user()));
        payload.put("messages", messages);
        if (request.maxTokens() > 0) payload.put("max_tokens", request.maxTokens());
        payload.put("temperature", request.temperature());
        if (request.jsonMode()) {
            payload.put("response_format", Map.of("type", "json_object"));
        }
        if (stream) {
            payload.put("stream", true);
            payload.put("stream_options", Map.of("include_usage", true));
        }
        return payload;
    }

    private Map<String, String> authHeaders() {
        String key = config.getApiKey();
        if (key != null && !key.isBlank()) {
            return bearer(key);
        }
        return Map.of(); // key-less providers (Ollama)
    }

    // ------------------------------------------------------------------
    // Blocking completion
    // ------------------------------------------------------------------

    @Override
    public AiCompletion complete(AiRequest request) {
        HttpResult result = postJson(completionsUrl(), authHeaders(), buildPayload(request, false));
        ensureSuccess(result);
        JsonNode root = readJson(result.body());
        JsonNode choices = root.path("choices");
        if (!choices.isArray() || choices.isEmpty()) {
            throw new AiException(id(), 200, "Empty response from " + displayName(), false);
        }
        String text = choices.get(0).path("message").path("content").asText("");
        Integer promptTokens = root.path("usage").hasNonNull("prompt_tokens")
                ? root.path("usage").get("prompt_tokens").asInt() : null;
        Integer completionTokens = root.path("usage").hasNonNull("completion_tokens")
                ? root.path("usage").get("completion_tokens").asInt() : null;
        return new AiCompletion(text, promptTokens, completionTokens, request.modelId(), id());
    }

    // ------------------------------------------------------------------
    // Streaming completion
    // ------------------------------------------------------------------

    @Override
    public AiCompletion streamComplete(AiRequest request, StreamHandler handler) {
        if (!supportsStreaming(request.modelId())) {
            // Graceful degradation: deliver a single "token" as the full response.
            return complete(request);
        }
        StringBuilder aggregated = new StringBuilder();
        Integer[] promptTokens = {null};
        Integer[] completionTokens = {null};
        streamSse(completionsUrl(), authHeaders(), buildPayload(request, true), node -> {
            // token deltas
            JsonNode delta = node.path("choices").path(0).path("delta").path("content");
            if (delta.isTextual() && !delta.asText().isEmpty()) {
                aggregated.append(delta.asText());
                handler.onToken(delta.asText());
            }
            // usage (final chunk when include_usage honored)
            JsonNode usage = node.path("usage");
            if (usage.isObject()) {
                if (usage.hasNonNull("prompt_tokens")) promptTokens[0] = usage.get("prompt_tokens").asInt();
                if (usage.hasNonNull("completion_tokens")) completionTokens[0] = usage.get("completion_tokens").asInt();
            }
            return true;
        });
        return new AiCompletion(aggregated.toString(), promptTokens[0], completionTokens[0], request.modelId(), id());
    }
}
