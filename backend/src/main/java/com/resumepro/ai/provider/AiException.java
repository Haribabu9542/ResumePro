package com.resumepro.ai.provider;

/**
 * Provider failure carrying enough information for retry/fallback decisions
 * and accurate HTTP mapping in {@code GlobalExceptionHandler}.
 */
public class AiException extends RuntimeException {

    private final String providerId;
    /** HTTP status from upstream (0 when transport-level). */
    private final int status;
    /** Whether retrying the same model may succeed (429, 5xx, IO). */
    private final boolean retryable;
    /** Retry-After seconds from upstream, when provided (capped). */
    private final Integer retryAfterSeconds;

    public AiException(String providerId, int status, String message, boolean retryable) {
        this(providerId, status, message, retryable, null);
    }

    public AiException(String providerId, int status, String message, boolean retryable, Integer retryAfterSeconds) {
        super(message);
        this.providerId = providerId;
        this.status = status;
        this.retryable = retryable;
        this.retryAfterSeconds = retryAfterSeconds;
    }

    public String providerId() { return providerId; }
    public int status() { return status; }
    public boolean retryable() { return retryable; }
    public Integer retryAfterSeconds() { return retryAfterSeconds; }
}
