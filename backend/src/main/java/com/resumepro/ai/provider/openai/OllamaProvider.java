package com.resumepro.ai.provider.openai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.resumepro.ai.config.AiProperties;
import org.springframework.stereotype.Component;

/**
 * Self-hosted Ollama provider via its OpenAI-compatible endpoint (/v1).
 * Key-less: enable explicitly with resumepro.ai.providers.ollama.enabled=true
 * (or AI_OLLAMA_ENABLED=true) since no API key signals availability.
 */
@Component
public class OllamaProvider extends OpenAiCompatibleProvider {

    private final AiProperties.ProviderConfig config;

    public OllamaProvider(AiProperties properties, ObjectMapper mapper) {
        super(mapper, properties.provider("ollama"), properties.getTimeoutMs());
        this.config = properties.provider("ollama");
    }

    @Override
    public String id() { return "ollama"; }

    @Override
    public String displayName() {
        return config.getDisplayName().isBlank() ? "Ollama (self-hosted)" : config.getDisplayName();
    }

    @Override
    protected String completionsUrl() {
        String base = config.getBaseUrl();
        return base.endsWith("/") ? base + "chat/completions" : base + "/chat/completions";
    }
}
