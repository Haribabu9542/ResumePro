"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Resume } from "@/types/resume";
import { SAMPLE_RESUMES } from "@/lib/samples";

interface ResumeStore {
  resumes: Resume[];
  activeResumeId: string;
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
  setActiveResume: (id: string) => void;
  getActiveResume: () => Resume;
  createResume: (title?: string, templateId?: string) => string;
  updateResume: (id: string, patch: Partial<Resume>) => void;
  duplicateResume: (id: string) => void;
  deleteResume: (id: string) => void;
  archiveResume: (id: string) => void;
  useSample: (sample: Resume) => string;
}

const initialResume: Resume = {
  id: "resume-default-1",
  title: "Untitled Resume",
  updatedAt: new Date().toISOString().slice(0, 10),
  templateId: "modern-professional",
  archived: false,
  personal: {
    fullName: "",
    jobTitle: "",
    email: "",
    phone: "",
    city: "",
    country: "",
    linkedin: "",
    github: "",
    portfolio: "",
  },
  summary: "",
  experiences: [],
  educations: [],
  skills: [],
  projects: [],
  certifications: [],
  achievements: [],
  languages: [],
  sectionOrder: ["summary", "experience", "education", "skills", "projects", "certifications", "achievements", "languages"],
  style: { accentColor: "#2563eb", fontFamily: "sans", spacing: "normal" },
};

export const useResumeStore = create<ResumeStore>()(
  persist(
    (set, get) => ({
      resumes: [initialResume],
      activeResumeId: initialResume.id,
      darkMode: false,
      setDarkMode: (dark) => set({ darkMode: dark }),
      setActiveResume: (id) => set({ activeResumeId: id }),
      getActiveResume: () => {
        const { resumes, activeResumeId } = get();
        return resumes.find((r) => r.id === activeResumeId) || resumes[0] || initialResume;
      },
      createResume: (title = "Untitled Resume", templateId = "modern-professional") => {
        const id = `resume-${Date.now()}`;
        const fresh: Resume = {
          ...initialResume,
          id,
          title,
          templateId,
          updatedAt: new Date().toISOString().slice(0, 10),
          archived: false,
          personal: { fullName: "", jobTitle: "", email: "", phone: "", city: "", country: "", linkedin: "", github: "", portfolio: "" },
          summary: "",
          experiences: [],
          educations: [],
          skills: [],
          projects: [],
          certifications: [],
          achievements: [],
          languages: [],
        };
        set((s) => ({ resumes: [fresh, ...s.resumes], activeResumeId: id }));
        return id;
      },
      updateResume: (id, patch) =>
        set((s) => ({
          resumes: s.resumes.map((r) =>
            r.id === id ? { ...r, ...patch, updatedAt: new Date().toISOString().slice(0, 10) } : r
          ),
        })),
      duplicateResume: (id) => {
        const src = get().resumes.find((r) => r.id === id);
        if (!src) return;
        const copy: Resume = { ...src, id: `resume-${Date.now()}`, title: `${src.title} (Copy)`, updatedAt: new Date().toISOString().slice(0, 10) };
        set((s) => ({ resumes: [copy, ...s.resumes], activeResumeId: copy.id }));
      },
      deleteResume: (id) =>
        set((s) => {
          const remaining = s.resumes.filter((r) => r.id !== id);
          if (remaining.length === 0) return s;
          return {
            resumes: remaining,
            activeResumeId: s.activeResumeId === id ? remaining[0].id : s.activeResumeId,
          };
        }),
      archiveResume: (id) =>
        set((s) => ({
          resumes: s.resumes.map((r) => (r.id === id ? { ...r, archived: !r.archived } : r)),
        })),
      useSample: (sample) => {
        const id = `resume-${Date.now()}`;
        const copy: Resume = {
          ...JSON.parse(JSON.stringify(sample)),
          id,
          title: `${sample.title} Copy`,
          updatedAt: new Date().toISOString().slice(0, 10),
        };
        set((s) => ({ resumes: [copy, ...s.resumes], activeResumeId: id }));
        return id;
      },
    }),
    { name: "resumepro-ai-store-v1" }
  )
);
