package com.resumepro.ai.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
@ConfigurationProperties(prefix = "resumepro.ai")
public class AiProperties {

    private boolean enabled = true;
    private String defaultModel = "";
    private List<String> fallbackChain = new ArrayList<>();
    private int maxPromptChars = 8000;
    private int timeoutMs = 60_000;
    private int maxRetries = 2;
    private final RateLimit rateLimit = new RateLimit();
    private Map<String, ProviderConfig> providers = new LinkedHashMap<>();

    public static class RateLimit {
        private int requestsPerHour = 60;
        private int requestsPerHourAnonymous = 10;

        public int getRequestsPerHour() { return requestsPerHour; }
        public void setRequestsPerHour(int requestsPerHour) { this.requestsPerHour = requestsPerHour; }
        public int getRequestsPerHourAnonymous() { return requestsPerHourAnonymous; }
        public void setRequestsPerHourAnonymous(int value) { this.requestsPerHourAnonymous = value; }
    }

    public static class ProviderConfig {
        private boolean enabled;
        private boolean autoEnableWithKey = true;
        private String apiKey = "";
        private String baseUrl = "";
        private int timeoutMs;
        private String displayName = "";
        private final List<ModelConfig> models = new ArrayList<>();

        public boolean effectiveEnabled() {
            if (models.isEmpty()) return false;
            if (!autoEnableWithKey) return enabled;
            return enabled || (apiKey != null && !apiKey.isBlank());
        }

        public boolean isConfigured() { return !models.isEmpty(); }
        public boolean isKeyless() { return apiKey == null || apiKey.isBlank(); }
        public boolean isAutoEnableWithKey() { return autoEnableWithKey; }
        public void setAutoEnableWithKey(boolean value) { autoEnableWithKey = value; }
        public boolean isEnabled() { return enabled; }
        public void setEnabled(boolean value) { enabled = value; }
        public String getApiKey() { return apiKey == null ? "" : apiKey; }
        public void setApiKey(String value) { apiKey = value; }
        public String getBaseUrl() { return baseUrl == null ? "" : baseUrl; }
        public void setBaseUrl(String value) { baseUrl = value; }
        public int getTimeoutMs() { return timeoutMs; }
        public void setTimeoutMs(int value) { timeoutMs = value; }
        public String getDisplayName() { return displayName == null ? "" : displayName; }
        public void setDisplayName(String value) { displayName = value; }
        public List<ModelConfig> getModels() { return models; }
        public void setModels(List<ModelConfig> values) {
            models.clear();
            if (values != null) {
                values.stream()
                        .filter(model -> model.getId() != null && !model.getId().isBlank())
                        .forEach(models::add);
            }
        }
    }

    public static class ModelConfig {
        private String id = "";
        private String displayName = "";
        private int contextWindow = 128_000;
        private int maxOutputTokens = 4_096;
        private double inputPricePerMillion;
        private double outputPricePerMillion;
        private boolean streaming = true;
        private boolean jsonMode = true;

        public String getId() { return id; }
        public void setId(String value) { id = value == null ? "" : value.trim(); }
        public String getDisplayName() { return displayName == null || displayName.isBlank() ? id : displayName; }
        public void setDisplayName(String value) { displayName = value; }
        public int getContextWindow() { return contextWindow; }
        public void setContextWindow(int value) { contextWindow = value; }
        public int getMaxOutputTokens() { return maxOutputTokens; }
        public void setMaxOutputTokens(int value) { maxOutputTokens = value; }
        public double getInputPricePerMillion() { return inputPricePerMillion; }
        public void setInputPricePerMillion(double value) { inputPricePerMillion = value; }
        public double getOutputPricePerMillion() { return outputPricePerMillion; }
        public void setOutputPricePerMillion(double value) { outputPricePerMillion = value; }
        public boolean isStreaming() { return streaming; }
        public void setStreaming(boolean value) { streaming = value; }
        public boolean isJsonMode() { return jsonMode; }
        public void setJsonMode(boolean value) { jsonMode = value; }
    }

    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean value) { enabled = value; }
    public String getDefaultModel() { return defaultModel; }
    public void setDefaultModel(String value) { defaultModel = value; }
    public List<String> getFallbackChain() { return fallbackChain; }
    public void setFallbackChain(List<String> value) {
        fallbackChain = value == null ? new ArrayList<>() : value.stream()
                .filter(model -> model != null && !model.isBlank())
                .map(String::trim)
                .toList();
    }
    public int getMaxPromptChars() { return maxPromptChars; }
    public void setMaxPromptChars(int value) { maxPromptChars = value; }
    public int getTimeoutMs() { return timeoutMs; }
    public void setTimeoutMs(int value) { timeoutMs = value; }
    public int getMaxRetries() { return maxRetries; }
    public void setMaxRetries(int value) { maxRetries = value; }
    public RateLimit getRateLimit() { return rateLimit; }
    public Map<String, ProviderConfig> getProviders() { return providers; }
    public void setProviders(Map<String, ProviderConfig> value) {
        providers = value == null ? new LinkedHashMap<>() : value;
    }

    public ProviderConfig provider(String id) {
        return providers.getOrDefault(id, new ProviderConfig());
    }
}
