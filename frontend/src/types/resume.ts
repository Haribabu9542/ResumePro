export interface PersonalDetails {
  fullName: string;
  jobTitle: string;
  email: string;
  phone: string;
  city: string;
  country: string;
  linkedin: string;
  github: string;
  portfolio: string;
}

export interface ExperienceItem {
  id: string;
  jobTitle: string;
  company: string;
  employmentType: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  bullets: string[];
  technologies: string[];
}

export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  fieldOfStudy: string;
  graduationYear: string;
  gpa: string;
  coursework: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  description: string;
  technologies: string[];
  url: string;
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  date: string;
}

export interface ResumeStyleConfig {
  accentColor: string;
  fontFamily: "sans" | "serif" | "mono";
  spacing: "compact" | "normal" | "relaxed";
}

export type SectionKey =
  | "summary"
  | "experience"
  | "education"
  | "skills"
  | "projects"
  | "certifications"
  | "achievements"
  | "languages";

export interface Resume {
  id: string;
  title: string;
  templateId: string;
  updatedAt: string;
  archived: boolean;
  personal: PersonalDetails;
  summary: string;
  experiences: ExperienceItem[];
  educations: EducationItem[];
  skills: string[];
  projects: ProjectItem[];
  certifications: CertificationItem[];
  achievements: string[];
  languages: string[];
  sectionOrder: SectionKey[];
  style: ResumeStyleConfig;
}

export interface TemplateMeta {
  id: string;
  name: string;
  category: string;
  description: string;
  layout: "single" | "sidebar" | "banner" | "two-column";
  accent: string;
  font: "sans" | "serif" | "mono";
  isPremium: boolean;
}

export interface AtsCategoryResult {
  category: string;
  weight: number;
  score: number;
  note: string;
}

export interface AtsResult {
  overallScore: number;
  interpretation: "Excellent" | "Very Good" | "Good" | "Needs Improvement" | "Poor";
  categories: AtsCategoryResult[];
  strengths: string[];
  weaknesses: string[];
  missingSections: string[];
  recommendations: string[];
}
