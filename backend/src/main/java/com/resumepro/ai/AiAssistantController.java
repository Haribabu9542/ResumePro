package com.resumepro.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.resumepro.ai.config.AiProperties;
import com.resumepro.ai.provider.AiModelInfo;
import com.resumepro.security.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executor;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/v1/ai")
public class AiAssistantController {

    private static final String REVIEW_DISCLAIMER =
            "Review AI suggestions for accuracy before adding them to your resume.";

    private final AiService aiService;
    private final AiProperties properties;
    private final RateLimiter rateLimiter;
    private final Executor streamingExecutor;

    public AiAssistantController(
            AiService aiService,
            AiProperties properties,
            RateLimiter rateLimiter,
            @Qualifier("aiStreamingExecutor") Executor streamingExecutor
    ) {
        this.aiService = aiService;
        this.properties = properties;
        this.rateLimiter = rateLimiter;
        this.streamingExecutor = streamingExecutor;
    }

    public record AiTextRequest(@NotBlank String content, String action, String targetRole, String model) {}
    public record AiTextResponse(
            String suggestion,
            String disclaimer,
            boolean aiEnabled,
            String providerId,
            String modelId,
            double costEstimateUsd
    ) {}
    public record AiGenerateRequest(
            @NotBlank String content,
            @NotBlank String action,
            String jobDescription,
            String targetRole,
            String model
    ) {}
    public record AiGenerateResponse(
            String action,
            String text,
            JsonNode structuredResult,
            boolean structured,
            String providerId,
            String modelId,
            Integer promptTokens,
            Integer completionTokens,
            double costEstimateUsd,
            boolean usedFallback
    ) {}

    @GetMapping("/models")
    public List<AiModelInfo> models() {
        return aiService.isAvailable() ? aiService.availableModels() : List.of();
    }

    @PostMapping("/rewrite")
    public AiTextResponse rewrite(@Valid @RequestBody AiTextRequest request, Authentication authentication) {
        PromptCatalog.Action action = PromptCatalog.Action.fromLegacy(request.action());
        if (action != PromptCatalog.Action.REWRITE_ACHIEVEMENT
                && action != PromptCatalog.Action.REWRITE_SHORTEN
                && action != PromptCatalog.Action.REWRITE_EXPAND
                && action != PromptCatalog.Action.REWRITE_PROFESSIONAL) {
            throw new IllegalArgumentException("Unsupported rewrite action: " + request.action());
        }
        AiService.AiResult result = generate(
                action, request.content(), null, request.targetRole(), request.model(), authentication);
        return new AiTextResponse(result.text(), REVIEW_DISCLAIMER, true,
                result.providerId(), result.modelId(), result.costEstimateUsd());
    }

    @PostMapping("/summary")
    public AiTextResponse generateSummary(@Valid @RequestBody AiTextRequest request, Authentication authentication) {
        AiService.AiResult result = generate(
                PromptCatalog.Action.IMPROVE_SUMMARY,
                request.content(),
                null,
                request.targetRole(),
                request.model(),
                authentication);
        return new AiTextResponse(result.text(), REVIEW_DISCLAIMER, true,
                result.providerId(), result.modelId(), result.costEstimateUsd());
    }

    @PostMapping("/generate")
    public AiGenerateResponse generate(@Valid @RequestBody AiGenerateRequest request, Authentication authentication) {
        PromptCatalog.Action action = PromptCatalog.Action.fromLegacy(request.action());
        AiService.AiResult result = generate(
                action,
                request.content(),
                request.jobDescription(),
                request.targetRole(),
                request.model(),
                authentication);
        return new AiGenerateResponse(
                result.action(),
                result.text(),
                result.json(),
                result.structured(),
                result.providerId(),
                result.modelId(),
                result.promptTokens(),
                result.completionTokens(),
                result.costEstimateUsd(),
                result.usedFallback());
    }

    @PostMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(@Valid @RequestBody AiGenerateRequest request, Authentication authentication) {
        PromptCatalog.Action action = PromptCatalog.Action.fromLegacy(request.action());
        if (!PromptCatalog.STREAMABLE_ACTIONS.contains(action)) {
            throw new IllegalArgumentException("This AI action does not support streaming.");
        }
        CurrentUser.Info user = authorizeAndLimit(authentication);
        SseEmitter emitter = new SseEmitter(TimeUnit.MINUTES.toMillis(3));
        streamingExecutor.execute(() -> {
            try {
                AiService.AiResult result = aiService.streamGenerate(
                        action, request.content(), request.jobDescription(), request.targetRole(),
                        request.model(), user, token -> {
                            try {
                                emitter.send(SseEmitter.event()
                                        .data(Map.of("token", token), MediaType.APPLICATION_JSON));
                            } catch (IOException exception) {
                                throw new UncheckedIOException(exception);
                            }
                        });
                emitter.send(SseEmitter.event().name("complete").data(new AiGenerateResponse(
                        result.action(), result.text(), result.json(), result.structured(),
                        result.providerId(), result.modelId(), result.promptTokens(),
                        result.completionTokens(), result.costEstimateUsd(), result.usedFallback()),
                        MediaType.APPLICATION_JSON));
                emitter.complete();
            } catch (Exception exception) {
                try {
                    emitter.send(SseEmitter.event().name("error")
                            .data(Map.of("message", "The AI request could not be completed."), MediaType.APPLICATION_JSON));
                    emitter.complete();
                } catch (IOException sendException) {
                    emitter.completeWithError(sendException);
                } catch (RuntimeException sendException) {
                    emitter.completeWithError(sendException);
                }
            }
        });
        return emitter;
    }

    private AiService.AiResult generate(
            PromptCatalog.Action action,
            String content,
            String jobDescription,
            String targetRole,
            String model,
            Authentication authentication
    ) {
        CurrentUser.Info user = authorizeAndLimit(authentication);
        return aiService.generate(action, content, jobDescription, targetRole, model, user);
    }

    private CurrentUser.Info authorizeAndLimit(Authentication authentication) {
        CurrentUser.Info user = CurrentUser.from(authentication)
                .orElseThrow(() -> new AccessDeniedException("Authentication is required."));
        String rateLimitKey = user.keycloakId();
        int limit = properties.getRateLimit().getRequestsPerHour();
        if (!rateLimiter.tryAcquire(rateLimitKey, limit)) {
            throw new RateLimitException(rateLimiter.retryAfterSeconds(rateLimitKey));
        }
        return user;
    }
}
