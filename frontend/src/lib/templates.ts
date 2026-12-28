import { TemplateMeta } from "@/types/resume";

export const RESUME_TEMPLATES: TemplateMeta[] = [
  { id: "modern-professional", name: "Modern Professional", category: "General", description: "Clean layout with blue accent bar and balanced hierarchy.", layout: "single", accent: "#2563eb", font: "sans", isPremium: false },
  { id: "classic-corporate", name: "Classic Corporate", category: "Corporate", description: "Traditional serif headings suited for finance, law, and enterprise roles.", layout: "single", accent: "#1e3a8a", font: "serif", isPremium: false },
  { id: "minimalist", name: "Minimalist", category: "Clean", description: "Ultra-clean whitespace-driven single-column layout.", layout: "single", accent: "#334155", font: "sans", isPremium: false },
  { id: "executive", name: "Executive", category: "Leadership", description: "Bold top banner with executive summary prominence.", layout: "banner", accent: "#1e40af", font: "serif", isPremium: true },
  { id: "creative-designer", name: "Creative Designer", category: "Design", description: "Distinctive purple accent sidebar for creative portfolios.", layout: "sidebar", accent: "#7c3aed", font: "sans", isPremium: true },
  { id: "software-developer", name: "Software Developer", category: "Tech", description: "Structured sections highlighting stack, GitHub, and projects.", layout: "single", accent: "#0284c7", font: "mono", isPremium: false },
  { id: "fresh-graduate", name: "Fresh Graduate", category: "Entry Level", description: "Education-first layout ideal for students and new grads.", layout: "single", accent: "#2563eb", font: "sans", isPremium: false },
  { id: "business-analyst", name: "Business Analyst", category: "Business", description: "Data-driven presentation emphasizing KPIs and impact.", layout: "banner", accent: "#4f46e5", font: "sans", isPremium: true },
  { id: "marketing-professional", name: "Marketing Professional", category: "Marketing", description: "Modern visual rhythm highlighting campaign metrics.", layout: "sidebar", accent: "#9333ea", font: "sans", isPremium: true },
  { id: "academic-cv", name: "Academic CV", category: "Academic", description: "Detailed multi-section format for publications and research.", layout: "single", accent: "#334155", font: "serif", isPremium: true },
  { id: "two-column-modern", name: "Two-Column Modern", category: "General", description: "Compact sidebar for skills, languages, and contact info.", layout: "two-column", accent: "#2563eb", font: "sans", isPremium: true },
  { id: "ats-friendly-simple", name: "ATS-Friendly Simple", category: "ATS", description: "Maximum parser compatibility with pure single-column text flow.", layout: "single", accent: "#0f172a", font: "sans", isPremium: false },
  { id: "tech-startup", name: "Tech Startup", category: "Tech", description: "Emerald-accented modern header inspired by startup product teams.", layout: "banner", accent: "#059669", font: "sans", isPremium: false },
  { id: "canva-elegant", name: "Elegant Serif", category: "Design", description: "Refined editorial typography with muted slate & indigo accents.", layout: "single", accent: "#4338ca", font: "serif", isPremium: false },
  { id: "split-executive", name: "Split Executive", category: "Leadership", description: "Dark navy sidebar paired with spacious main content area.", layout: "sidebar", accent: "#0f172a", font: "sans", isPremium: true },
  { id: "product-manager", name: "Product Manager", category: "Business", description: "Teal banner layout built to showcase roadmap outcomes.", layout: "banner", accent: "#0d9488", font: "sans", isPremium: false },
  { id: "healthcare-pro", name: "Healthcare Pro", category: "Corporate", description: "Clean, trustworthy cyan-accented layout for clinical & health roles.", layout: "single", accent: "#0891b2", font: "sans", isPremium: false },
  { id: "compact-one-page", name: "Compact One-Page", category: "ATS", description: "Tight two-column layout ideal for fitting rich experience on one page.", layout: "two-column", accent: "#475569", font: "sans", isPremium: false },
];
