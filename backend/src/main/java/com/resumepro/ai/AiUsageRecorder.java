package com.resumepro.ai;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.Optional;
import java.util.UUID;

/**
 * Persists AI usage into `ai_usage_history` (tokens per call). Best-effort:
 * failures never break AI responses.
 */
@Service
public class AiUsageRecorder {

    private static final Logger log = LoggerFactory.getLogger(AiUsageRecorder.class);

    private final JdbcTemplate jdbc;

    public AiUsageRecorder(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void record(Optional<UUID> userId, String action, String model, int tokens) {
        if (userId.isEmpty() || tokens <= 0) return;
        try {
            jdbc.update(
                    "INSERT INTO ai_usage_history (user_id, action, model_name, tokens_used) VALUES (?, ?, ?, ?)",
                    userId.get(), action, model, tokens);
        } catch (Exception e) {
            log.warn("Failed to record AI usage: {}", e.getMessage());
        }
    }
}
