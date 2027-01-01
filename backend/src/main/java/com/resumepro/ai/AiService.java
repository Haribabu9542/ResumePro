package com.resumepro.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.resumepro.ai.config.AiProperties;
import com.resumepro.ai.provider.AiCompletion;
import com.resumepro.ai.provider.AiException;
import com.resumepro.ai.provider.AiModelInfo;
import com.resumepro.ai.provider.AiProvider;
import com.resumepro.ai.provider.AiProviderRegistry;
import com.resumepro.ai.provider.AiRequest;
import com.resumepro.security.CurrentUser;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.function.Consumer;

/**
 * AI orchestration layer: model resolution, retry with exponential backoff
 * (honoring upstream Retry-After), ordered fallback across models, usage
 * recording, and transparent cost estimation.
 */
@Service
public class AiService {

    private static final Logger log = LoggerFactory.getLogger(AiService.class);

    private final AiProviderRegistry registry;
    private final AiUsageRecorder usageRecorder;
    private final com.resumepro.security.UserSyncService userSyncService;
    private final ObjectMapper mapper;

    /**
     * Result of a completed AI call. `json` is non-null only when the action requested
     * structured JSON and the model produced parseable JSON.
     */
    public record AiResult(
            String action,
            String text,
            JsonNode json,
            boolean structured,
            String providerId,
            String modelId,
            Integer promptTokens,
            Integer completionTokens,
            double costEstimateUsd,
            boolean usedFallback
    ) {}

    public AiService(AiProviderRegistry registry,
                     AiUsageRecorder usageRecorder,
                     com.resumepro.security.UserSyncService userSyncService,
                     ObjectMapper mapper) {
        this.registry = registry;
        this.usageRecorder = usageRecorder;
        this.userSyncService = userSyncService;
        this.mapper = mapper;
    }

    // ------------------------------------------------------------------
    // Availability
    // ------------------------------------------------------------------

    public boolean isAvailable() {
        return registry.properties().isEnabled() && registry.anyAvailable();
    }

    public List<String> availableModelIds() {
        List<String> ids = new ArrayList<>();
        for (AiProvider provider : registry.enabledProviders()) {
            provider.models().forEach(m -> ids.add(m.id()));
        }
        return ids;
    }

    public List<AiModelInfo> availableModels() {
        List<AiModelInfo> models = new ArrayList<>();
        for (AiProvider provider : registry.enabledProviders()) {
            models.addAll(provider.models());
        }
        return models;
    }

    public AiModelInfo modelInfo(String modelId) {
        return registry.findModel(modelId);
    }

    // ------------------------------------------------------------------
    // Public API
    // ------------------------------------------------------------------

    /** Blocking generation. */
    public AiResult generate(PromptCatalog.Action action,
                              String content,
                              String jobDescription,
                              String targetRole,
                              String requestedModel,
                              CurrentUser.Info currentUser) {
        requireAvailable();
        validate(action, content, jobDescription, targetRole);
        BuiltInput input = prepare(action, content, jobDescription, targetRole, requestedModel);
        return executeChain(action, input, currentUser, false, null);
    }

    /**
     * Streaming generation: tokens are pushed to the consumer as they arrive.
     * Falls back to a single-chunk emission when the provider/model lacks streaming support.
     */
    public AiResult streamGenerate(PromptCatalog.Action action,
                                    String content,
                                    String jobDescription,
                                    String targetRole,
                                    String requestedModel,
                                    CurrentUser.Info currentUser,
                                    Consumer<String> tokenConsumer) {
        requireAvailable();
        validate(action, content, jobDescription, targetRole);
        BuiltInput input = prepare(action, content, jobDescription, targetRole, requestedModel);
        return executeChain(action, input, currentUser, true, tokenConsumer);
    }

    // ------------------------------------------------------------------
    // Internals
    // ------------------------------------------------------------------

    private void requireAvailable() {
        if (!isAvailable()) {
            throw new AiUnavailableException(
                    "AI is not configured. Add at least one provider API key (e.g. OPENAI_API_KEY) " +
                    "to enable AI features.");
        }
    }

    private void validate(PromptCatalog.Action action, String content, String jobDescription, String targetRole) {
        if (action == null) {
            throw new IllegalArgumentException("action must not be null");
        }
        if (content == null || content.isBlank()) {
            throw new IllegalArgumentException("content must not be blank");
        }
        int max = registry.properties().getMaxPromptChars();
        int totalChars = content.length()
                + (jobDescription == null ? 0 : jobDescription.length())
                + (targetRole == null ? 0 : targetRole.length());
        if (totalChars > max) {
            throw new IllegalArgumentException(
                    "prompt is too long (" + totalChars + " chars; max " + max + ")");
        }
    }

    private record BuiltInput(PromptCatalog.BuiltPrompt prompt, List<String> chain) {}

    private BuiltInput prepare(PromptCatalog.Action action,
                               String content,
                               String jobDescription,
                               String targetRole,
                               String requestedModel) {
        PromptCatalog.BuiltPrompt prompt = PromptCatalog.build(action, content, jobDescription, targetRole);

        List<String> available = availableModelIds();
        if (available.isEmpty()) {
            throw new AiUnavailableException("No AI model is configured.");
        }

        List<String> chain = new ArrayList<>();
        String first;
        if (requestedModel != null && !requestedModel.isBlank()) {
            first = requestedModel.trim();
        } else {
            first = registry.defaultModel();
        }
        if (registry.ownerOf(first).isEmpty()) {
            throw new IllegalArgumentException(
                    "Unknown model '" + first + "'. Available models: " + available);
        }
        chain.add(first);
        for (String fallback : registry.fallbackChain()) {
            if (!chain.contains(fallback) && registry.ownerOf(fallback).isPresent()) {
                chain.add(fallback);
            }
        }
        return new BuiltInput(prompt, chain);
    }

    private AiResult executeChain(PromptCatalog.Action action,
                                  BuiltInput input,
                                  CurrentUser.Info currentUser,
                                  boolean streaming,
                                  Consumer<String> tokenConsumer) {
        Optional<java.util.UUID> userId = currentUser == null
                ? Optional.empty() : userSyncService.ensureUser(currentUser);

        String primaryModel = input.chain().get(0);
        AiException lastFailure = null;
        boolean[] emittedAnyToken = {false};

        for (String modelId : input.chain()) {
            AiProvider provider = registry.ownerOf(modelId).orElse(null);
            if (provider == null) continue;
            AiModelInfo info = provider.model(modelId);
            if (info == null) continue;

            int maxTokens = Math.min(action.maxTokens, info.maxOutputTokens());
            boolean jsonMode = action.jsonMode && info.jsonMode();
            AiRequest request = new AiRequest(modelId, input.prompt().system(), input.prompt().user(),
                    maxTokens, action.temperature, jsonMode);

            int attempts = 1 + Math.max(0, registry.properties().getMaxRetries());
            for (int attempt = 1; attempt <= attempts; attempt++) {
                try {
                    AiCompletion completion;
                    if (streaming && tokenConsumer != null && provider.supportsStreaming(modelId)) {
                        completion = provider.streamComplete(request, token -> {
                            emittedAnyToken[0] = true;
                            tokenConsumer.accept(token);
                        });
                    } else {
                        completion = provider.complete(request);
                        if (streaming && tokenConsumer != null) {
                            // single-chunk emission keeps the client contract uniform
                            tokenConsumer.accept(completion.text());
                            emittedAnyToken[0] = true;
                        }
                    }
                    JsonNode json = action.jsonMode ? tryParseJson(completion.text()) : null;
                    double cost = estimateCostUsd(info, completion);
                    usageRecorder.record(userId, action.name(), modelId, completion.totalTokens());
                    boolean usedFallback = !modelId.equals(primaryModel);
                    if (usedFallback) {
                        log.warn("AI action {} served by fallback model {} (primary {} failed: {})",
                                action, modelId, primaryModel,
                                lastFailure == null ? "n/a" : lastFailure.getMessage());
                    }
                    return new AiResult(action.name(), completion.text(), json, json != null,
                            provider.id(), modelId, completion.promptTokens(), completion.completionTokens(),
                            cost, usedFallback);
                } catch (AiException e) {
                    lastFailure = e;
                    // If tokens already streamed to the client, retrying would duplicate output.
                    if (streaming && tokenConsumer != null && emittedAnyToken[0]) {
                        throw e;
                    }
                    if (!e.retryable()) break; // move to next model in chain
                    if (attempt < attempts) {
                        if (!backoff(e.retryAfterSeconds(), attempt)) {
                            throw e;
                        }
                    }
                }
            }
        }
        throw lastFailure != null ? lastFailure
                : new AiUnavailableException("No configured AI model could serve this request.");
    }

    static long backoffDelayMillis(Integer retryAfterSeconds, int attempt) {
        if (retryAfterSeconds != null && retryAfterSeconds >= 0) {
            return Math.min(30_000L, retryAfterSeconds * 1000L);
        }
        int exponent = Math.min(Math.max(attempt - 1, 0), 4);
        return 500L << exponent;
    }

    boolean backoff(Integer retryAfterSeconds, int attempt) {
        try {
            Thread.sleep(backoffDelayMillis(retryAfterSeconds, attempt));
            return true;
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
            return false;
        }
    }

    private JsonNode tryParseJson(String text) {
        if (text == null || text.isBlank()) return null;
        String candidate = text.trim();
        // Tolerate markdown-fenced JSON
        int start = candidate.indexOf('{');
        int end = candidate.lastIndexOf('}');
        if (start >= 0 && end > start) {
            candidate = candidate.substring(start, end + 1);
        }
        try {
            JsonNode node = mapper.readTree(candidate);
            return node.isObject() ? node : null;
        } catch (Exception e) {
            return null;
        }
    }

    private double estimateCostUsd(AiModelInfo info, AiCompletion completion) {
        double prompt = completion.promptTokens() == null ? 0 : completion.promptTokens();
        double completionTokens = completion.completionTokens() == null ? 0 : completion.completionTokens();
        double cost = (prompt / 1_000_000d) * info.inputPricePerMillion()
                + (completionTokens / 1_000_000d) * info.outputPricePerMillion();
        return Math.round(cost * 1_000_000d) / 1_000_000d;
    }

    AiProperties propertiesForTest() {
        return registry.properties();
    }
}
