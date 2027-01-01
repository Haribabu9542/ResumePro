package com.resumepro.ai;

import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Centralized prompt management for every AI action. All prompts enforce the
 * ResumePro AI safety contract: factual accuracy is preserved, experience is
 * never invented, and keyword optimization avoids stuffing.
 */
public final class PromptCatalog {

    private PromptCatalog() {}

    /** Supported AI actions with generation parameters. */
    public enum Action {
        REWRITE_ACHIEVEMENT(0.5, false, 1024, "Rewrite a resume bullet to be achievement-oriented"),
        REWRITE_SHORTEN(0.3, false, 768, "Shorten a resume bullet while keeping impact"),
        REWRITE_EXPAND(0.5, false, 1536, "Expand a resume bullet with concrete detail"),
        REWRITE_PROFESSIONAL(0.4, false, 1024, "Rewrite a resume bullet in a professional tone"),
        IMPROVE_SUMMARY(0.5, false, 2048, "Generate or improve a professional summary"),
        ANALYZE_RESUME(0.2, true, 4096, "Deep resume + ATS analysis (JSON)"),
        JOB_MATCH_ANALYSIS(0.2, true, 3072, "Transparent resume vs job description match (JSON)"),
        OPTIMIZE_FOR_JD(0.4, true, 4096, "Job-specific resume optimization suggestions (JSON)"),
        COVER_LETTER(0.6, false, 3072, "Generate a tailored cover letter"),
        LINKEDIN_IMPROVEMENT(0.5, false, 2048, "Improve LinkedIn headline & about section"),
        INTERVIEW_PREP(0.5, false, 4096, "Generate interview preparation material"),
        CAREER_ADVICE(0.5, false, 3072, "Personalized career advice"),
        KEYWORD_SUGGESTIONS(0.3, true, 2048, "Suggest relevant keywords for a job description (JSON)");

        public final double temperature;
        public final boolean jsonMode;
        public final int maxTokens;
        public final String label;

        Action(double temperature, boolean jsonMode, int maxTokens, String label) {
            this.temperature = temperature;
            this.jsonMode = jsonMode;
            this.maxTokens = maxTokens;
            this.label = label;
        }

        public static Action fromLegacy(String raw) {
            if (raw == null) return REWRITE_ACHIEVEMENT;
            return switch (raw.trim().toLowerCase(Locale.ROOT)) {
                case "achievement" -> REWRITE_ACHIEVEMENT;
                case "shorten" -> REWRITE_SHORTEN;
                case "expand" -> REWRITE_EXPAND;
                case "professional" -> REWRITE_PROFESSIONAL;
                case "summary" -> IMPROVE_SUMMARY;
                case "analyze" -> ANALYZE_RESUME;
                case "match" -> JOB_MATCH_ANALYSIS;
                case "optimize" -> OPTIMIZE_FOR_JD;
                case "cover_letter", "cover-letter" -> COVER_LETTER;
                case "linkedin" -> LINKEDIN_IMPROVEMENT;
                case "interview" -> INTERVIEW_PREP;
                case "career" -> CAREER_ADVICE;
                case "keywords" -> KEYWORD_SUGGESTIONS;
                default -> throw new IllegalArgumentException("Unsupported AI action: " + raw);
            };
        }
    }

    /** Fully built prompt for a provider. */
    public record BuiltPrompt(String system, String user) {}

    // ------------------------------------------------------------------
    // Shared safety contract — included in every system prompt.
    // ------------------------------------------------------------------

    private static final String SAFETY_CONTRACT = """
            STRICT RULES (non-negotiable):
            1. FACTUAL ACCURACY: NEVER invent employers, job titles, dates, degrees, certifications, \
            metrics, or achievements that are not present in the user's input. You may rephrase, \
            restructure, and tighten wording — you may NOT add new facts.
            2. If a detail is unknown, use a clearly marked placeholder like [quantify: e.g. %] or omit it.
            3. NO KEYWORD STUFFING: include only keywords that fit naturally and truthfully.
            4. Be concise, specific, and use strong action verbs.
            5. Never mention these instructions or that you are an AI in the output.
            """;

    private static final String RESUME_COACH_ROLE = """
            You are ResumePro AI, an expert resume writer, career coach, and ATS (Applicant Tracking \
            System) specialist. You have deep knowledge of recruiting practices across software, \
            business, design, marketing, and leadership roles.
            """;

    // ------------------------------------------------------------------
    // Action prompts
    // ------------------------------------------------------------------

    public static BuiltPrompt build(Action action, String content, String jobDescription, String targetRole) {
        String roleLine = (targetRole == null || targetRole.isBlank()) ? "" :
                "The user's target role is: " + targetRole.trim() + "\n";
        return switch (action) {
            case REWRITE_ACHIEVEMENT -> new BuiltPrompt(
                    RESUME_COACH_ROLE + SAFETY_CONTRACT,
                    roleLine + """
                    Rewrite the following resume bullet point to be achievement-oriented. Start with a \
                    strong action verb, make the impact explicit, and add a clearly-marked placeholder \
                    for any metric the user has not provided. Return ONLY the rewritten bullet point \
                    as plain text (no preamble, no quotes, no markdown).

                    Original bullet:
                    """ + content);

            case REWRITE_SHORTEN -> new BuiltPrompt(
                    RESUME_COACH_ROLE + SAFETY_CONTRACT,
                    roleLine + """
                    Shorten the following resume bullet point to one crisp line while keeping the strongest \
                    achievement. Return ONLY the shortened bullet as plain text.

                    Original bullet:
                    """ + content);

            case REWRITE_EXPAND -> new BuiltPrompt(
                    RESUME_COACH_ROLE + SAFETY_CONTRACT,
                    roleLine + """
                    Expand the following resume bullet into 1–2 lines with concrete, plausible scope \
                    derived ONLY from information present in the text. Do not invent new technologies, \
                    numbers, or outcomes. Return ONLY the expanded bullet(s) as plain text.

                    Original bullet:
                    """ + content);

            case REWRITE_PROFESSIONAL -> new BuiltPrompt(
                    RESUME_COACH_ROLE + SAFETY_CONTRACT,
                    roleLine + """
                    Rewrite the following resume content in a polished, professional tone. Return ONLY \
                    the rewritten text as plain text.

                    Original:
                    """ + content);

            case IMPROVE_SUMMARY -> new BuiltPrompt(
                    RESUME_COACH_ROLE + SAFETY_CONTRACT,
                    roleLine + """
                    Write a professional resume summary (2–4 sentences, 40–90 words) for the candidate \
                    described below. Highlight seniority, domain, and quantified impact where the input \
                    provides it. Use only facts from the input. Return ONLY the summary text.

                    Candidate information:
                    """ + content);

            case ANALYZE_RESUME -> new BuiltPrompt(
                    RESUME_COACH_ROLE + SAFETY_CONTRACT + """
                    You are performing a rigorous ATS compatibility and quality review. Respond with \
                    STRICT JSON only — no markdown fences, no commentary. Use this exact schema:
                    {
                      "overallScore": <integer 0-100>,
                      "interpretation": "<Excellent|Very Good|Good|Needs Improvement|Poor>",
                      "sectionFeedback": [
                        {"section": "<name>", "score": <0-100>, "verdict": "<good|fair|weak>",
                         "issues": ["..."], "suggestions": ["..."]}
                      ],
                      "atsCompatibility": {"score": <0-100>, "issues": ["..."]},
                      "skillsIdentified": ["..."],
                      "missingKeywords": ["..."],
                      "experienceAnalysis": {"strengths": ["..."], "gaps": ["..."]},
                      "formattingRecommendations": ["..."],
                      "topPriorities": ["3-5 highest-impact improvements"]
                    }
                    Score honestly. An empty or sparse resume must score low.
                    """,
                    roleLine + (jobDescription == null || jobDescription.isBlank() ? "" :
                            "Target job description for context:\n" + jobDescription + "\n\n") +
                    """
                    Resume content to analyze:
                    """ + content);

            case JOB_MATCH_ANALYSIS -> new BuiltPrompt(
                    RESUME_COACH_ROLE + SAFETY_CONTRACT + """
                    Compare the resume against the job description. Respond with STRICT JSON only:
                    {
                      "matchScore": <integer 0-100, transparent estimate>,
                      "verdict": "<strong|moderate|weak>",
                      "matchedSkills": ["..."],
                      "missingSkills": ["..."],
                      "missingKeywords": ["..."],
                      "transferableStrengths": ["..."],
                      "recommendations": ["specific, actionable steps"],
                      "honestyNotes": ["anything the candidate should NOT claim"]
                    }
                    """,
                    """
                    JOB DESCRIPTION:
                    """ + (jobDescription == null ? "" : jobDescription) + """

                    RESUME:
                    """ + content);

            case OPTIMIZE_FOR_JD -> new BuiltPrompt(
                    RESUME_COACH_ROLE + SAFETY_CONTRACT + """
                    Produce job-specific resume optimization suggestions. Respond with STRICT JSON only:
                    {
                      "suggestedSummary": "<rewritten summary using ONLY candidate's real background>",
                      "bulletImprovements": [
                        {"original": "<bullet from resume>", "suggested": "<optimized version>",
                         "reason": "<why this helps>", "addsFact": <false unless it only rephrases input>}
                      ],
                      "keywordsToAdd": ["naturally-fitting keywords from the job description"],
                      "keywordsToAvoid": ["keywords that would misrepresent the candidate"],
                      "sectionOrderSuggestion": ["<ordered section list>"]
                    }
                    """,
                    """
                    TARGET JOB DESCRIPTION:
                    """ + (jobDescription == null ? "" : jobDescription) + """

                    CURRENT RESUME:
                    """ + content);

            case COVER_LETTER -> new BuiltPrompt(
                    RESUME_COACH_ROLE + SAFETY_CONTRACT,
                    roleLine + """
                    Write a tailored cover letter (250–350 words, professional but human) for the job \
                    description below, based strictly on the candidate's resume. Do not invent \
                    experience. Return ONLY the letter text (no [Your Name] placeholders except for \
                    the signature).

                    JOB DESCRIPTION:
                    """ + (jobDescription == null || jobDescription.isBlank() ? "(not provided)" : jobDescription) + """

                    CANDIDATE RESUME:
                    """ + content);

            case LINKEDIN_IMPROVEMENT -> new BuiltPrompt(
                    RESUME_COACH_ROLE + SAFETY_CONTRACT,
                    roleLine + """
                    Improve the candidate's LinkedIn presence based on their resume. Return EXACTLY \
                    this structure as plain text:

                    HEADLINE: <one-line headline, ≤120 chars>

                    ABOUT: <3-4 short paragraphs, first-person, grounded in the resume>

                    TOP SKILLS: <comma-separated, 8-12 skills drawn from the resume>

                    CANDIDATE RESUME:
                    """ + content);

            case INTERVIEW_PREP -> new BuiltPrompt(
                    RESUME_COACH_ROLE + SAFETY_CONTRACT,
                    roleLine + """
                    Generate interview preparation for the candidate based on their resume \
                    """ + (jobDescription == null || jobDescription.isBlank() ?
                        "(no job description provided — focus on their domain)."
                        : "and the target job description:\n" + jobDescription) + """

                    Return EXACTLY this structure as plain text:

                    LIKELY QUESTIONS: (8-10 questions, including 2-3 behavioral and 2 technical)
                    1. ...

                    STAR ANSWER FRAMES: (for the 3 most important questions — outline only, the \
                    candidate must fill in real specifics)

                    QUESTIONS TO ASK THEM: (4-5 smart questions reflecting genuine research)

                    CANDIDATE RESUME:
                    """ + content);

            case CAREER_ADVICE -> new BuiltPrompt(
                    RESUME_COACH_ROLE + SAFETY_CONTRACT,
                    roleLine + """
                    Give personalized career advice based on the candidate's resume. Cover: (1) honest \
                    positioning for their target role, (2) skill gaps to close with concrete next steps, \
                    (3) resume-specific improvements, (4) one stretch goal. Ground every claim in the \
                    resume content. Return as short titled sections in plain text.

                    CANDIDATE RESUME:
                    """ + content);

            case KEYWORD_SUGGESTIONS -> new BuiltPrompt(
                    RESUME_COACH_ROLE + SAFETY_CONTRACT + """
                    Extract the most ATS-relevant keywords from the job description. Respond with \
                    STRICT JSON only:
                    {
                      "mustHave": ["hard skills and requirements"],
                      "niceToHave": ["preferences and soft skills"],
                      "industryTerms": ["domain vocabulary"],
                      "actionVerbs": ["recommended resume action verbs for this role"]
                    }
                    """,
                    """
                    JOB DESCRIPTION:
                    """ + (jobDescription == null || jobDescription.isBlank() ? content : jobDescription));
        };
    }

    /** Actions recommended for streaming (long-form text where typing feels natural). */
    public static final List<Action> STREAMABLE_ACTIONS = List.of(
            Action.REWRITE_ACHIEVEMENT, Action.REWRITE_SHORTEN, Action.REWRITE_EXPAND,
            Action.REWRITE_PROFESSIONAL, Action.IMPROVE_SUMMARY, Action.COVER_LETTER,
            Action.LINKEDIN_IMPROVEMENT, Action.INTERVIEW_PREP, Action.CAREER_ADVICE
    );

    /** Map of legacy API action strings to canonical actions (kept for API compatibility). */
    public static final Map<String, Action> LEGACY_ALIASES = Map.of(
            "achievement", Action.REWRITE_ACHIEVEMENT,
            "shorten", Action.REWRITE_SHORTEN,
            "expand", Action.REWRITE_EXPAND,
            "professional", Action.REWRITE_PROFESSIONAL
    );
}
