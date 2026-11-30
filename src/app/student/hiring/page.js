"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Briefcase, MapPin, Clock, Building2, Wallet, Lock, GraduationCap, CheckCircle2,
  X, Send, Award, ArrowRight, Search, FileText, FileCheck2, ExternalLink,
} from "lucide-react";
import StudentShell from "@/components/portal/StudentShell";
import { apiFetch } from "@/lib/api";

const fmtDate = (d) => { try { return new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }); } catch { return "—"; } };
const statusStyle = (s) => ({
  Applied: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  Shortlisted: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  Contacted: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  Rejected: "bg-rose-500/15 text-rose-400 border-rose-500/30",
}[s] || "bg-gray-500/15 text-gray-400 border-gray-500/30");

export default function StudentHiringPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(null);   // job open in the apply modal
  const [search, setSearch] = useState("");

  const load = () => apiFetch("/api/student/hiring", { cache: "no-store" }).then((r) => r.json()).then((d) => setData(d)).catch(() => setData({ eligible: false, completedCourses: [], jobs: [], myApplications: [] })).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const jobs = useMemo(() => data?.jobs || [], [data]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return jobs;
    return jobs.filter((j) => (j.title + j.companyName + (j.skills || []).join(" ") + j.location).toLowerCase().includes(q));
  }, [jobs, search]);

  return (
    <StudentShell subtitle="Hiring">
      <div className="mb-6">
        <h2 className="text-2xl md:text-3xl font-bold mb-1">Hiring &amp; Placements</h2>
        <p className="pf-muted">Apply to roles from our hiring partners — unlocked once you complete a course.</p>
      </div>

      {loading ? (
        <p className="pf-muted">Loading…</p>
      ) : !data?.eligible ? (
        <LockedState completed={data?.completedCourses || []} />
      ) : (
        <>
          {/* Eligibility banner */}
          <div className="pf-card p-5 mb-6 border-l-4" style={{ borderLeftColor: "#db254f" }}>
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: "rgba(16,185,129,0.15)", color: "#34d399" }}><Award size={20} /></span>
              <div className="min-w-0">
                <p className="font-bold">You’re eligible to apply 🎉</p>
                <p className="pf-muted text-sm mt-0.5">Certificates earned from these completed courses are shared with recruiters:</p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {(data.completedCourses || []).map((c, i) => (
                    <span key={i} className="inline-flex items-center gap-1 text-xs rounded-md px-2 py-1" style={{ background: "rgba(16,185,129,0.12)", color: "#34d399" }}><GraduationCap size={12} /> {c}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* My applications */}
          {data.myApplications?.length > 0 && (
            <div className="mb-7">
              <h3 className="text-lg font-bold mb-3">My Applications</h3>
              <div className="grid sm:grid-cols-2 gap-3">
                {data.myApplications.map((a) => (
                  <div key={a.id} className="pf-card p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{a.jobTitle}</p>
                      <p className="pf-muted text-xs truncate">{a.companyName} · {fmtDate(a.appliedAt)}</p>
                    </div>
                    <span className={`shrink-0 text-xs font-semibold rounded-full px-2.5 py-1 border ${statusStyle(a.status)}`}>{a.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Open roles */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <h3 className="text-lg font-bold">Open Roles <span className="pf-muted font-normal">({jobs.length})</span></h3>
            <div className="flex items-center gap-2 rounded-full px-3.5 py-2 w-full sm:w-64" style={{ background: "rgba(var(--fg-rgb),0.05)" }}>
              <Search size={15} className="pf-muted" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search roles, skills…" className="bg-transparent text-sm outline-none w-full" />
            </div>
          </div>

          {!filtered.length ? (
            <div className="pf-card p-10 text-center">
              <div className="w-12 h-12 rounded-xl pf-chip flex items-center justify-center mx-auto mb-4"><Briefcase size={22} /></div>
              <p className="pf-muted">{jobs.length ? "No roles match your search." : "No open roles right now. Check back soon!"}</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-5 items-start">
              {filtered.map((j) => (
                <div key={j.id} className="pf-card p-5 flex flex-col">
                  <div className="flex items-start gap-3">
                    <span className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold shrink-0 bg-gradient-to-br from-[#db254f] to-[#e56b85]">{(j.companyName || "C").charAt(0).toUpperCase()}</span>
                    <div className="min-w-0 flex-1">
                      <h4 className="font-bold leading-tight">{j.title}</h4>
                      <p className="pf-muted text-sm truncate flex items-center gap-1"><Building2 size={13} /> {j.companyName}</p>
                    </div>
                    {j.applied && <span className="shrink-0 text-xs font-semibold rounded-full px-2.5 py-1 border bg-emerald-500/15 text-emerald-400 border-emerald-500/30 inline-flex items-center gap-1"><CheckCircle2 size={12} /> Applied</span>}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs pf-muted mt-3">
                    {j.location && <span className="inline-flex items-center gap-1"><MapPin size={13} /> {j.location}</span>}
                    {j.type && <span className="inline-flex items-center gap-1"><Clock size={13} /> {j.type}</span>}
                    {j.workMode && <span className="inline-flex items-center gap-1"><Building2 size={13} /> {j.workMode}</span>}
                    {j.salary && <span className="inline-flex items-center gap-1"><Wallet size={13} /> {j.salary}</span>}
                  </div>

                  {j.skills?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {j.skills.slice(0, 6).map((s, i) => <span key={i} className="text-[11px] rounded-md px-2 py-0.5" style={{ background: "rgba(var(--fg-rgb),0.06)" }}>{s}</span>)}
                    </div>
                  )}

                  <div className="mt-4 pt-4 flex items-center justify-between gap-2" style={{ borderTop: "1px solid rgba(var(--fg-rgb),0.08)" }}>
                    <span className="pf-muted text-xs">Posted {fmtDate(j.createdAt)}</span>
                    <button onClick={() => setActive(j)} className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition ${j.applied ? "pf-chip" : "bg-[#db254f] hover:bg-[#b91d40] text-white"}`}>
                      {j.applied ? "View details" : "View & Apply"} <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {active && <ApplyModal job={active} onClose={() => setActive(null)} onApplied={() => { setActive(null); load(); }} />}
    </StudentShell>
  );
}

function LockedState({ completed }) {
  return (
    <div className="pf-card p-10 text-center max-w-xl mx-auto">
      <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5" style={{ background: "rgba(var(--fg-rgb),0.06)" }}>
        <Lock size={28} className="text-[#db254f]" />
      </div>
      <h3 className="text-xl font-bold mb-2">Hiring unlocks after your first certificate</h3>
      <p className="pf-muted mb-6">Complete any enrolled course to earn its certificate — then this page opens up with roles from our hiring partners, and you can start applying.</p>
      <Link href="/student/my-courses" className="inline-flex items-center gap-2 rounded-full bg-[#db254f] hover:bg-[#b91d40] text-white text-sm font-semibold px-6 py-3 transition">
        <GraduationCap size={17} /> Continue a course
      </Link>
    </div>
  );
}

function ApplyModal({ job, onClose, onApplied }) {
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [resume, setResume] = useState(undefined); // undefined = loading, null = none
  const applied = job.applied;

  // Load the student's resume so we can require/attach it before applying.
  useEffect(() => {
    apiFetch("/api/student/resume", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setResume(d.resume || null))
      .catch(() => setResume(null));
  }, []);

  const resumeReady = !!(resume && resume.completed);
  const resumeLink = resume?.publicSlug ? `/resume/${resume.publicSlug}` : "/student/resume";

  const submit = async (e) => {
    e.preventDefault();
    if (!resumeReady) { setError("Build your resume before applying."); return; }
    setSubmitting(true); setError("");
    try {
      const res = await apiFetch("/api/student/hiring/apply", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jobId: job.id, phone, coverNote: note }) });
      const d = await res.json();
      if (!res.ok) { setError(d.error || "Could not apply"); return; }
      onApplied();
    } finally { setSubmitting(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative pf-card w-full max-w-lg max-h-[92vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 p-5" style={{ borderBottom: "1px solid rgba(var(--fg-rgb),0.08)" }}>
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold shrink-0 bg-gradient-to-br from-[#db254f] to-[#e56b85]">{(job.companyName || "C").charAt(0).toUpperCase()}</span>
            <div className="min-w-0">
              <h3 className="font-bold leading-tight">{job.title}</h3>
              <p className="pf-muted text-sm">{job.companyName}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg pf-muted hover:text-[#db254f] flex items-center justify-center transition" style={{ background: "rgba(var(--fg-rgb),0.05)" }}><X size={18} /></button>
        </div>

        <div className="p-5 overflow-y-auto">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs pf-muted mb-4">
            {job.location && <span className="inline-flex items-center gap-1"><MapPin size={13} /> {job.location}</span>}
            {job.type && <span className="inline-flex items-center gap-1"><Clock size={13} /> {job.type}</span>}
            {job.workMode && <span className="inline-flex items-center gap-1"><Building2 size={13} /> {job.workMode}</span>}
            {job.experience && <span className="inline-flex items-center gap-1"><Briefcase size={13} /> {job.experience}</span>}
            {job.salary && <span className="inline-flex items-center gap-1"><Wallet size={13} /> {job.salary}</span>}
          </div>

          {job.description && <p className="text-sm whitespace-pre-wrap mb-4" style={{ color: "rgba(var(--fg-rgb),0.85)" }}>{job.description}</p>}

          {job.skills?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-5">
              {job.skills.map((s, i) => <span key={i} className="text-[11px] rounded-md px-2 py-0.5" style={{ background: "rgba(var(--fg-rgb),0.06)" }}>{s}</span>)}
            </div>
          )}

          {applied ? (
            <div className="rounded-xl px-4 py-3 text-sm inline-flex items-center gap-2" style={{ background: "rgba(16,185,129,0.12)", color: "#34d399" }}>
              <CheckCircle2 size={16} /> You’ve already applied to this role. The recruiter will reach out to you.
            </div>
          ) : resume === undefined ? (
            <p className="pf-muted text-sm">Checking your resume…</p>
          ) : !resumeReady ? (
            /* No (complete) resume yet — must build it before applying */
            <div className="rounded-xl p-5 text-center" style={{ background: "rgba(var(--fg-rgb),0.04)", border: "1px dashed rgba(var(--fg-rgb),0.15)" }}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3" style={{ background: "rgba(219,37,79,0.1)" }}>
                <FileText size={22} className="text-[#db254f]" />
              </div>
              <p className="font-semibold">Build your resume to apply</p>
              <p className="pf-muted text-sm mt-1 mb-4">Recruiters need your resume with every application. Create it once — it’ll be attached automatically to all your applications.</p>
              <Link href="/student/resume" className="inline-flex items-center gap-2 rounded-full bg-[#db254f] hover:bg-[#b91d40] text-white text-sm font-semibold px-5 py-2.5 transition">
                <FileText size={16} /> {resume ? "Finish your resume" : "Build your resume"} <ArrowRight size={14} />
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-3">
              {error && <div className="text-sm rounded-lg px-3 py-2" style={{ background: "rgba(244,63,94,0.12)", color: "#fb7185" }}>{error}</div>}
              {/* Resume auto-attached */}
              <div className="flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5" style={{ background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.25)" }}>
                <span className="inline-flex items-center gap-2 text-sm font-medium" style={{ color: "#34d399" }}>
                  <FileCheck2 size={16} /> Your resume will be attached
                </span>
                <a href={resumeLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold pf-muted hover:text-[#db254f] transition">
                  Preview <ExternalLink size={12} />
                </a>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide pf-muted mb-1.5">Phone <span className="normal-case font-normal">(for the recruiter)</span></label>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Your contact number" className="w-full rounded-xl px-3.5 py-2.5 text-sm outline-none transition" style={{ background: "rgba(var(--fg-rgb),0.05)", border: "1px solid rgba(var(--fg-rgb),0.12)" }} />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide pf-muted mb-1.5">Why you’re a fit <span className="normal-case font-normal">(optional)</span></label>
                <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="A short note to the recruiter…" className="w-full rounded-xl px-3.5 py-2.5 text-sm outline-none transition" style={{ background: "rgba(var(--fg-rgb),0.05)", border: "1px solid rgba(var(--fg-rgb),0.12)" }} />
              </div>
              <button type="submit" disabled={submitting} className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#db254f] hover:bg-[#b91d40] text-white text-sm font-semibold py-3 disabled:opacity-60 transition">
                <Send size={16} /> {submitting ? "Submitting…" : "Submit Application"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
