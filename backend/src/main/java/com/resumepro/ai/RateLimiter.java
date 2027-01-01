package com.resumepro.ai;

import org.springframework.stereotype.Component;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Simple in-memory sliding-window rate limiter, keyed by principal.
 * In-memory by design (single-node / low-traffic self-hosted deployments);
 * for multi-instance clusters, move this to Valkey — the interface stays identical.
 */
@Component
public class RateLimiter {

    private static final int MAX_TRACKED_KEYS = 10_000;
    private static final long HOUR_MS = 3_600_000L;

    private final Map<String, Deque<Long>> windows = new ConcurrentHashMap<>();

    /**
     * @return true if allowed. Callers map a false result to HTTP 429.
     */
    public synchronized boolean tryAcquire(String key, int requestsPerHour) {
        if (requestsPerHour <= 0) return true;
        long now = System.currentTimeMillis();
        Deque<Long> window = windows.computeIfAbsent(key, k -> new ArrayDeque<>());

        // Evict expired entries from the front (timestamps are appended in order).
        while (!window.isEmpty() && now - window.peekFirst() >= HOUR_MS) {
            window.pollFirst();
        }
        if (window.size() >= requestsPerHour) {
            return false;
        }
        if (windows.size() > MAX_TRACKED_KEYS) {
            windows.keySet().removeIf(k -> {
                Deque<Long> d = windows.get(k);
                return d == null || d.isEmpty() || now - d.peekLast() >= HOUR_MS;
            });
        }
        window.addLast(now);
        return true;
    }

    /** Seconds until the oldest request in the window expires (for Retry-After). */
    public synchronized int retryAfterSeconds(String key) {
        Deque<Long> window = windows.get(key);
        if (window == null || window.isEmpty()) return 1;
        long oldest = window.peekFirst();
        long remaining = HOUR_MS - (System.currentTimeMillis() - oldest);
        return Math.max(1, (int) Math.ceil(remaining / 1000.0));
    }
}
