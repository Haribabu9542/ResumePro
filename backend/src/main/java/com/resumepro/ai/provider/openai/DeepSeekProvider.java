package com.resumepro.ai.provider.openai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.resumepro.ai.config.AiProperties;
import org.springframework.stereotype.Component;

/**
 * DeepSeek provider (OpenAI-compatible API). API key via DEEPSEEK_API_KEY env var.
 */
@Component
public class DeepSeekProvider extends OpenAiCompatibleProvider {

    private final AiProperties.ProviderConfig config;

    public DeepSeekProvider(AiProperties properties, ObjectMapper mapper) {
        super(mapper, properties.provider("deepseek"), properties.getTimeoutMs());
        this.config = properties.provider("deepseek");
    }

    @Override
    public String id() { return "deepseek"; }

    @Override
    public String displayName() {
        return config.getDisplayName().isBlank() ? "DeepSeek" : config.getDisplayName();
    }

    @Override
    protected String completionsUrl() {
        String base = config.getBaseUrl();
        return base.endsWith("/") ? base + "chat/completions" : base + "/chat/completions";
    }
}
