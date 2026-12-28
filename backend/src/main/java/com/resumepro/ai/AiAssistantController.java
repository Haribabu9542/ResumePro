package com.resumepro.ai;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * AI Assistant endpoints.
 * Ollama integration is tentatively disabled (resumepro.ai.enabled=false)
 * so the stack runs with lower RAM requirements. Re-enable later by adding
 * the Ollama service and Spring AI starter.
 */
@RestController
@RequestMapping("/api/v1/ai")
public class AiAssistantController {

    @Value("${resumepro.ai.enabled:false}")
    private boolean aiEnabled;

    public record AiTextRequest(@NotBlank String content, String action, String targetRole) {}
    public record AiTextResponse(String suggestion, String disclaimer, boolean aiEnabled) {}

    @PostMapping("/rewrite")
    public ResponseEntity<AiTextResponse> rewrite(@Valid @RequestBody AiTextRequest req) {
        if (!aiEnabled) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(new AiTextResponse(
                null,
                "AI assistant (Ollama) is tentatively disabled. Enable it later by setting AI_ENABLED=true.",
                false
            ));
        }
        return ResponseEntity.ok(new AiTextResponse(
            req.content(),
            "Review and approve AI suggestions before replacing your original content.",
            true
        ));
    }

    @PostMapping("/summary")
    public ResponseEntity<AiTextResponse> generateSummary(@Valid @RequestBody AiTextRequest req) {
        if (!aiEnabled) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(new AiTextResponse(
                null,
                "AI summary generation (Ollama) is tentatively disabled. Enable it later by setting AI_ENABLED=true.",
                false
            ));
        }
        return ResponseEntity.ok(new AiTextResponse(
            req.content(),
            "Generated from your provided information.",
            true
        ));
    }
}
