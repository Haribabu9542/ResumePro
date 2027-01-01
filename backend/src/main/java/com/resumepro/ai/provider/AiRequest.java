package com.resumepro.ai.provider;

/**
 * Provider-agnostic completion request.
 *
 * @param modelId     provider-specific model id (e.g. "gpt-4.1", "claude-sonnet-4-5")
 * @param system      system prompt
 * @param user        user message content
 * @param maxTokens   max output tokens hint
 * @param temperature sampling temperature (0..1)
 * @param jsonMode    request strict JSON output where the provider supports it
 */
public record AiRequest(
        String modelId,
        String system,
        String user,
        int maxTokens,
        double temperature,
        boolean jsonMode
) {}
