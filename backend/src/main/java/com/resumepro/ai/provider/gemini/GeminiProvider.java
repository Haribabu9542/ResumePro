package com.resumepro.ai.provider.gemini;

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
 * Google Gemini provider (generativelanguage API). API key via GEMINI_API_KEY env var.
 * Streaming uses streamGenerateContent?alt=sse.
 */
@Component
public class GeminiProvider extends AbstractHttpProvider {

    private final AiProperties.ProviderConfig config;
    private final int globalTimeoutMs;
    private final Map<String, AiModelInfo> modelInfos;

    public GeminiProvider(AiProperties properties, ObjectMapper mapper) {
        super(mapper);
        this.config = properties.provider("gemini");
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
    public String id() { return "gemini"; }

    @Override
    public String displayName() {
        return config.getDisplayName().isBlank() ? "Google Gemini" : config.getDisplayName();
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

    private String generateUrl(String modelId, boolean stream) {
        String base = config.getBaseUrl();
        String trimmed = base.endsWith("/") ? base.substring(0, base.length() - 1) : base;
        String method = stream ? "streamGenerateContent?alt=sse" : "generateContent";
        return trimmed + "/v1beta/models/" + modelId + ":" + method;
    }

    private Map<String, String> authHeaders() {
        return Map.of("x-goog-api-key", config.getApiKey());
    }

    private Map<String, Object> buildPayload(AiRequest request) {
        Map<String, Object> payload = new HashMap<>();
        if (request.system() != null && !request.system().isBlank()) {
            payload.put("systemInstruction", Map.of(
                    "parts", List.of(Map.of("text", request.system()))));
        }
        payload.put("contents", List.of(Map.of(
                "role", "user",
                "parts", List.of(Map.of("text", request.user())))));
        Map<String, Object> generationConfig = new HashMap<>();
        if (request.maxTokens() > 0) generationConfig.put("maxOutputTokens", request.maxTokens());
        generationConfig.put("temperature", request.temperature());
        if (request.jsonMode()) generationConfig.put("responseMimeType", "application/json");
        payload.put("generationConfig", generationConfig);
        return payload;
    }

    private static String extractText(JsonNode chunk) {
        StringBuilder text = new StringBuilder();
        JsonNode parts = chunk.path("candidates").path(0).path("content").path("parts");
        if (parts.isArray()) {
            for (JsonNode part : parts) {
                if (part.hasNonNull("text")) text.append(part.get("text").asText());
            }
        }
        return text.toString();
    }

    @Override
    public AiCompletion complete(AiRequest request) {
        HttpResult result = postJson(generateUrl(request.modelId(), false), authHeaders(), buildPayload(request));
        ensureSuccess(result);
        JsonNode root = readJson(result.body());
        String text = extractText(root);
        if (text.isEmpty()) {
            JsonNode blockedReason = root.path("promptFeedback").path("blockReason");
            throw new AiException(id(), 200,
                    blockedReason.isTextual()
                            ? "Gemini blocked the request (" + blockedReason.asText() + ")"
                            : "Empty response from " + displayName(), false);
        }
        Integer promptTokens = root.path("usageMetadata").hasNonNull("promptTokenCount")
                ? root.path("usageMetadata").get("promptTokenCount").asInt() : null;
        Integer completionTokens = root.path("usageMetadata").hasNonNull("candidatesTokenCount")
                ? root.path("usageMetadata").get("candidatesTokenCount").asInt() : null;
        return new AiCompletion(text, promptTokens, completionTokens, request.modelId(), id());
    }

    @Override
    public AiCompletion streamComplete(AiRequest request, StreamHandler handler) {
        if (!supportsStreaming(request.modelId())) {
            return complete(request);
        }
        StringBuilder aggregated = new StringBuilder();
        Integer[] promptTokens = {null};
        Integer[] completionTokens = {null};
        streamSse(generateUrl(request.modelId(), true), authHeaders(), buildPayload(request), node -> {
            String token = extractText(node);
            if (!token.isEmpty()) {
                aggregated.append(token);
                handler.onToken(token);
            }
            JsonNode usage = node.path("usageMetadata");
            if (usage.hasNonNull("promptTokenCount")) promptTokens[0] = usage.get("promptTokenCount").asInt();
            if (usage.hasNonNull("candidatesTokenCount")) completionTokens[0] = usage.get("candidatesTokenCount").asInt();
            return true;
        });
        return new AiCompletion(aggregated.toString(), promptTokens[0], completionTokens[0], request.modelId(), id());
    }
}
