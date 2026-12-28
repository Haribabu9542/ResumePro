"use client";

import React, { useMemo, useState } from "react";
import {
  LayoutDashboard, FileText, Layers, BookOpen, UploadCloud, ShieldCheck,
  Briefcase, Sparkles, CreditCard, Settings, Sun, Moon, Plus, Trash2, Copy,
  Archive, Printer, ArrowUp, ArrowDown, CheckCircle2, AlertTriangle, Search,
} from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";
import { useResumeStore } from "@/store/useResumeStore";
import { RESUME_TEMPLATES } from "@/lib/templates";
import { SAMPLE_RESUMES } from "@/lib/samples";
import { calculateAtsScore, matchJobDescription } from "@/lib/ats";
import { ResumePreview } from "@/components/ResumePreview";
import { SectionKey } from "@/types/resume";

type Tab =
  | "dashboard" | "builder" | "templates" | "samples"
  | "upload" | "ats" | "matcher" | "ai" | "billing" | "admin";

const NAV: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "builder", label: "Resume Builder", icon: FileText },
  { id: "templates", label: "Templates (18)", icon: Layers },
  { id: "samples", label: "Samples (10)", icon: BookOpen },
  { id: "upload", label: "Upload & Parse", icon: UploadCloud },
  { id: "ats", label: "ATS Analyzer", icon: ShieldCheck },
  { id: "matcher", label: "Job Matcher", icon: Briefcase },
  { id: "ai", label: "AI Assistant", icon: Sparkles },
  { id: "billing", label: "Subscriptions", icon: CreditCard },
  { id: "admin", label: "Admin Console", icon: Settings },
];

export default function HomePage() {
  const store = useResumeStore();
  const active = store.getActiveResume();
  const [tab, setTab] = useState<Tab>("dashboard");
  const [builderStep, setBuilderStep] = useState(0);
  const [jdText, setJdText] = useState(
    "We are seeking a Senior Software Engineer with strong Java 21, Spring Boot, PostgreSQL, Docker, Kubernetes, TypeScript, React, Next.js, REST APIs, and CI/CD experience. Experience improving latency and leading Agile teams is a plus."
  );
  const [aiInput, setAiInput] = useState("Responsible for building backend APIs and managing PostgreSQL database queries for our web app.");
  const [aiOutput, setAiOutput] = useState("");
  const [aiAction, setAiAction] = useState("achievement");
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [skillInput, setSkillInput] = useState("");

  const ats = useMemo(() => calculateAtsScore(active), [active]);
  const jdMatch = useMemo(() => matchJobDescription(active, jdText), [active, jdText]);

  const moveSection = (idx: number, dir: -1 | 1) => {
    const next = [...active.sectionOrder];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    store.updateResume(active.id, { sectionOrder: next });
  };

  const runLocalAiRewrite = () => {
    const cleaned = aiInput.trim();
    if (!cleaned) return;
    const suggestions: Record<string, string> = {
      achievement: `Architected and delivered scalable backend APIs and optimized PostgreSQL queries, improving reliability and response times across production workloads. (${cleaned})`,
      shorten: `Built scalable backend APIs and optimized PostgreSQL database queries.`,
      expand: `Designed, implemented, and maintained RESTful backend APIs while profiling and tuning PostgreSQL queries to support high-availability web application traffic.`,
      professional: `Engineered production backend APIs and administered PostgreSQL data layers to ensure reliable performance for web applications.`,
    };
    setAiOutput(suggestions[aiAction] || suggestions.achievement);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ok = /\.(pdf|docx)$/i.test(file.name);
    if (!ok) {
      setUploadStatus("Unsupported file type. Please upload a PDF or DOCX file.");
      return;
    }
    setUploadStatus(`Validated "${file.name}" (${Math.round(file.size / 1024)} KB). Ready for Apache PDFBox / POI server extraction.`);
  };

  return (
    <div className={store.darkMode ? "dark" : ""}>
      <div className="min-h-screen flex bg-gradient-to-br from-slate-50 via-white to-blue-50/40 dark:from-slate-950 dark:via-slate-950 dark:to-indigo-950/30 text-slate-900 dark:text-slate-100">
        {/* Sidebar */}
        <aside className="no-print w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white font-bold text-sm shadow">
              RP
            </div>
            <div>
              <div className="font-bold text-sm tracking-tight">ResumePro AI</div>
              <div className="text-[10px] text-slate-500">Open-Source SaaS</div>
            </div>
          </div>

          <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
            {NAV.map((item) => {
              const Icon = item.icon;
              const isActive = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`relative w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? "text-white"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeNavPill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 shadow-md shadow-blue-500/20"
                    />
                  )}
                  <Icon className="relative z-10 w-4 h-4" />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-3 border-t border-slate-200 dark:border-slate-800">
            <button
              onClick={() => store.setDarkMode(!store.darkMode)}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {store.darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {store.darkMode ? "Light Mode" : "Dark Mode"}
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">
          <header className="no-print sticky top-0 z-10 bg-white/80 dark:bg-slate-900/80 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-6 py-3 flex items-center justify-between gap-4">
            <div>
              <h1 className="text-lg font-bold capitalize">{NAV.find((n) => n.id === tab)?.label}</h1>
              <p className="text-xs text-slate-500">Active Resume: <span className="font-medium text-blue-600 dark:text-blue-400">{active.title}</span></p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  store.createResume("New Resume", active.templateId);
                  setTab("builder");
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
              >
                <Plus className="w-3.5 h-3.5" /> New Resume
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Printer className="w-3.5 h-3.5" /> Print / PDF
              </button>
            </div>
          </header>

          <div className="p-6 max-w-7xl mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
              >
            {/* DASHBOARD */}
            {tab === "dashboard" && (
              <div className="space-y-6">
                <div className="rounded-2xl bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6 flex flex-wrap items-center justify-between gap-4 shadow">
                  <div>
                    <h2 className="text-2xl font-bold">Welcome to ResumePro AI</h2>
                    <p className="text-sm text-blue-100 mt-1">Build ATS-friendly resumes, analyze job descriptions, and export print-ready PDFs.</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setTab("builder")} className="px-4 py-2 rounded-lg bg-white text-blue-700 text-sm font-semibold hover:bg-blue-50">Open Builder</button>
                    <button onClick={() => setTab("ats")} className="px-4 py-2 rounded-lg bg-white/20 text-white text-sm font-semibold hover:bg-white/30">Run ATS Check</button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { label: "Total Resumes", value: store.resumes.length, sub: `${store.resumes.filter((r) => !r.archived).length} active` },
                    { label: "Active ATS Score", value: `${ats.overallScore}/100`, sub: ats.interpretation },
                    { label: "Job Match Rate", value: `${jdMatch.matchScore}%`, sub: `${jdMatch.matched.length}/${jdMatch.totalKeywords} keywords` },
                    { label: "Templates Ready", value: RESUME_TEMPLATES.length, sub: `${SAMPLE_RESUMES.length} sample profiles` },
                  ].map((c, idx) => (
                    <motion.div
                      key={c.label}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05, duration: 0.25 }}
                      whileHover={{ y: -3 }}
                      className="bg-white/90 dark:bg-slate-900/90 backdrop-blur rounded-xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm hover:shadow-md transition-shadow"
                    >
                      <div className="text-xs text-slate-500 font-medium">{c.label}</div>
                      <div className="text-2xl font-bold mt-1">{c.value}</div>
                      <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">{c.sub}</div>
                    </motion.div>
                  ))}
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-semibold text-sm">Your Resumes</div>
                  <div className="divide-y divide-slate-200 dark:divide-slate-800">
                    {store.resumes.map((r) => {
                      const s = calculateAtsScore(r);
                      return (
                        <div key={r.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <div className="cursor-pointer" onClick={() => { store.setActiveResume(r.id); setTab("builder"); }}>
                            <div className="font-semibold text-sm flex items-center gap-2">
                              {r.title}
                              {r.archived && <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700">Archived</span>}
                            </div>
                            <div className="text-xs text-slate-500">Template: {r.templateId} · Updated {r.updatedAt} · ATS: {s.overallScore}/100</div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button onClick={() => { store.setActiveResume(r.id); setTab("builder"); }} className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-xs">Edit</button>
                            <button onClick={() => store.duplicateResume(r.id)} title="Duplicate" className="p-1.5 rounded border border-slate-300 dark:border-slate-700"><Copy className="w-3.5 h-3.5" /></button>
                            <button onClick={() => store.archiveResume(r.id)} title="Archive" className="p-1.5 rounded border border-slate-300 dark:border-slate-700"><Archive className="w-3.5 h-3.5" /></button>
                            <button onClick={() => store.deleteResume(r.id)} title="Delete" className="p-1.5 rounded border border-red-200 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* BUILDER */}
            {tab === "builder" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="no-print lg:col-span-5 space-y-4">
                  <div className="flex flex-wrap gap-1.5 bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-800">
                    {["Personal", "Summary", "Experience", "Education", "Skills", "Order & Style"].map((label, idx) => (
                      <button
                        key={label}
                        onClick={() => setBuilderStep(idx)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium ${builderStep === idx ? "bg-blue-600 text-white" : "hover:bg-slate-100 dark:hover:bg-slate-800"}`}
                      >
                        {idx + 1}. {label}
                      </button>
                    ))}
                  </div>

                  <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                    <label className="block text-xs font-medium text-slate-500">Resume Title
                      <input
                        value={active.title}
                        onChange={(e) => store.updateResume(active.id, { title: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
                      />
                    </label>

                    {builderStep === 0 && (
                      <div className="grid grid-cols-2 gap-3">
                        {(["fullName", "jobTitle", "email", "phone", "city", "country", "linkedin", "github", "portfolio"] as const).map((field) => (
                          <label key={field} className={`block text-xs font-medium text-slate-500 ${field === "portfolio" ? "col-span-2" : ""}`}>
                            {field.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase())}
                            <input
                              value={active.personal[field]}
                              onChange={(e) => store.updateResume(active.id, { personal: { ...active.personal, [field]: e.target.value } })}
                              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-sm"
                            />
                          </label>
                        ))}
                      </div>
                    )}

                    {builderStep === 1 && (
                      <label className="block text-xs font-medium text-slate-500">Professional Summary
                        <textarea
                          rows={6}
                          value={active.summary}
                          onChange={(e) => store.updateResume(active.id, { summary: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
                        />
                      </label>
                    )}

                    {builderStep === 2 && (
                      <div className="space-y-3">
                        {active.experiences.map((exp, idx) => (
                          <div key={exp.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
                            <input value={exp.jobTitle} onChange={(e) => {
                              const next = [...active.experiences]; next[idx] = { ...exp, jobTitle: e.target.value };
                              store.updateResume(active.id, { experiences: next });
                            }} placeholder="Job Title" className="w-full rounded border border-slate-300 dark:border-slate-700 bg-transparent px-2 py-1 text-sm font-semibold" />
                            <input value={exp.company} onChange={(e) => {
                              const next = [...active.experiences]; next[idx] = { ...exp, company: e.target.value };
                              store.updateResume(active.id, { experiences: next });
                            }} placeholder="Company" className="w-full rounded border border-slate-300 dark:border-slate-700 bg-transparent px-2 py-1 text-xs" />
                            <textarea rows={3} value={exp.bullets.join("\n")} onChange={(e) => {
                              const next = [...active.experiences]; next[idx] = { ...exp, bullets: e.target.value.split("\n") };
                              store.updateResume(active.id, { experiences: next });
                            }} placeholder="One bullet per line" className="w-full rounded border border-slate-300 dark:border-slate-700 bg-transparent px-2 py-1 text-xs" />
                          </div>
                        ))}
                        <button
                          onClick={() => store.updateResume(active.id, {
                            experiences: [...active.experiences, { id: `exp-${Date.now()}`, jobTitle: "Software Engineer", company: "New Company", employmentType: "Full-time", location: "", startDate: "2024", endDate: "Present", current: true, bullets: ["Delivered feature X improving metric Y by 20%."], technologies: [] }],
                          })}
                          className="w-full py-2 rounded-lg border border-dashed border-blue-500 text-blue-600 text-xs font-medium"
                        >+ Add Work Experience</button>
                      </div>
                    )}

                    {builderStep === 3 && (
                      <div className="space-y-3">
                        {active.educations.map((ed, idx) => (
                          <div key={ed.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
                            <input value={ed.degree} onChange={(e) => {
                              const next = [...active.educations]; next[idx] = { ...ed, degree: e.target.value };
                              store.updateResume(active.id, { educations: next });
                            }} placeholder="Degree" className="w-full rounded border border-slate-300 dark:border-slate-700 bg-transparent px-2 py-1 text-sm font-semibold" />
                            <input value={ed.institution} onChange={(e) => {
                              const next = [...active.educations]; next[idx] = { ...ed, institution: e.target.value };
                              store.updateResume(active.id, { educations: next });
                            }} placeholder="Institution" className="w-full rounded border border-slate-300 dark:border-slate-700 bg-transparent px-2 py-1 text-xs" />
                          </div>
                        ))}
                        <button
                          onClick={() => store.updateResume(active.id, {
                            educations: [...active.educations, { id: `edu-${Date.now()}`, degree: "B.Tech Computer Science", institution: "University", fieldOfStudy: "", graduationYear: "2025", gpa: "", coursework: "" }],
                          })}
                          className="w-full py-2 rounded-lg border border-dashed border-blue-500 text-blue-600 text-xs font-medium"
                        >+ Add Education</button>
                      </div>
                    )}

                    {builderStep === 4 && (
                      <div className="space-y-3">
                        <div className="flex gap-2">
                          <input value={skillInput} onChange={(e) => setSkillInput(e.target.value)} placeholder="Add skill (e.g. Kubernetes)" className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-sm" />
                          <button onClick={() => {
                            if (!skillInput.trim()) return;
                            store.updateResume(active.id, { skills: [...active.skills, skillInput.trim()] });
                            setSkillInput("");
                          }} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium">Add</button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {active.skills.map((sk, i) => (
                            <span key={i} className="inline-flex items-center gap-1 px-2 py-1 rounded bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs">
                              {sk}
                              <button onClick={() => store.updateResume(active.id, { skills: active.skills.filter((_, j) => j !== i) })} className="hover:text-red-500">×</button>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {builderStep === 5 && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-3 gap-2">
                          <label className="text-xs text-slate-500">Accent
                            <input type="color" value={active.style.accentColor} onChange={(e) => store.updateResume(active.id, { style: { ...active.style, accentColor: e.target.value } })} className="mt-1 w-full h-8 rounded" />
                          </label>
                          <label className="text-xs text-slate-500">Font
                            <select value={active.style.fontFamily} onChange={(e) => store.updateResume(active.id, { style: { ...active.style, fontFamily: e.target.value as "sans" | "serif" | "mono" } })} className="mt-1 w-full rounded border border-slate-300 dark:border-slate-700 bg-transparent px-2 py-1.5 text-xs">
                              <option value="sans">Sans</option><option value="serif">Serif</option><option value="mono">Mono</option>
                            </select>
                          </label>
                          <label className="text-xs text-slate-500">Spacing
                            <select value={active.style.spacing} onChange={(e) => store.updateResume(active.id, { style: { ...active.style, spacing: e.target.value as "compact" | "normal" | "relaxed" } })} className="mt-1 w-full rounded border border-slate-300 dark:border-slate-700 bg-transparent px-2 py-1.5 text-xs">
                              <option value="compact">Compact</option><option value="normal">Normal</option><option value="relaxed">Relaxed</option>
                            </select>
                          </label>
                        </div>
                        <div className="space-y-1.5">
                          <div className="text-xs font-medium text-slate-500">Section Order (Reorder)</div>
                          {active.sectionOrder.map((sec: SectionKey, i: number) => (
                            <div key={sec} className="flex items-center justify-between px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs">
                              <span className="capitalize font-medium">{sec}</span>
                              <div className="flex gap-1">
                                <button onClick={() => moveSection(i, -1)} className="p-0.5 hover:text-blue-600"><ArrowUp className="w-3.5 h-3.5" /></button>
                                <button onClick={() => moveSection(i, 1)} className="p-0.5 hover:text-blue-600"><ArrowDown className="w-3.5 h-3.5" /></button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <ResumePreview resume={active} />
                </div>
              </div>
            )}

            {/* TEMPLATES */}
            {tab === "templates" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {RESUME_TEMPLATES.map((t) => (
                  <div key={t.id} className={`bg-white dark:bg-slate-900 rounded-xl border p-4 flex flex-col justify-between transition hover:shadow-md ${active.templateId === t.id ? "border-blue-600 ring-2 ring-blue-500/20" : "border-slate-200 dark:border-slate-800"}`}>
                    <div>
                      <div className="relative h-56 w-full overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 mb-3">
                        <div className="origin-top-left pointer-events-none select-none" style={{ width: "260%", transform: "scale(0.385)" }}>
                          <ResumePreview
                            resume={{ ...active, style: { ...active.style, accentColor: t.accent, fontFamily: t.font } }}
                            templateOverride={t.id}
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-bold text-sm">{t.name}</h3>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 whitespace-nowrap">{t.category}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{t.description}</p>
                    </div>
                    <button
                      onClick={() => {
                        store.updateResume(active.id, { templateId: t.id, style: { ...active.style, accentColor: t.accent, fontFamily: t.font } });
                        setTab("builder");
                      }}
                      className="mt-4 w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
                    >
                      {active.templateId === t.id ? "Selected — Edit" : "Use Template"}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* SAMPLES */}
            {tab === "samples" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {SAMPLE_RESUMES.map((s) => (
                  <div key={s.id} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold">{s.title}</h3>
                        <span className="text-xs text-blue-600 font-medium">{s.personal.fullName}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-2 line-clamp-3">{s.summary}</p>
                      <div className="flex flex-wrap gap-1 mt-3">
                        {s.skills.slice(0, 6).map((sk) => (
                          <span key={sk} className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px]">{sk}</span>
                        ))}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        store.useSample(s);
                        setTab("builder");
                      }}
                      className="mt-4 w-full py-2 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 text-white text-xs font-semibold"
                    >
                      Use This Sample
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* UPLOAD */}
            {tab === "upload" && (
              <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-4">
                <UploadCloud className="w-12 h-12 mx-auto text-blue-600" />
                <h2 className="text-lg font-bold">Upload Existing Resume (PDF or DOCX)</h2>
                <p className="text-sm text-slate-500">Server-side parsing uses Apache PDFBox (PDF) and Apache POI (DOCX). Extracted fields always require user confirmation before saving.</p>
                <input type="file" accept=".pdf,.docx" onChange={handleFileUpload} className="mx-auto block text-xs" />
                {uploadStatus && (
                  <div className="mt-4 p-3 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs font-medium">
                    {uploadStatus}
                  </div>
                )}
              </div>
            )}

            {/* ATS ANALYZER */}
            {tab === "ats" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col items-center justify-center text-center">
                    <div className="w-32 h-32 rounded-full border-8 border-blue-600 flex flex-col items-center justify-center">
                      <span className="text-3xl font-bold">{ats.overallScore}</span>
                      <span className="text-[10px] text-slate-500">/ 100</span>
                    </div>
                    <div className="mt-3 text-lg font-bold text-blue-600">{ats.interpretation}</div>
                    <p className="text-xs text-slate-500 mt-1">Deterministic weighted compatibility estimate — not a guarantee of ATS acceptance.</p>
                  </div>

                  <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
                    <h3 className="font-semibold text-sm mb-3">Category Breakdown (Weighted)</h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={ats.categories} layout="vertical" margin={{ left: 30, right: 20 }}>
                          <XAxis type="number" domain={[0, 100]} />
                          <YAxis type="category" dataKey="category" width={160} tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Bar dataKey="score" radius={[0, 6, 6, 0]}>
                            {ats.categories.map((c, idx) => (
                              <Cell key={idx} fill={c.score >= 80 ? "#2563eb" : c.score >= 60 ? "#7c3aed" : "#f59e0b"} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
                    <h4 className="font-semibold text-sm flex items-center gap-1.5 text-emerald-600 mb-2"><CheckCircle2 className="w-4 h-4" /> Strengths</h4>
                    <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                      {ats.strengths.length ? ats.strengths.map((s, i) => <li key={i}>• {s}</li>) : <li>Add more content to unlock strengths.</li>}
                    </ul>
                  </div>
                  <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
                    <h4 className="font-semibold text-sm flex items-center gap-1.5 text-amber-600 mb-2"><AlertTriangle className="w-4 h-4" /> Recommendations</h4>
                    <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                      {ats.recommendations.map((r, i) => <li key={i}>• {r}</li>)}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* JOB MATCHER */}
            {tab === "matcher" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
                  <h3 className="font-semibold text-sm flex items-center gap-2"><Search className="w-4 h-4 text-blue-600" /> Paste Job Description</h3>
                  <textarea rows={10} value={jdText} onChange={(e) => setJdText(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent p-3 text-sm" />
                </div>
                <div className="lg:col-span-6 space-y-4">
                  <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
                    <div className="text-xs text-slate-500">Overall Match Score</div>
                    <div className="text-4xl font-bold text-blue-600 mt-1">{jdMatch.matchScore}%</div>
                    <div className="w-full h-2.5 bg-slate-200 dark:bg-slate-700 rounded-full mt-3 overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-blue-600 to-purple-600" style={{ width: `${jdMatch.matchScore}%` }} />
                    </div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
                    <div className="text-xs font-semibold text-emerald-600 mb-2">Matched Keywords ({jdMatch.matched.length})</div>
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {jdMatch.matched.map((k) => <span key={k} className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs">{k}</span>)}
                    </div>
                    <div className="text-xs font-semibold text-amber-600 mb-2">Missing Keywords ({jdMatch.missing.length})</div>
                    <div className="flex flex-wrap gap-1.5">
                      {jdMatch.missing.map((k) => <span key={k} className="px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 text-xs">{k}</span>)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* AI ASSISTANT */}
            {tab === "ai" && (
              <div className="max-w-3xl bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold flex items-center gap-2"><Sparkles className="w-4 h-4 text-purple-600" /> AI Resume Assistant (Ollama / Qwen 2.5)</h3>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">No fabricated qualifications</span>
                </div>
                <textarea rows={4} value={aiInput} onChange={(e) => setAiInput(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent p-3 text-sm" />
                <div className="flex flex-wrap items-center gap-2">
                  {(["achievement", "shorten", "expand", "professional"] as const).map((a) => (
                    <button key={a} onClick={() => setAiAction(a)} className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize ${aiAction === a ? "bg-purple-600 text-white" : "border border-slate-300 dark:border-slate-700"}`}>
                      {a}
                    </button>
                  ))}
                  <button onClick={runLocalAiRewrite} className="ml-auto px-4 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 text-white text-xs font-semibold">Generate Suggestion</button>
                </div>
                {aiOutput && (
                  <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm space-y-2">
                    <div className="text-xs font-semibold text-purple-600">Suggested Rewrite (Review before applying)</div>
                    <p>{aiOutput}</p>
                  </div>
                )}
              </div>
            )}

            {/* BILLING */}
            {tab === "billing" && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {[
                  { name: "Free", price: "$0", features: ["2 resumes", "3 templates", "Limited AI analyses", "PDF export"] },
                  { name: "Pro", price: "$12", features: ["Unlimited resumes", "All 12 templates", "AI Resume Assistant", "ATS Score Analyzer", "Job Description Matcher", "PDF & DOCX export"] },
                  { name: "Premium", price: "$24", features: ["All Pro features", "Advanced AI optimization", "Multiple resume versions", "Advanced analytics", "Priority support"] },
                ].map((plan) => (
                  <div key={plan.name} className={`bg-white dark:bg-slate-900 rounded-xl border p-6 ${plan.name === "Pro" ? "border-blue-600 ring-2 ring-blue-500/20" : "border-slate-200 dark:border-slate-800"}`}>
                    <h3 className="font-bold text-lg">{plan.name}</h3>
                    <div className="text-3xl font-bold mt-2">{plan.price}<span className="text-xs font-normal text-slate-500">/mo</span></div>
                    <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                      {plan.features.map((f) => <li key={f}>✓ {f}</li>)}
                    </ul>
                    <button className="mt-6 w-full py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold">Select {plan.name}</button>
                  </div>
                ))}
              </div>
            )}

            {/* ADMIN */}
            {tab === "admin" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  {[
                    { k: "Registered Users", v: "1,284" },
                    { k: "Active Resumes", v: "3,412" },
                    { k: "ATS Analyses", v: "9,120" },
                    { k: "Ollama Health", v: "Configured" },
                  ].map((s) => (
                    <div key={s.k} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                      <div className="text-xs text-slate-500">{s.k}</div>
                      <div className="text-xl font-bold mt-1">{s.v}</div>
                    </div>
                  ))}
                </div>
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 text-sm text-slate-600 dark:text-slate-300">
                  Admin endpoints are protected by Keycloak RBAC (`ROLE_ADMIN`, `ROLE_SUPER_ADMIN`). Prometheus metrics are exposed at `/actuator/prometheus`.
                </div>
              </div>
            )}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
}
