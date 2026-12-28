package com.resumepro.analyzer;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/ats")
public class AtsController {

    private final AtsScoringService scoringService;

    public AtsController(AtsScoringService scoringService) {
        this.scoringService = scoringService;
    }

    public record AtsAnalyzeRequest(
        boolean hasEmail,
        boolean hasPhone,
        boolean hasLocation,
        String summary,
        int experienceCount,
        List<String> bullets,
        int skillCount,
        int educationCount,
        int sectionCount
    ) {}

    @PostMapping("/analyze")
    public AtsScoringService.AtsAnalysisResult analyze(@Valid @RequestBody AtsAnalyzeRequest req) {
        return scoringService.analyze(
            req.hasEmail(), req.hasPhone(), req.hasLocation(),
            req.summary(), req.experienceCount(),
            req.bullets() == null ? List.of() : req.bullets(),
            req.skillCount(), req.educationCount(), req.sectionCount()
        );
    }
}
