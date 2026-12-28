import { AtsCategoryResult, AtsResult, Resume } from "@/types/resume";

const ACTION_VERBS = [
  "led", "built", "designed", "implemented", "reduced", "increased", "improved",
  "architected", "delivered", "automated", "optimized", "launched", "managed", "scaled", "created",
];

const METRIC_REGEX = /\b\d+%?|\$\d+|\d+\+|\d+x\b/i;

/**
 * Deterministic 7-category weighted ATS Compatibility Scorer.
 * Weights match the specification exactly:
 * ATS Compatibility 25%, Skills & Keywords 20%, Work Experience 20%,
 * Professional Summary 10%, Formatting & Readability 10%, Achievements & Impact 10%, Education 5%.
 */
export function calculateAtsScore(resume: Resume): AtsResult {
  const hasEmail = Boolean(resume.personal.email?.includes("@"));
  const hasPhone = Boolean(resume.personal.phone?.trim());
  const hasLocation = Boolean(resume.personal.city?.trim() || resume.personal.country?.trim());
  const sectionsPresent = [
    resume.summary.trim().length > 0,
    resume.experiences.length > 0,
    resume.educations.length > 0,
    resume.skills.length > 0,
    resume.projects.length > 0,
    resume.certifications.length > 0,
  ].filter(Boolean).length;

  const missingSections: string[] = [];
  if (!resume.summary.trim()) missingSections.push("Professional Summary");
  if (resume.experiences.length === 0) missingSections.push("Work Experience");
  if (resume.educations.length === 0) missingSections.push("Education");
  if (resume.skills.length === 0) missingSections.push("Skills");

  const atsCompat = Math.min(100, (hasEmail ? 30 : 0) + (hasPhone ? 25 : 0) + (hasLocation ? 15 : 0) + Math.min(30, sectionsPresent * 6));
  const skillsScore = Math.min(100, resume.skills.length * 10);

  const allBullets = resume.experiences.flatMap((e) => e.bullets).filter((b) => b.trim().length > 0);
  const expScore = Math.min(100, resume.experiences.length * 35 + Math.min(30, allBullets.length * 6));

  const summaryWords = resume.summary.trim() ? resume.summary.trim().split(/\s+/).length : 0;
  const summaryScore = summaryWords === 0 ? 0 : summaryWords >= 30 && summaryWords <= 110 ? 95 : summaryWords >= 15 ? 70 : 40;
  const formattingScore = Math.min(100, 45 + sectionsPresent * 9);

  const metricCount = allBullets.filter((b) => METRIC_REGEX.test(b)).length;
  const verbCount = allBullets.filter((b) => ACTION_VERBS.some((v) => b.toLowerCase().includes(v))).length;
  const impactScore = allBullets.length === 0 ? 0 : Math.min(100, Math.round((metricCount * 60 + verbCount * 40) / allBullets.length));
  const educationScore = resume.educations.length > 0 ? 100 : 20;

  const categories: AtsCategoryResult[] = [
    { category: "ATS Compatibility", weight: 25, score: atsCompat, note: `${hasEmail ? "Email ✓" : "Email missing"} · ${hasPhone ? "Phone ✓" : "Phone missing"} · ${sectionsPresent}/6 sections` },
    { category: "Skills and Keywords", weight: 20, score: skillsScore, note: `${resume.skills.length} skills listed (target 8–12+)` },
    { category: "Work Experience", weight: 20, score: expScore, note: `${resume.experiences.length} role(s), ${allBullets.length} bullet(s)` },
    { category: "Professional Summary", weight: 10, score: summaryScore, note: `${summaryWords} words (target 30–110)` },
    { category: "Formatting and Readability", weight: 10, score: formattingScore, note: `${resume.templateId} layout` },
    { category: "Achievements and Impact", weight: 10, score: impactScore, note: `${metricCount}/${allBullets.length || 1} bullets quantified` },
    { category: "Education", weight: 5, score: educationScore, note: `${resume.educations.length} education entry(ies)` },
  ];

  const overallScore = Math.round(categories.reduce((sum, c) => sum + c.score * (c.weight / 100), 0));
  const interpretation: AtsResult["interpretation"] =
    overallScore >= 90 ? "Excellent"
      : overallScore >= 75 ? "Very Good"
      : overallScore >= 60 ? "Good"
      : overallScore >= 40 ? "Needs Improvement"
      : "Poor";

  const strengths = categories.filter((c) => c.score >= 80).map((c) => `${c.category} is strong (${c.score}/100).`);
  const weaknesses = categories.filter((c) => c.score < 60).map((c) => `${c.category} needs improvement (${c.score}/100).`);
  const recommendations: string[] = [];
  if (metricCount === 0) recommendations.push("Add measurable metrics (%, $, time saved) to your work experience bullets.");
  if (resume.skills.length < 8) recommendations.push("Add at least 8–12 relevant technical, tool, and domain skills.");
  if (summaryWords < 30) recommendations.push("Expand your professional summary to 30–100 impactful words.");
  if (!hasEmail || !hasPhone) recommendations.push("Ensure both a valid email address and phone number appear in the header.");
  if (recommendations.length === 0) recommendations.push("Your resume is well-optimized. Consider tailoring keywords to each target job description.");

  return { overallScore, interpretation, categories, strengths, weaknesses, missingSections, recommendations };
}

export function matchJobDescription(resume: Resume, jdText: string) {
  const stopWords = new Set(["the", "and", "for", "with", "that", "this", "from", "have", "will", "your", "into", "about", "using", "team", "work", "experience", "years", "strong", "skills", "role", "ability"]);
  const words = Array.from(new Set(
    jdText.toLowerCase().replace(/[^a-z0-9+#.\s]/g, " ").split(/\s+/).filter((w) => w.length >= 3 && !stopWords.has(w))
  )).slice(0, 35);

  const resumeBlob = [
    resume.personal.jobTitle,
    resume.summary,
    ...resume.skills,
    ...resume.experiences.flatMap((e) => [e.jobTitle, e.company, ...e.bullets, ...e.technologies]),
    ...resume.projects.flatMap((p) => [p.name, p.description, ...p.technologies]),
  ].join(" ").toLowerCase();

  const matched = words.filter((w) => resumeBlob.includes(w));
  const missing = words.filter((w) => !resumeBlob.includes(w));
  const matchScore = words.length === 0 ? 0 : Math.round((matched.length / words.length) * 100);

  return { matchScore, matched, missing, totalKeywords: words.length };
}
