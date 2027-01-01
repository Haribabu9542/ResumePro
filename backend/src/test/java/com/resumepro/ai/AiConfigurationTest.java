package com.resumepro.ai;

import com.resumepro.ai.config.AiProperties;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class AiConfigurationTest {

    @Test
    void ignoresProviderModelsWithoutAnId() {
        AiProperties.ProviderConfig provider = new AiProperties.ProviderConfig();
        AiProperties.ModelConfig empty = new AiProperties.ModelConfig();
        AiProperties.ModelConfig configured = new AiProperties.ModelConfig();
        configured.setId("provider-model");

        provider.setModels(List.of(empty, configured));

        assertEquals(List.of(configured), provider.getModels());
    }

    @Test
    void rejectsUnknownLegacyActionsInsteadOfSilentlyUsingAnotherPrompt() {
        assertThrows(IllegalArgumentException.class, () -> PromptCatalog.Action.fromLegacy("not-an-action"));
    }

    @Test
    void trimsAndRemovesEmptyFallbackModelIds() {
        AiProperties properties = new AiProperties();

        properties.setFallbackChain(List.of(" model-a ", "", "model-b"));

        assertEquals(List.of("model-a", "model-b"), properties.getFallbackChain());
    }
}
