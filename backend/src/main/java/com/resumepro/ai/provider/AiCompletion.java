package com.resumepro.ai.provider;

/**
 * Result of one completion call.
 */
public record AiCompletion(
        String text,
        Integer promptTokens,
        Integer completionTokens,
        String modelId,
        String providerId
) {

    public int totalTokens() {
        return (promptTokens == null ? 0 : promptTokens) + (completionTokens == null ? 0 : completionTokens);
    }
}
