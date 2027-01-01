package com.resumepro.ai.provider.openai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.resumepro.ai.config.AiProperties;
import org.springframework.stereotype.Component;

/**
 * Groq provider — ultra low-latency inference for open models (OpenAI-compatible API).
 * API key via GROQ_API_KEY env var.
 */
@Component
public class GroqProvider extends OpenAiCompatibleProvider {

    private final AiProperties.ProviderConfig config;

    public GroqProvider(AiProperties properties, ObjectMapper mapper) {
        super(mapper, properties.provider("groq"), properties.getTimeoutMs());
        this.config = properties.provider("groq");
    }

    @Override
    public String id() { return "groq"; }

    @Override
    public String displayName() {
        return config.getDisplayName().isBlank() ? "Groq" : config.getDisplayName();
    }

    @Override
    protected String completionsUrl() {
        String base = config.getBaseUrl();
        return base.endsWith("/") ? base + "chat/completions" : base + "/chat/completions";
    }
}
