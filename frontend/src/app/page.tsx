"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, FileText, Layers, BookOpen, UploadCloud, ShieldCheck,
  Briefcase, Sparkles, CreditCard, Settings, Sun, Moon, Plus, Trash2, Copy,
  Archive, Printer, ArrowUp, ArrowDown, CheckCircle2, AlertTriangle, Search, Menu, X,
} from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
} from "recharts";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useResumeStore } from "@/store/useResumeStore";
import { useAuth } from "@/components/AuthProvider";
import { RESUME_TEMPLATES } from "@/lib/templates";
import { SAMPLE_RESUMES } from "@/lib/samples";
import { calculateAtsScore, matchJobDescription } from "@/lib/ats";
import { ResumePreview } from "@/components/ResumePreview";
import { SectionKey } from "@/types/resume";

type Tab =
  | "dashboard" | "builder" | "templates" | "samples"
  | "upload" | "ats" | "matcher" | "ai" | "billing" | "admin";

type AiAction =
  | "achievement" | "shorten" | "expand" | "professional" | "summary" | "analyze"
  | "optimize" | "match" | "cover_letter" | "linkedin" | "interview" | "career" | "keywords";

interface AiModel {
  id: string;
  displayName: string;
  providerId: string;
  streaming: boolean;
}

interface AiGenerateResult {
  text: string;
  structuredResult: unknown;
  structured: boolean;
  providerId: string;
  modelId: string;
  costEstimateUsd: number;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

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
  const auth = useAuth();
  const active = store.getActiveResume();
  const reduceMotion = useReducedMotion() ?? false;
  const [tab, setTab] = useState<Tab>("dashboard");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [builderStep, setBuilderStep] = useState(0);
  const [jdText, setJdText] = useState("");
  const [aiInput, setAiInput] = useState("");
  const [aiOutput, setAiOutput] = useState("");
  const [aiAction, setAiAction] = useState<AiAction>("achievement");
  const [aiJobDescription, setAiJobDescription] = useState("");
  const [aiModels, setAiModels] = useState<AiModel[]>([]);
  const [selectedModel, setSelectedModel] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResultMeta, setAiResultMeta] = useState("");
  const [aiModelsError, setAiModelsError] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [skillInput, setSkillInput] = useState("");

  const ats = useMemo(() => calculateAtsScore(active), [active]);
  const jdMatch = useMemo(() => matchJobDescription(active, jdText), [active, jdText]);
  const aiUsesResume = ["summary", "analyze", "optimize", "match", "cover_letter", "linkedin", "interview", "career", "keywords"].includes(aiAction);
  const aiNeedsJobDescription = ["optimize", "match", "cover_letter", "keywords"].includes(aiAction);

  useEffect(() => {
    if (tab !== "ai" && tab !== "matcher") return;
    let cancelled = false;
    setAiModelsError(null);
    fetch(`${API_URL}/api/v1/ai/models`)
      .then(async (response) => {
        if (!response.ok) throw new Error(`Model discovery failed (${response.status}).`);
        return response.json() as Promise<AiModel[]>;
      })
      .then((models) => {
        if (cancelled) return;
        setAiModels(models);
        setSelectedModel((current) => current || models[0]?.id || "");
      })
      .catch((error: unknown) => {
        if (!cancelled) setAiModelsError(error instanceof Error ? error.message : "Could not reach the AI service.");
      });
    return () => {
      cancelled = true;
    };
  }, [tab]);

  const moveSection = (idx: number, dir: -1 | 1) => {
    const next = [...active.sectionOrder];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    store.updateResume(active.id, { sectionOrder: next });
  };

  const requestAi = async (
    action: string,
    content: string,
    jobDescription?: string,
    streaming = false,
  ): Promise<AiGenerateResult> => {
    const token = await auth.accessToken();
    const response = await fetch(`${API_URL}/api/v1/ai/${streaming ? "stream" : "generate"}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        action,
        content,
        jobDescription,
        targetRole: active.personal.jobTitle || undefined,
        model: selectedModel || undefined,
      }),
    });
    if (!response.ok) {
      const body = await response.json().catch(() => null) as { message?: string } | null;
      throw new Error(body?.message || `AI request failed (${response.status}).`);
    }
    if (!streaming) {
      const body = await response.json().catch(() => null) as AiGenerateResult | null;
      if (!body) throw new Error("The AI service returned an invalid response.");
      return body;
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error("The AI service did not open a response stream.");
    const decoder = new TextDecoder();
    let buffer = "";
    let streamedText = "";
    let completed: AiGenerateResult | null = null;
    const readEvent = (block: string) => {
      let eventName = "message";
      const data: string[] = [];
      for (const line of block.split("\n")) {
        if (line.startsWith("event:")) eventName = line.slice(6).trim();
        if (line.startsWith("data:")) data.push(line.slice(5).trimStart());
      }
      if (data.length === 0) return;
      const payload = JSON.parse(data.join("\n")) as { token?: string; message?: string } & AiGenerateResult;
      if (eventName === "error") throw new Error(payload.message || "The AI stream failed.");
      if (eventName === "complete") {
        completed = payload;
        return;
      }
      if (payload.token) {
        streamedText += payload.token;
        setAiOutput(streamedText);
      }
    };
    while (true) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value, { stream: !done }).replace(/\r\n/g, "\n");
      let boundary = buffer.indexOf("\n\n");
      while (boundary >= 0) {
        readEvent(buffer.slice(0, boundary));
        buffer = buffer.slice(boundary + 2);
        boundary = buffer.indexOf("\n\n");
      }
      if (done) break;
    }
    if (buffer.trim()) readEvent(buffer);
    if (!completed) throw new Error("The AI stream ended before completion.");
    return completed;
  };

  const runAiAction = async () => {
    setAiError(null);
    setAiOutput("");
    setAiResultMeta("");
    const source = aiUsesResume
      ? JSON.stringify(active)
      : aiInput.trim();
    if (!source) {
      setAiError("Add resume content before requesting a suggestion.");
      return;
    }
    if (!auth.authenticated) {
      setAiError(auth.status === "unconfigured"
        ? "Configure Keycloak in the frontend environment before signing in."
        : "Sign in with Keycloak to use the AI assistant.");
      return;
    }
    if (aiNeedsJobDescription && !aiJobDescription.trim()) {
      setAiError("Add the target job description for this action.");
      return;
    }
    setAiLoading(true);
    try {
      const canStream = ["achievement", "shorten", "expand", "professional", "summary", "cover_letter", "linkedin", "interview", "career"].includes(aiAction)
        && aiModels.find((model) => model.id === selectedModel)?.streaming === true;
      const result = await requestAi(aiAction, source, aiJobDescription || undefined, canStream);
      setAiOutput(result.structured
        ? JSON.stringify(result.structuredResult, null, 2)
        : result.text);
      setAiResultMeta(`${result.providerId} · ${result.modelId}${result.costEstimateUsd > 0
        ? ` · estimated $${result.costEstimateUsd.toFixed(4)}`
        : " · provider pricing not configured"}`);
    } catch (error) {
      setAiError(error instanceof Error ? error.message : "AI request failed.");
    } finally {
      setAiLoading(false);
    }
  };

  const runAiJobMatch = async () => {
    setAiError(null);
    setAiOutput("");
    setAiResultMeta("");
    if (!jdText.trim()) {
      setAiError("Paste a job description before comparing it with your resume.");
      return;
    }
    if (!auth.authenticated) {
      setAiError(auth.status === "unconfigured"
        ? "Configure Keycloak in the frontend environment before signing in."
        : "Sign in with Keycloak to run an AI job match.");
      return;
    }
    setAiLoading(true);
    try {
      const result = await requestAi("match", JSON.stringify(active), jdText);
      setAiOutput(result.structured
        ? JSON.stringify(result.structuredResult, null, 2)
        : result.text);
      setAiResultMeta(`${result.providerId} · ${result.modelId}`);
    } catch (error) {
      setAiError(error instanceof Error ? error.message : "AI job match failed.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const extensionValid = /\.(pdf|docx)$/i.test(file.name);
    const mimeValid = !file.type
      || file.type === "application/pdf"
      || file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    if (!extensionValid || !mimeValid) {
      setUploadStatus("Unsupported file type. Please choose a PDF or DOCX document.");
      return;
    }
    if (file.size === 0 || file.size > 10 * 1024 * 1024) {
      setUploadStatus("The file must be larger than 0 bytes and no larger than 10 MB.");
      return;
    }
    setUploadStatus("File type and size look valid. Resume upload and parsing are not connected to a backend yet; the file was not uploaded.");
  };

  return (
    <div className={store.darkMode ? "dark" : ""}>
      <div className="min-h-screen flex bg-gradient-to-br from-slate-50 via-white to-blue-50/40 dark:from-slate-950 dark:via-slate-950 dark:to-indigo-950/30 text-slate-900 dark:text-slate-100">
        {mobileNavOpen && (
          <button
            aria-label="Close navigation"
            className="no-print fixed inset-0 z-30 bg-slate-950/40 backdrop-blur-sm md:hidden"
            onClick={() => setMobileNavOpen(false)}
          />
        )}
        {/* Sidebar */}
        <aside className={`no-print fixed inset-y-0 left-0 z-40 flex w-72 shrink-0 flex-col border-r border-slate-200 bg-white transition-transform duration-200 dark:border-slate-800 dark:bg-slate-900 md:static md:w-64 md:translate-x-0 ${
          mobileNavOpen ? "translate-x-0" : "-translate-x-full"
        }`}>
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white font-bold text-sm shadow">
              RP
            </div>
            <div>
              <div className="font-bold text-sm tracking-tight">ResumePro AI</div>
              <div className="text-[10px] text-slate-500">Open-Source SaaS</div>
            </div>
            <button
              aria-label="Close navigation"
              className="ml-auto rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 md:hidden"
              onClick={() => setMobileNavOpen(false)}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
            {NAV.map((item) => {
              const Icon = item.icon;
              const isActive = tab === item.id;
              return (
                <button
                  key={item.id}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => {
                    setTab(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`relative w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? "text-white"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80"
                  }`}
                >
                  {isActive && !reduceMotion && (
                    <motion.span
                      layoutId="activeNavPill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 shadow-md shadow-blue-500/20"
                    />
                  )}
                  {isActive && reduceMotion && <span className="absolute inset-0 rounded-lg bg-blue-600" />}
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
            {auth.authenticated ? (
              <button
                onClick={() => void auth.logout()}
                className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 md:hidden"
              >
                Sign out
              </button>
            ) : (
              <button
                disabled={auth.status !== "ready"}
                onClick={() => void auth.login()}
                className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800 md:hidden"
              >
                {auth.status === "unconfigured" ? "Authentication unavailable" : "Sign in"}
              </button>
            )}
          </div>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1 overflow-y-auto">
          <header className="no-print sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/80 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                aria-label="Open navigation"
                aria-expanded={mobileNavOpen}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 dark:border-slate-700 dark:text-slate-300 md:hidden"
                onClick={() => setMobileNavOpen(true)}
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
              <h1 className="text-lg font-bold capitalize">{NAV.find((n) => n.id === tab)?.label}</h1>
              <p className="truncate text-xs text-slate-500">Active Resume: <span className="font-medium text-blue-600 dark:text-blue-400">{active.title}</span></p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {auth.authenticated ? (
                <button
                  onClick={() => void auth.logout()}
                  className="hidden rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 sm:inline-flex"
                >
                  Sign out
                </button>
              ) : (
                <button
                  disabled={auth.status !== "ready"}
                  onClick={() => void auth.login().catch((error: unknown) => {
                    setAiError(error instanceof Error ? error.message : "Could not start sign-in.");
                  })}
                  className="hidden rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800 sm:inline-flex"
                >
                  {auth.status === "unconfigured" ? "Auth unavailable" : "Sign in"}
                </button>
              )}
              <button
                aria-label="New Resume"
                onClick={() => {
                  store.createResume("New Resume", active.templateId);
                  setTab("builder");
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" /><span className="hidden sm:inline">New Resume</span>
              </button>
              <button
                aria-label="Print / PDF"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                <Printer className="h-3.5 w-3.5" /><span className="hidden sm:inline">Print / PDF</span>
              </button>
            </div>
          </header>

          <div className="mx-auto max-w-7xl p-4 sm:p-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: reduceMotion ? 0 : 0.22, ease: "easeOut" }}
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
                    { label: "Job Match Rate", value: jdText.trim() ? `${jdMatch.matchScore}%` : "—", sub: jdText.trim() ? `${jdMatch.matched.length}/${jdMatch.totalKeywords} keywords` : "Add a job description" },
                    { label: "Templates Ready", value: RESUME_TEMPLATES.length, sub: `${SAMPLE_RESUMES.length} sample profiles` },
                  ].map((c, idx) => (
                    <motion.div
                      key={c.label}
                      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: reduceMotion ? 0 : idx * 0.05, duration: reduceMotion ? 0 : 0.25 }}
                      whileHover={reduceMotion ? undefined : { y: -3 }}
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

                <div className="min-w-0 overflow-x-auto lg:col-span-7">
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
                <p className="text-sm text-slate-500">Resume parsing is not connected yet. This local check does not upload or store your file.</p>
                <label className="mx-auto block w-fit cursor-pointer rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
                  Choose a PDF or DOCX (max 10 MB)
                  <input type="file" accept=".pdf,.docx" onChange={handleFileUpload} className="sr-only" />
                </label>
                {uploadStatus && (
                  <div role="status" className="mt-4 p-3 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs font-medium">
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
                  <textarea aria-label="Job description" rows={10} value={jdText} onChange={(e) => setJdText(e.target.value)} placeholder="Paste the job description to compare it with your resume." className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent p-3 text-sm" />
                  <p className="text-xs text-slate-500">Keyword overlap is computed locally. AI matching requires a configured provider and signed-in account.</p>
                  <button
                    onClick={runAiJobMatch}
                    disabled={aiLoading || !jdText.trim()}
                    className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Sparkles className="h-4 w-4" />{aiLoading ? "Analyzing..." : "Run AI comparison"}
                  </button>
                  {!auth.authenticated && auth.status === "ready" && (
                    <button onClick={() => void auth.login()} className="ml-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium dark:border-slate-700">Sign in</button>
                  )}
                  {aiError && <p role="alert" className="text-sm text-red-600">{aiError}</p>}
                  {aiOutput && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
                      <p className="mb-2 text-xs font-semibold text-purple-600">{aiResultMeta}</p>
                      <pre className="whitespace-pre-wrap break-words text-xs leading-relaxed">{aiOutput}</pre>
                    </div>
                  )}
                </div>
                <div className="lg:col-span-6 space-y-4">
                  <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
                    <div className="text-xs text-slate-500">Overall Match Score</div>
                    <div className="text-4xl font-bold text-blue-600 mt-1">{jdText.trim() ? `${jdMatch.matchScore}%` : "—"}</div>
                    <div className="w-full h-2.5 bg-slate-200 dark:bg-slate-700 rounded-full mt-3 overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-blue-600 to-purple-600 transition-[width] duration-500" style={{ width: `${jdText.trim() ? jdMatch.matchScore : 0}%` }} />
                    </div>
                    <p className="mt-2 text-xs text-slate-500">Local keyword overlap estimate, not an ATS outcome or AI score.</p>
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
              <div className="max-w-3xl space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold flex items-center gap-2"><Sparkles className="w-4 h-4 text-purple-600" /> AI Resume Assistant</h3>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">No fabricated qualifications</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-medium text-slate-500">
                    AI action
                    <select value={aiAction} onChange={(e) => setAiAction(e.target.value as AiAction)} className="mt-1 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:text-slate-100">
                      <option value="achievement">Rewrite as achievement</option>
                      <option value="shorten">Shorten</option>
                      <option value="expand">Expand with existing facts</option>
                      <option value="professional">Professional tone</option>
                      <option value="summary">Improve resume summary</option>
                      <option value="analyze">Analyze active resume</option>
                      <option value="optimize">Optimize for a job</option>
                      <option value="match">Compare resume to a job</option>
                      <option value="cover_letter">Generate cover letter</option>
                      <option value="linkedin">Improve LinkedIn profile</option>
                      <option value="interview">Prepare for an interview</option>
                      <option value="career">Get career guidance</option>
                      <option value="keywords">Extract job keywords</option>
                    </select>
                  </label>
                  <label className="text-xs font-medium text-slate-500">
                    Model
                    <select value={selectedModel} onChange={(e) => setSelectedModel(e.target.value)} disabled={!aiModels.length} className="mt-1 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm text-slate-900 disabled:opacity-60 dark:border-slate-700 dark:text-slate-100">
                      {aiModels.length
                        ? aiModels.map((model) => <option key={model.id} value={model.id}>{model.displayName} · {model.providerId}</option>)
                        : <option value="">No models configured</option>}
                    </select>
                  </label>
                </div>
                {aiModelsError && <p role="status" className="text-xs text-amber-700 dark:text-amber-300">{aiModelsError}</p>}
                {!aiModelsError && aiModels.length === 0 && (
                  <p className="text-xs text-amber-700 dark:text-amber-300">No active AI models found. Configure a provider API key and model ID on the backend.</p>
                )}
                <label className="block text-xs font-medium text-slate-500">
                  Resume content
                  <textarea
                    rows={4}
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    disabled={aiUsesResume}
                    placeholder={aiUsesResume ? "This action uses your active resume." : "Paste a bullet or resume passage to improve."}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-transparent p-3 text-sm disabled:opacity-60 dark:border-slate-700"
                  />
                </label>
                {aiNeedsJobDescription && (
                  <label className="block text-xs font-medium text-slate-500">
                    Target job description
                    <textarea
                      rows={5}
                      value={aiJobDescription}
                      onChange={(e) => setAiJobDescription(e.target.value)}
                      placeholder="Paste the job description to tailor the result."
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-transparent p-3 text-sm dark:border-slate-700"
                    />
                  </label>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  {!auth.authenticated && auth.status === "ready" && <button onClick={() => void auth.login()} className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold dark:border-slate-700">Sign in with Keycloak</button>}
                  <button
                    onClick={runAiAction}
                    disabled={aiLoading || aiModels.length === 0}
                    aria-busy={aiLoading}
                    className="ml-auto rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {aiLoading ? "Generating..." : "Generate suggestion"}
                  </button>
                </div>
                {aiError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{aiError}</p>}
                {aiOutput && (
                  <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm space-y-2">
                    <div className="text-xs font-semibold text-purple-600">AI response · {aiResultMeta}</div>
                    <pre className="whitespace-pre-wrap break-words font-sans text-sm">{aiOutput}</pre>
                  </div>
                )}
              </div>
            )}

            {/* BILLING */}
            {tab === "billing" && (
              <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
                <CreditCard className="mx-auto h-10 w-10 text-slate-400" />
                <h2 className="mt-4 text-lg font-semibold">Billing is not enabled</h2>
                <p className="mt-2 text-sm text-slate-500">A payment provider is not configured, so there are no active plans or checkout actions to show.</p>
              </div>
            )}

            {/* ADMIN */}
            {tab === "admin" && (
              <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
                <Settings className="mx-auto h-10 w-10 text-slate-400" />
                <h2 className="mt-4 text-lg font-semibold">Admin console is not available yet</h2>
                <p className="mt-2 text-sm text-slate-500">The backend exposes protected metrics, but this project does not yet provide admin analytics APIs. No sample or fabricated totals are displayed.</p>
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
