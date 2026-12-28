"use client";

import React from "react";
import { Resume, SectionKey } from "@/types/resume";
import { RESUME_TEMPLATES } from "@/lib/templates";
import { Mail, Phone, MapPin, Globe, Linkedin, Github } from "lucide-react";

interface Props {
  resume: Resume;
  templateOverride?: string;
}

function toHref(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function ResumePreview({ resume, templateOverride }: Props) {
  const tplId = templateOverride || resume.templateId;
  const tpl = RESUME_TEMPLATES.find((t) => t.id === tplId) || RESUME_TEMPLATES[0];
  const accent = resume.style?.accentColor || tpl.accent;
  const fontClass =
    (resume.style?.fontFamily || tpl.font) === "serif"
      ? "font-serif"
      : (resume.style?.fontFamily || tpl.font) === "mono"
      ? "font-mono"
      : "font-sans";
  const padClass =
    resume.style?.spacing === "compact"
      ? "p-5 text-[11px]"
      : resume.style?.spacing === "relaxed"
      ? "p-9 text-[13px]"
      : "p-7 text-[12px]";

  const renderSection = (key: SectionKey) => {
    switch (key) {
      case "summary":
        if (!resume.summary.trim()) return null;
        return (
          <section key="summary" className="mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider mb-1.5 pb-0.5 border-b" style={{ color: accent, borderColor: accent }}>
              Professional Summary
            </h3>
            <p className="text-slate-700 leading-relaxed">{resume.summary}</p>
          </section>
        );
      case "experience":
        if (resume.experiences.length === 0) return null;
        return (
          <section key="experience" className="mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider mb-2 pb-0.5 border-b" style={{ color: accent, borderColor: accent }}>
              Work Experience
            </h3>
            <div className="space-y-3">
              {resume.experiences.map((exp) => (
                <div key={exp.id}>
                  <div className="flex justify-between items-baseline gap-2">
                    <span className="font-bold text-slate-900">{exp.jobTitle}</span>
                    <span className="text-[11px] text-slate-500 whitespace-nowrap">
                      {exp.startDate} – {exp.current ? "Present" : exp.endDate}
                    </span>
                  </div>
                  <div className="text-[11px] font-medium text-slate-600 mb-1">
                    {exp.company}{exp.location ? ` · ${exp.location}` : ""}
                  </div>
                  <ul className="list-disc list-inside space-y-0.5 text-slate-700">
                    {exp.bullets.filter(Boolean).map((b, i) => (
                      <li key={i} className="leading-snug">{b}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        );
      case "education":
        if (resume.educations.length === 0) return null;
        return (
          <section key="education" className="mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider mb-1.5 pb-0.5 border-b" style={{ color: accent, borderColor: accent }}>
              Education
            </h3>
            <div className="space-y-2">
              {resume.educations.map((ed) => (
                <div key={ed.id} className="flex justify-between items-baseline gap-2">
                  <div>
                    <div className="font-bold text-slate-900">{ed.degree}</div>
                    <div className="text-slate-600">{ed.institution}{ed.gpa ? ` · GPA: ${ed.gpa}` : ""}</div>
                  </div>
                  <span className="text-[11px] text-slate-500">{ed.graduationYear}</span>
                </div>
              ))}
            </div>
          </section>
        );
      case "skills":
        if (resume.skills.length === 0) return null;
        return (
          <section key="skills" className="mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider mb-1.5 pb-0.5 border-b" style={{ color: accent, borderColor: accent }}>
              Skills
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {resume.skills.map((sk, i) => (
                <span key={i} className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-[11px] font-medium">
                  {sk}
                </span>
              ))}
            </div>
          </section>
        );
      case "projects":
        if (resume.projects.length === 0) return null;
        return (
          <section key="projects" className="mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider mb-1.5 pb-0.5 border-b" style={{ color: accent, borderColor: accent }}>
              Projects
            </h3>
            <div className="space-y-2">
              {resume.projects.map((p) => (
                <div key={p.id}>
                  <div className="font-bold text-slate-900">{p.name}</div>
                  <p className="text-slate-700 leading-snug">{p.description}</p>
                </div>
              ))}
            </div>
          </section>
        );
      case "certifications":
        if (resume.certifications.length === 0) return null;
        return (
          <section key="certifications" className="mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider mb-1.5 pb-0.5 border-b" style={{ color: accent, borderColor: accent }}>
              Certifications
            </h3>
            <ul className="space-y-1 text-slate-700">
              {resume.certifications.map((c) => (
                <li key={c.id} className="flex justify-between">
                  <span className="font-medium text-slate-900">{c.name}</span>
                  <span className="text-slate-500">{c.issuer} · {c.date}</span>
                </li>
              ))}
            </ul>
          </section>
        );
      case "achievements":
        if (resume.achievements.length === 0) return null;
        return (
          <section key="achievements" className="mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider mb-1.5 pb-0.5 border-b" style={{ color: accent, borderColor: accent }}>
              Achievements
            </h3>
            <ul className="list-disc list-inside space-y-0.5 text-slate-700">
              {resume.achievements.map((a, i) => <li key={i}>{a}</li>)}
            </ul>
          </section>
        );
      case "languages":
        if (resume.languages.length === 0) return null;
        return (
          <section key="languages" className="mb-2">
            <h3 className="text-xs font-bold uppercase tracking-wider mb-1.5 pb-0.5 border-b" style={{ color: accent, borderColor: accent }}>
              Languages
            </h3>
            <p className="text-slate-700">{resume.languages.join(" · ")}</p>
          </section>
        );
      default:
        return null;
    }
  };

  const contactBar = (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] opacity-90 mt-1.5">
      {resume.personal.email && <span className="inline-flex items-center gap-1"><Mail className="w-3 h-3" />{resume.personal.email}</span>}
      {resume.personal.phone && <span className="inline-flex items-center gap-1"><Phone className="w-3 h-3" />{resume.personal.phone}</span>}
      {(resume.personal.city || resume.personal.country) && (
        <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{[resume.personal.city, resume.personal.country].filter(Boolean).join(", ")}</span>
      )}
      {resume.personal.linkedin && (
        <a href={toHref(resume.personal.linkedin)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline decoration-dotted hover:opacity-80">
          <Linkedin className="w-3 h-3" />{resume.personal.linkedin}
        </a>
      )}
      {resume.personal.github && (
        <a href={toHref(resume.personal.github)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline decoration-dotted hover:opacity-80">
          <Github className="w-3 h-3" />{resume.personal.github}
        </a>
      )}
      {resume.personal.portfolio && (
        <a href={toHref(resume.personal.portfolio)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline decoration-dotted hover:opacity-80">
          <Globe className="w-3 h-3" />{resume.personal.portfolio}
        </a>
      )}
    </div>
  );

  if (tpl.layout === "sidebar" || tpl.layout === "two-column") {
    const mainSections = resume.sectionOrder.filter((s) => !["skills", "languages", "certifications"].includes(s));
    const sideSections = resume.sectionOrder.filter((s) => ["skills", "languages", "certifications"].includes(s));
    return (
      <div className={`print-area bg-white text-slate-900 rounded-xl shadow-md border border-slate-200 overflow-hidden grid grid-cols-12 min-h-[700px] ${fontClass}`}>
        <aside className="col-span-4 p-5 text-white" style={{ backgroundColor: accent }}>
          <h1 className="text-xl font-bold leading-tight">{resume.personal.fullName || "Your Name"}</h1>
          <p className="text-xs opacity-90 mt-1 mb-4">{resume.personal.jobTitle || "Professional Title"}</p>
          <div className="space-y-1.5 text-[11px] opacity-95 mb-5">
            {resume.personal.email && <div className="truncate">{resume.personal.email}</div>}
            {resume.personal.phone && <div>{resume.personal.phone}</div>}
            {(resume.personal.city || resume.personal.country) && <div>{[resume.personal.city, resume.personal.country].filter(Boolean).join(", ")}</div>}
            {resume.personal.linkedin && (
              <a href={toHref(resume.personal.linkedin)} target="_blank" rel="noopener noreferrer" className="block truncate underline decoration-white/60 hover:opacity-80">
                {resume.personal.linkedin}
              </a>
            )}
            {resume.personal.github && (
              <a href={toHref(resume.personal.github)} target="_blank" rel="noopener noreferrer" className="block truncate underline decoration-white/60 hover:opacity-80">
                {resume.personal.github}
              </a>
            )}
            {resume.personal.portfolio && (
              <a href={toHref(resume.personal.portfolio)} target="_blank" rel="noopener noreferrer" className="block truncate underline decoration-white/60 hover:opacity-80">
                {resume.personal.portfolio}
              </a>
            )}
          </div>
          {sideSections.map((s) => (
            <div key={s} className="mb-4 text-[11px]">
              <h3 className="font-bold uppercase tracking-wider text-[10px] border-b border-white/40 pb-1 mb-2">{s}</h3>
              {s === "skills" && <div className="flex flex-wrap gap-1">{resume.skills.map((sk, i) => <span key={i} className="bg-white/20 px-1.5 py-0.5 rounded">{sk}</span>)}</div>}
              {s === "languages" && <ul className="space-y-0.5">{resume.languages.map((l, i) => <li key={i}>{l}</li>)}</ul>}
              {s === "certifications" && <ul className="space-y-1">{resume.certifications.map((c) => <li key={c.id}>{c.name}</li>)}</ul>}
            </div>
          ))}
        </aside>
        <main className={`col-span-8 ${padClass}`}>{mainSections.map(renderSection)}</main>
      </div>
    );
  }

  return (
    <div className={`print-area bg-white text-slate-900 rounded-xl shadow-md border border-slate-200 overflow-hidden min-h-[700px] ${fontClass}`}>
      {tpl.layout === "banner" ? (
        <header className="p-6 text-white" style={{ backgroundColor: accent }}>
          <h1 className="text-2xl font-bold">{resume.personal.fullName || "Your Name"}</h1>
          <p className="text-sm opacity-90">{resume.personal.jobTitle || "Professional Title"}</p>
          {contactBar}
        </header>
      ) : (
        <header className="px-7 pt-7 pb-4 border-b-2" style={{ borderColor: accent }}>
          <h1 className="text-2xl font-bold text-slate-900">{resume.personal.fullName || "Your Name"}</h1>
          <p className="text-sm font-medium mt-0.5" style={{ color: accent }}>{resume.personal.jobTitle || "Professional Title"}</p>
          {contactBar}
        </header>
      )}
      <div className={padClass}>{resume.sectionOrder.map(renderSection)}</div>
    </div>
  );
}
