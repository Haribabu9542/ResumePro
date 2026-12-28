package com.resumepro.analyzer;

import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

/**
 * Deterministic 7-category weighted ATS compatibility scorer.
 * Weights: ATS Compatibility 25%, Skills & Keywords 20%, Work Experience 20%,
 * Professional Summary 10%, Formatting & Readability 10%, Achievements & Impact 10%, Education 5%.
 * Scores are estimated compatibility assessments, not guarantees of ATS acceptance.
 */
@Service
public class AtsScoringService {

    private static final Pattern METRIC_PATTERN = Pattern.compile("\\b\\d+%?|\\$\\d+|\\d+\\+|\\d+x\\b", Pattern.CASE_INSENSITIVE);
    private static final List<String> ACTION_VERBS = List.of(
        "led", "built", "designed", "implemented", "reduced", "increased", "improved",
        "architected", "delivered", "automated", "optimized", "launched", "managed", "scaled"
    );

    public record AtsAnalysisResult(
        int overallScore,
        String interpretation,
        List<CategoryScore> categories,
        List<String> strengths,
        List<String> weaknesses,
        List<String> recommendations
    ) {}

    public record CategoryScore(String category, int weightPct, int score, String note) {}

    public AtsAnalysisResult analyze(
        boolean hasEmail, boolean hasPhone, boolean hasLocation,
        String summary, int experienceCount, List<String> bullets,
        int skillCount, int educationCount, int sectionCount
    ) {
        int atsCompat = (hasEmail ? 30 : 0) + (hasPhone ? 25 : 0) + (hasLocation ? 15 : 0) + (sectionCount >= 4 ? 30 : sectionCount * 7);
        int skillsScore = Math.min(100, skillCount * 10);
        int expScore = Math.min(100, experienceCount * 35 + Math.min(30, bullets.size() * 5));
        int summaryLen = summary == null ? 0 : summary.trim().split("\\s+").length;
        int summaryScore = summaryLen == 0 ? 0 : (summaryLen >= 35 && summaryLen <= 120 ? 95 : (summaryLen >= 15 ? 70 : 40));
        int formatScore = Math.min(100, 40 + sectionCount * 12);

        long metricBullets = bullets.stream().filter(b -> METRIC_PATTERN.matcher(b).find()).count();
        long verbBullets = bullets.stream().filter(b -> {
            String lower = b.toLowerCase();
            return ACTION_VERBS.stream().anyMatch(lower::contains);
        }).count();
        int impactScore = bullets.isEmpty() ? 0 : (int) Math.min(100, ((metricBullets * 60 + verbBullets * 40) / bullets.size()));
        int eduScore = educationCount > 0 ? 100 : 20;

        List<CategoryScore> categories = List.of(
            new CategoryScore("ATS Compatibility", 25, Math.min(100, atsCompat), "Contact details and standard section coverage"),
            new CategoryScore("Skills and Keywords", 20, skillsScore, skillCount + " skills listed"),
            new CategoryScore("Work Experience", 20, expScore, experienceCount + " roles, " + bullets.size() + " bullets"),
            new CategoryScore("Professional Summary", 10, summaryScore, summaryLen + " words"),
            new CategoryScore("Formatting and Readability", 10, formatScore, sectionCount + " structured sections"),
            new CategoryScore("Achievements and Impact", 10, impactScore, metricBullets + " quantified bullets"),
            new CategoryScore("Education", 5, eduScore, educationCount + " education entries")
        );

        int overall = (int) Math.round(categories.stream().mapToDouble(c -> c.score() * (c.weightPct() / 100.0)).sum());
        String interpretation = overall >= 90 ? "Excellent"
            : overall >= 75 ? "Very Good"
            : overall >= 60 ? "Good"
            : overall >= 40 ? "Needs Improvement"
            : "Poor";

        List<String> strengths = new ArrayList<>();
        List<String> weaknesses = new ArrayList<>();
        List<String> recs = new ArrayList<>();

        for (CategoryScore c : categories) {
            if (c.score() >= 80) strengths.add(c.category() + " is strong (" + c.score() + "/100).");
            else if (c.score() < 60) weaknesses.add(c.category() + " needs attention (" + c.score() + "/100).");
        }
        if (metricBullets == 0) recs.add("Add measurable metrics (%, $, time saved) to your work experience bullets.");
        if (skillCount < 8) recs.add("Add at least 8–12 relevant technical and soft skills.");
        if (summaryLen < 35) recs.add("Expand your professional summary to 35–100 concise words.");
        if (!hasEmail || !hasPhone) recs.add("Include both a valid email address and phone number in your header.");

        return new AtsAnalysisResult(overall, interpretation, categories, strengths, weaknesses, recs);
    }
}
