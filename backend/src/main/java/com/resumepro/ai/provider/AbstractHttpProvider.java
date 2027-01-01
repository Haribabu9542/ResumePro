package com.resumepro.ai.provider;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

/**
 * Shared HTTP plumbing for provider clients: request building, error mapping
 * (retryable vs fatal) and SSE stream reading. Concrete providers only
 * implement request/response payload shaping.
 */
public abstract class AbstractHttpProvider implements AiProvider {

    protected static final String USER_AGENT = "ResumePro-AI/1.0 (+https://github.com/resumepro-ai)";
    protected static final int MAX_ERROR_BODY_CHARS = 2_000;

    protected final ObjectMapper mapper;
    private final HttpClient httpClient;

    protected AbstractHttpProvider(ObjectMapper mapper) {
        this.mapper = mapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .followRedirects(HttpClient.Redirect.NEVER)
                .build();
    }

    /** Request timeout in milliseconds for this provider. */
    protected abstract int timeoutMs();

    // ------------------------------------------------------------------
    // JSON helpers
    // ------------------------------------------------------------------

    protected String toJson(Object body) {
        try {
            return mapper.writeValueAsString(body);
        } catch (IOException e) {
            throw new IllegalStateException("Failed to serialize request payload", e);
        }
    }

    protected JsonNode readJson(String raw) {
        try {
            return mapper.readTree(raw);
        } catch (IOException e) {
            throw new IllegalStateException("Malformed JSON from provider", e);
        }
    }

    protected String extractErrorMessage(JsonNode errorBody, String fallback) {
        if (errorBody == null) return fallback;
        // {"error": {"message": ...}} — OpenAI compatible & Anthropic
        if (errorBody.hasNonNull("error")) {
            JsonNode err = errorBody.get("error");
            if (err.hasNonNull("message")) return err.get("message").asText();
            if (err.isTextual()) return err.asText();
        }
        // {"error": {"message": ...}} nested Gemini: {"error": {"message": ..., "status": ...}}
        return fallback;
    }

    // ------------------------------------------------------------------
    // Blocking calls
    // ------------------------------------------------------------------

    protected record HttpResult(int status, Map<String, List<String>> headers, String body) {}

    protected HttpResult postJson(String url, Map<String, String> headers, Object payload) {
        HttpRequest.Builder builder = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofMillis(Math.max(1_000, timeoutMs())))
                .header("Content-Type", "application/json")
                .header("User-Agent", USER_AGENT)
                .POST(HttpRequest.BodyPublishers.ofString(toJson(payload), StandardCharsets.UTF_8));
        headers.forEach(builder::header);
        try {
            HttpResponse<String> response = httpClient.send(builder.build(), HttpResponse.BodyHandlers.ofString());
            return new HttpResult(response.statusCode(), response.headers().map(), response.body());
        } catch (IOException e) {
            throw new AiException(id(), 0, "Transport error contacting " + displayName() + ": " + e.getMessage(), true);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new AiException(id(), 0, "Request interrupted", false);
        }
    }

    /** Throws {@link AiException} for non-2xx responses. */
    protected void ensureSuccess(HttpResult result) {
        if (result.status() >= 200 && result.status() < 300) return;
        String message = "Upstream error (" + result.status() + ")";
        try {
            JsonNode node = readJson(result.body());
            String extracted = extractErrorMessage(node, null);
            if (extracted != null) message = extracted;
        } catch (RuntimeException ignored) {
            if (result.body() != null && !result.body().isBlank()) {
                message = result.body().length() > MAX_ERROR_BODY_CHARS
                        ? result.body().substring(0, MAX_ERROR_BODY_CHARS) : result.body();
            }
        }
        boolean retryable = result.status() == 429 || result.status() >= 500;
        Integer retryAfter = null;
        List<String> retryAfterHeader = result.headers().get("retry-after");
        if (retryAfterHeader != null && !retryAfterHeader.isEmpty()) {
            try {
                retryAfter = Math.min(30, Integer.parseInt(retryAfterHeader.get(0).trim()));
            } catch (NumberFormatException ignored) { }
        }
        throw new AiException(id(), result.status(), message, retryable, retryAfter);
    }

    // ------------------------------------------------------------------
    // SSE streaming
    // ------------------------------------------------------------------

    /**
     * Opens a streaming POST and hands every SSE {@code data:} JSON node to the consumer.
     * The consumer returns true to continue, false to stop (client disconnect handled upstream).
     * Throws {@link AiException} on connection errors or non-2xx status.
     */
    protected void streamSse(String url, Map<String, String> headers, Object payload, SSEConsumer consumer) {
        HttpRequest.Builder builder = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofMillis(Math.max(1_000, timeoutMs())))
                .header("Content-Type", "application/json")
                .header("Accept", "text/event-stream")
                .header("User-Agent", USER_AGENT)
                .POST(HttpRequest.BodyPublishers.ofString(toJson(payload), StandardCharsets.UTF_8));
        headers.forEach(builder::header);

        HttpResponse<InputStream> response;
        try {
            response = httpClient.send(builder.build(), HttpResponse.BodyHandlers.ofInputStream());
        } catch (IOException e) {
            throw new AiException(id(), 0, "Transport error streaming from " + displayName() + ": " + e.getMessage(), true);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new AiException(id(), 0, "Request interrupted", false);
        }

        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            String body;
            try (InputStream is = response.body()) {
                body = new String(is.readAllBytes(), StandardCharsets.UTF_8);
            } catch (IOException ignored) {
                body = "";
            }
            boolean retryable = response.statusCode() == 429 || response.statusCode() >= 500;
            Integer retryAfter = null;
            List<String> retryAfterHeader = response.headers().map().get("retry-after");
            if (retryAfterHeader != null && !retryAfterHeader.isEmpty()) {
                try {
                    retryAfter = Math.min(30, Integer.parseInt(retryAfterHeader.get(0).trim()));
                } catch (NumberFormatException ignored) { }
            }
            String message = "Upstream error (" + response.statusCode() + ")";
            try {
                String extracted = extractErrorMessage(readJson(body), null);
                if (extracted != null) message = extracted;
            } catch (RuntimeException ignored) { }
            throw new AiException(id(), response.statusCode(), message, retryable, retryAfter);
        }

        try (BufferedReader reader = new BufferedReader(new InputStreamReader(response.body(), StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                if (!line.startsWith("data:")) continue;
                String data = line.substring(5).trim();
                if (data.isEmpty()) continue;
                if ("[DONE]".equals(data)) return;
                JsonNode node;
                try {
                    node = readJson(data);
                } catch (RuntimeException ignored) {
                    continue; // tolerate malformed keep-alive fragments
                }
                if (!consumer.accept(node)) return;
            }
        } catch (IOException e) {
            throw new AiException(id(), 0, "Stream interrupted from " + displayName() + ": " + e.getMessage(), false);
        }
    }

    @FunctionalInterface
    protected interface SSEConsumer {
        /** @return true to keep reading. */
        boolean accept(JsonNode dataNode);
    }

    protected static Map<String, String> bearer(String apiKey) {
        return Map.of("Authorization", "Bearer " + apiKey);
    }
}
