package com.resumepro.ai;

/**
 * Thrown when a user exceeds their hourly AI request budget. Maps to HTTP 429.
 */
public class RateLimitException extends RuntimeException {

    private final int retryAfterSeconds;

    public RateLimitException(int retryAfterSeconds) {
        super("AI request limit reached for this hour. Try again in " + retryAfterSeconds + "s.");
        this.retryAfterSeconds = retryAfterSeconds;
    }

    public int retryAfterSeconds() { return retryAfterSeconds; }
}
