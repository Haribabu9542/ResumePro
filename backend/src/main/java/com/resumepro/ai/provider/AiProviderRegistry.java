package com.resumepro.ai.provider;

import com.resumepro.ai.config.AiProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Registry of all AI providers. Resolves model ids to their owning provider and
 * exposes safe public metadata (never secrets) for the frontend model picker.
 */
@Component
public class AiProviderRegistry {

    private static final Logger log = LoggerFactory.getLogger(AiProviderRegistry.class);

    private final AiProperties properties;
    private final List<AiProvider> allProviders;
    private final Map<String, AiProvider> enabledById = new LinkedHashMap<>();
    private final Map<String, AiProvider> ownerByModelId = new LinkedHashMap<>();

    public AiProviderRegistry(AiProperties properties, List<AiProvider> providers) {
        this.properties = properties;
        this.allProviders = List.copyOf(providers);
        List<String> configuredOrder = new ArrayList<>(properties.getProviders().keySet());
        List<AiProvider> orderedProviders = new ArrayList<>(providers);
        orderedProviders.sort(Comparator.comparingInt(provider -> {
            int index = configuredOrder.indexOf(provider.id());
            return index < 0 ? Integer.MAX_VALUE : index;
        }));
        for (AiProvider provider : orderedProviders) {
            if (!provider.isEnabled()) continue;
            if (provider.models().isEmpty()) {
                log.debug("AI provider '{}' is enabled but has no models configured — skipping", provider.id());
                continue;
            }
            enabledById.put(provider.id(), provider);
            for (AiModelInfo model : provider.models()) {
                if (model.id() == null || model.id().isBlank()) continue;
                AiModelInfo existingModel = findModel(model.id());
                if (existingModel == null) {
                    ownerByModelId.put(model.id(), provider);
                } else {
                    log.warn("Duplicate model id '{}' configured on both '{}' and '{}' — first one wins",
                            model.id(), existingModel.providerId(), provider.id());
                }
            }
        }
        log.info("AI providers available: {} (models: {})",
                enabledById.keySet(),
                ownerByModelId.keySet());
    }

    public List<AiProvider> enabledProviders() {
        return new ArrayList<>(enabledById.values());
    }

    public Optional<AiProvider> providerById(String providerId) {
        return Optional.ofNullable(enabledById.get(providerId));
    }

    public Optional<AiProvider> ownerOf(String modelId) {
        return Optional.ofNullable(ownerByModelId.get(modelId));
    }

    public AiModelInfo findModel(String modelId) {
        for (AiProvider provider : enabledById.values()) {
            AiModelInfo info = provider.model(modelId);
            if (info != null) return info;
        }
        return null;
    }

    /** True when at least one enabled provider with a model exists. */
    public boolean anyAvailable() {
        return !ownerByModelId.isEmpty();
    }

    public String defaultModel() {
        String configuredDefault = properties.getDefaultModel();
        if (configuredDefault != null && ownerOf(configuredDefault).isPresent()) {
            return configuredDefault;
        }
        return ownerByModelId.keySet().stream().findFirst().orElse(configuredDefault);
    }

    public List<String> fallbackChain() {
        return properties.getFallbackChain();
    }

    public AiProperties properties() {
        return properties;
    }

    List<AiProvider> allProviders() {
        return allProviders; // visible for tests
    }
}
