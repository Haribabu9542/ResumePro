package com.resumepro.ai.provider;

import java.util.List;

/**
 * Abstraction over an AI provider (OpenAI, Anthropic, Gemini, DeepSeek, Groq, Ollama).
 * Implementations perform single attempts; retry, fallback and usage accounting
 * live in {@code AiService}.
 */
public interface AiProvider {

    String id();

    /** Human-readable provider name (never secrets). */
    String displayName();

    /** True when at least one model is configured and the provider is enabled (key present). */
    boolean isEnabled();

    /** Configured models for this provider. */
    List<AiModelInfo> models();

    /** Model metadata lookup, or null if unknown to this provider. */
    AiModelInfo model(String modelId);

    /** Blocking chat completion. Throws {@link AiException} on transport/API failure. */
    AiCompletion complete(AiRequest request) throws AiException;

    /**
     * Streaming completion: pushes deltas to the handler and returns aggregated usage metadata.
     * Default implementation throws an unsupported exception.
     */
    default AiCompletion streamComplete(AiRequest request, StreamHandler handler) throws AiException {
        throw new AiException(id(), 0, "Streaming is not supported by this provider configuration", false);
    }

    default boolean supportsStreaming(String modelId) {
        AiModelInfo info = model(modelId);
        return info != null && info.streaming();
    }

    interface StreamHandler {
        void onToken(String token);
    }
}
