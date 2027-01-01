package com.resumepro.ai.provider.openai;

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

@Component
public class OpenAiProvider extends AbstractHttpProvider {

    private final AiProperties.ProviderConfig config;
    private final int globalTimeoutMs;
    private final Map<String, AiModelInfo> modelInfos = new LinkedHashMap<>();

    public OpenAiProvider(AiProperties properties, ObjectMapper mapper) {
        super(mapper);
        this.config = properties.provider("openai");
        this.globalTimeoutMs = properties.getTimeoutMs();
        for (AiProperties.ModelConfig model : config.getModels()) {
            modelInfos.put(model.getId(), new AiModelInfo(
                    model.getId(), model.getDisplayName(), id(),
                    model.getContextWindow(), model.getMaxOutputTokens(),
                    model.getInputPricePerMillion(), model.getOutputPricePerMillion(),
                    model.isStreaming(), model.isJsonMode()));
        }
    }

    @Override
    public String id() { return "openai"; }

    @Override
    public String displayName() {
        return config.getDisplayName().isBlank() ? "OpenAI" : config.getDisplayName();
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

    private String responsesUrl() {
        String base = config.getBaseUrl();
        return base.endsWith("/") ? base + "responses" : base + "/responses";
    }

    private Map<String, String> authHeaders() {
        return bearer(config.getApiKey());
    }

    private Map<String, Object> payload(AiRequest request, boolean stream) {
        Map<String, Object> body = new HashMap<>();
        body.put("model", request.modelId());
        body.put("instructions", request.system());
        body.put("input", request.user());
        body.put("max_output_tokens", request.maxTokens());
        if (request.jsonMode()) {
            body.put("text", Map.of("format", Map.of("type", "json_object")));
        }
        if (stream) body.put("stream", true);
        return body;
    }

    private String outputText(JsonNode response) {
        JsonNode direct = response.path("output_text");
        if (direct.isTextual()) return direct.asText();

        StringBuilder text = new StringBuilder();
        JsonNode output = response.path("output");
        if (output.isArray()) {
            for (JsonNode item : output) {
                JsonNode content = item.path("content");
                if (!content.isArray()) continue;
                for (JsonNode block : content) {
                    if ("output_text".equals(block.path("type").asText())) {
                        text.append(block.path("text").asText(""));
                    }
                }
            }
        }
        return text.toString();
    }

    @Override
    public AiCompletion complete(AiRequest request) {
        HttpResult result = postJson(responsesUrl(), authHeaders(), payload(request, false));
        ensureSuccess(result);
        JsonNode root = readJson(result.body());
        String text = outputText(root);
        if (text.isBlank()) {
            throw new AiException(id(), 200, "Empty response from " + displayName(), false);
        }
        Integer promptTokens = root.path("usage").hasNonNull("input_tokens")
                ? root.path("usage").get("input_tokens").asInt() : null;
        Integer completionTokens = root.path("usage").hasNonNull("output_tokens")
                ? root.path("usage").get("output_tokens").asInt() : null;
        return new AiCompletion(text, promptTokens, completionTokens, request.modelId(), id());
    }

    @Override
    public AiCompletion streamComplete(AiRequest request, StreamHandler handler) {
        if (!supportsStreaming(request.modelId())) return complete(request);
        StringBuilder text = new StringBuilder();
        Integer[] promptTokens = {null};
        Integer[] completionTokens = {null};
        streamSse(responsesUrl(), authHeaders(), payload(request, true), node -> {
            String type = node.path("type").asText();
            if ("response.output_text.delta".equals(type)) {
                String delta = node.path("delta").asText("");
                if (!delta.isEmpty()) {
                    text.append(delta);
                    handler.onToken(delta);
                }
            } else if ("response.completed".equals(type)) {
                JsonNode usage = node.path("response").path("usage");
                if (usage.hasNonNull("input_tokens")) promptTokens[0] = usage.get("input_tokens").asInt();
                if (usage.hasNonNull("output_tokens")) completionTokens[0] = usage.get("output_tokens").asInt();
            } else if ("response.failed".equals(type)) {
                throw new AiException(id(), 200,
                        extractErrorMessage(node.path("response").path("error"), "OpenAI response failed."), false);
            }
            return true;
        });
        if (text.isEmpty()) throw new AiException(id(), 200, "Empty streaming response from OpenAI.", false);
        return new AiCompletion(text.toString(), promptTokens[0], completionTokens[0], request.modelId(), id());
    }
}
