package com.resumepro.ai.provider;

/**
 * Public model metadata. Never contains credentials.
 */
public record AiModelInfo(
        String id,
        String displayName,
        String providerId,
        int contextWindow,
        int maxOutputTokens,
        double inputPricePerMillion,
        double outputPricePerMillion,
        boolean streaming,
        boolean jsonMode
) {}
