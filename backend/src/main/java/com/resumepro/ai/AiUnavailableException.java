package com.resumepro.ai;

/**
 * Thrown when the AI layer is disabled or no provider is configured.
 * Maps to HTTP 503 with a clear configuration hint.
 */
public class AiUnavailableException extends RuntimeException {

    public AiUnavailableException(String message) {
        super(message);
    }
}
