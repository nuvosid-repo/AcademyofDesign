"use client";
import { useEffect, useMemo, useState } from "react";
import {
  Briefcase, Users, CheckCircle2, DoorOpen, Plus, MapPin, Clock, Wallet,
  Pencil, Trash2, X, Mail, Phone, GraduationCap, Building2, Layers, FileText,
} from "lucide-react";
import PartnerShell from "@/components/portal/PartnerShell";
import { useConfirm } from "@/components/portal/ConfirmDialog";
import { apiFetch } from "@/lib/api";

const JOB_TYPES = ["Full-time", "Part-time", "Internship", "Contract"];
const WORK_MODES = ["On-site", "Remote", "Hybrid"];
const APP_STATUSES = ["Applied", "Shortlisted", "Contacted", "Rejected"];

const fmtDate = (d) => { try { return new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }); } catch { return "—"; } };

const statusChip = (s) => ({
  Applied: "bg-blue-50 text-blue-600 border-blue-200",
  Shortlisted: "bg-amber-50 text-amber-600 border-amber-200",
  Contacted: "bg-emerald-50 text-emerald-600 border-emerald-200",
  Rejected: "bg-rose-50 text-rose-600 border-rose-200",
}[s] || "bg-gray-50 text-gray-500 border-gray-200");

const EMPTY_JOB = { title: "", type: "Full-time", workMode: "On-site", location: "", experience: "", salary: "", openings: 1, skills: "", description: "" };

export default function PartnerDashboard() {
  const confirmDialog = useConfirm();
  const [tab, setTab] = useState("jobs");
  const [me, setMe] = useState(null);
  const [stats, setStats] = useState({ totalJobs: 0, openJobs: 0, applicants: 0, shortlisted: 0 });
  const [jobs, setJobs] = useState([]);
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [jobFilter, setJobFilter] = useState("all");

  // Job form modal
  const [form, setForm] = useState(null);     // null = closed; object = open
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const loadMe = () => apiFetch("/api/partner/me", { cache: "no-store" }).then((r) => r.json()).then((d) => { if (d.partner) setMe(d.partner); if (d.stats) setStats(d.stats); }).catch(() => {});
  const loadJobs = () => apiFetch("/api/partner/jobs", { cache: "no-store" }).then((r) => r.json()).then((d) => setJobs(d.jobs || [])).catch(() => setJobs([]));
  const loadApps = () => apiFetch("/api/partner/applications", { cache: "no-store" }).then((r) => r.json()).then((d) => setApps(d.applications || [])).catch(() => setApps([]));

  useEffect(() => { Promise.all([loadMe(), loadJobs(), loadApps()]).finally(() => setLoading(false)); }, []);

  const refresh = () => { loadMe(); loadJobs(); loadApps(); };

  const openCreate = () => { setForm({ ...EMPTY_JOB }); setEditingId(null); setFormError(""); };
  const openEdit = (j) => { setForm({ title: j.title, type: j.type || "Full-time", workMode: j.workMode || "On-site", location: j.location || "", experience: j.experience || "", salary: j.salary || "", openings: j.openings || 1, skills: (j.skills || []).join(", "), description: j.description || "" }); setEditingId(j.id); setFormError(""); };
  const closeForm = () => { setForm(null); setEditingId(null); };

  const submitJob = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { setFormError("Job title is required"); return; }
    setSaving(true); setFormError("");
    try {
      const payload = { ...form, skills: form.skills };
      const res = editingId
        ? await apiFetch(`/api/partner/jobs/${editingId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
        : await apiFetch("/api/partner/jobs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) { setFormError(data.error || "Failed to save"); return; }
      closeForm(); refresh();
    } finally { setSaving(false); }
  };

  const toggleStatus = async (j) => {
    const next = j.status === "Open" ? "Closed" : "Open";
    setJobs((xs) => xs.map((x) => x.id === j.id ? { ...x, status: next } : x));
    await apiFetch(`/api/partner/jobs/${j.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }) }).catch(() => {});
    loadMe();
  };

  const removeJob = async (j) => {
    const ok = await confirmDialog({ title: "Delete this job?", text: `"${j.title}" and all its applications will be removed.` });
    if (!ok) return;
    setJobs((xs) => xs.filter((x) => x.id !== j.id));
    await apiFetch(`/api/partner/jobs/${j.id}`, { method: "DELETE" }).catch(() => {});
    refresh();
  };

  const setAppStatus = async (a, status) => {
    setApps((xs) => xs.map((x) => x.id === a.id ? { ...x, status } : x));
    await apiFetch(`/api/partner/applications/${a.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) }).catch(() => {});
    loadMe();
  };

  const filteredApps = useMemo(() => jobFilter === "all" ? apps : apps.filter((a) => a.jobId === jobFilter), [apps, jobFilter]);

  const STAT_CARDS = [
    { label: "Total Jobs", value: stats.totalJobs, icon: Briefcase, color: "text-[#db254f] bg-rose-50" },
    { label: "Open Roles", value: stats.openJobs, icon: DoorOpen, color: "text-emerald-600 bg-emerald-50" },
    { label: "Applicants", value: stats.applicants, icon: Users, color: "text-blue-600 bg-blue-50" },
    { label: "Shortlisted", value: stats.shortlisted, icon: CheckCircle2, color: "text-amber-600 bg-amber-50" },
  ];

  return (
    <PartnerShell>
      {/* Welcome */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900">{me?.companyName || "Welcome"}</h1>
          <p className="text-sm text-gray-500 mt-1">Post openings and review students applying from Nuvosid Academy.</p>
        </div>
        <button onClick={openCreate} className="inline-flex items-center gap-2 rounded-full bg-[#db254f] hover:bg-[#b91d40] text-white text-sm font-semibold px-5 py-2.5 shadow-sm shadow-rose-200 transition">
          <Plus size={17} /> Post a Job
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6">
        {STAT_CARDS.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
              <span className={`w-11 h-11 rounded-xl flex items-center justify-center ${s.color}`}><Icon size={20} /></span>
              <div>
                <p className="text-2xl font-extrabold text-gray-900 leading-none">{s.value}</p>
                <p className="text-xs text-gray-500 mt-1">{s.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 mb-5">
        {[{ k: "jobs", label: "Job Postings", icon: Briefcase }, { k: "apps", label: "Applicants", icon: Users }].map((t) => {
          const Icon = t.icon;
          const active = tab === t.k;
          return (
            <button key={t.k} onClick={() => setTab(t.k)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold border transition ${active ? "bg-[#db254f] text-white border-[#db254f] shadow-sm shadow-rose-200" : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"}`}>
              <Icon size={15} /> {t.label}
              {t.k === "apps" && apps.length > 0 && <span className={`ml-0.5 text-xs rounded-full px-1.5 ${active ? "bg-white/20" : "bg-gray-100 text-gray-500"}`}>{apps.length}</span>}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="py-20 text-center text-gray-400">Loading…</div>
      ) : tab === "jobs" ? (
        <JobsTab jobs={jobs} onCreate={openCreate} onEdit={openEdit} onToggle={toggleStatus} onDelete={removeJob} onViewApps={(id) => { setTab("apps"); setJobFilter(id); }} />
      ) : (
        <ApplicantsTab apps={filteredApps} jobs={jobs} jobFilter={jobFilter} setJobFilter={setJobFilter} onStatus={setAppStatus} />
      )}

      {/* Job form modal */}
      {form && (
        <JobFormModal form={form} setForm={setForm} editing={!!editingId} saving={saving} error={formError} onClose={closeForm} onSubmit={submitJob} />
      )}
    </PartnerShell>
  );
}

function JobsTab({ jobs, onCreate, onEdit, onToggle, onDelete, onViewApps }) {
  if (!jobs.length) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm py-16 text-center">
        <span className="w-14 h-14 rounded-2xl bg-rose-50 text-[#db254f] flex items-center justify-center mx-auto mb-4"><Briefcase size={26} /></span>
        <p className="font-bold text-gray-900">No job postings yet</p>
        <p className="text-sm text-gray-500 mt-1 mb-5">Post your first opening to start receiving applications.</p>
        <button onClick={onCreate} className="inline-flex items-center gap-2 rounded-full bg-[#db254f] hover:bg-[#b91d40] text-white text-sm font-semibold px-5 py-2.5 transition"><Plus size={16} /> Post a Job</button>
      </div>
    );
  }
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {jobs.map((j) => (
        <div key={j.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-bold text-gray-900 truncate">{j.title}</h3>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500 mt-1.5">
                {j.location && <span className="inline-flex items-center gap-1"><MapPin size={13} /> {j.location}</span>}
                {j.type && <span className="inline-flex items-center gap-1"><Clock size={13} /> {j.type}</span>}
                {j.workMode && <span className="inline-flex items-center gap-1"><Building2 size={13} /> {j.workMode}</span>}
                {j.salary && <span className="inline-flex items-center gap-1"><Wallet size={13} /> {j.salary}</span>}
              </div>
            </div>
            <span className={`shrink-0 text-xs px-2.5 py-1 rounded-full font-semibold border ${j.status === "Open" ? "bg-emerald-50 text-emerald-600 border-emerald-200" : "bg-gray-100 text-gray-500 border-gray-200"}`}>{j.status}</span>
          </div>

          {j.skills?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {j.skills.slice(0, 6).map((s, i) => <span key={i} className="text-[11px] bg-gray-50 border border-gray-200 text-gray-600 rounded-md px-2 py-0.5">{s}</span>)}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 mt-4 pt-4 border-t border-gray-100">
            <button onClick={() => onViewApps(j.id)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#db254f] hover:underline">
              <Users size={15} /> {j.applicationCount} applicant{j.applicationCount === 1 ? "" : "s"}
            </button>
            <div className="flex items-center gap-1.5">
              <button onClick={() => onToggle(j)} title={j.status === "Open" ? "Close role" : "Reopen role"} className="text-xs font-semibold rounded-lg border border-gray-200 hover:border-gray-300 text-gray-600 px-2.5 py-1.5 transition">{j.status === "Open" ? "Close" : "Reopen"}</button>
              <button onClick={() => onEdit(j)} title="Edit" className="w-8 h-8 rounded-lg border border-gray-200 hover:border-[#db254f]/40 hover:text-[#db254f] text-gray-500 flex items-center justify-center transition"><Pencil size={14} /></button>
              <button onClick={() => onDelete(j)} title="Delete" className="w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-500 flex items-center justify-center transition"><Trash2 size={14} /></button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function ApplicantsTab({ apps, jobs, jobFilter, setJobFilter, onStatus }) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <Layers size={15} className="text-gray-400" />
        <select value={jobFilter} onChange={(e) => setJobFilter(e.target.value)} className="rounded-lg border border-gray-200 bg-white text-sm text-gray-700 px-3 py-2 outline-none focus:border-[#db254f]">
          <option value="all">All jobs</option>
          {jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
        </select>
      </div>

      {!apps.length ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm py-16 text-center">
          <span className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-500 flex items-center justify-center mx-auto mb-4"><Users size={26} /></span>
          <p className="font-bold text-gray-900">No applicants yet</p>
          <p className="text-sm text-gray-500 mt-1">Applications to your open roles will appear here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {apps.map((a) => (
            <div key={a.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <span className="w-11 h-11 rounded-full bg-gradient-to-br from-[#db254f] to-[#e56b85] text-white font-bold flex items-center justify-center shrink-0">{a.studentName ? a.studentName.charAt(0).toUpperCase() : "S"}</span>
                  <div className="min-w-0">
                    <p className="font-bold text-gray-900">{a.studentName}</p>
                    <p className="text-xs text-gray-500">Applied for <span className="font-semibold text-gray-700">{a.jobTitle}</span> · {fmtDate(a.appliedAt)}</p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-xs text-gray-600">
                      {a.studentEmail && <a href={`mailto:${a.studentEmail}`} className="inline-flex items-center gap-1 hover:text-[#db254f]"><Mail size={12} /> {a.studentEmail}</a>}
                      {a.studentPhone && <a href={`tel:${a.studentPhone}`} className="inline-flex items-center gap-1 hover:text-[#db254f]"><Phone size={12} /> {a.studentPhone}</a>}
                      {a.resumeUrl && <a href={a.resumeUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#db254f] hover:underline"><FileText size={12} /> View resume</a>}
                    </div>
                  </div>
                </div>
                <select value={a.status} onChange={(e) => onStatus(a, e.target.value)} className={`shrink-0 text-xs font-semibold rounded-lg border px-2.5 py-1.5 outline-none cursor-pointer ${statusChip(a.status)}`}>
                  {APP_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              {a.completedCourses?.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 mt-3">
                  <GraduationCap size={14} className="text-emerald-500" />
                  {a.completedCourses.map((c, i) => <span key={i} className="text-[11px] bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-md px-2 py-0.5">{c}</span>)}
                </div>
              )}
              {a.coverNote && <p className="text-sm text-gray-600 mt-3 bg-gray-50 border border-gray-100 rounded-lg px-3 py-2">{a.coverNote}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function JobFormModal({ form, setForm, editing, saving, error, onClose, onSubmit }) {
  const upd = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const field = "w-full rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-[#db254f] px-3.5 py-2.5 text-sm text-gray-800 outline-none transition";
  const lbl = "block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1.5";
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-rose-50/60 to-transparent">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-rose-100 text-[#db254f] flex items-center justify-center"><Briefcase size={17} /></span>
            <h3 className="font-bold text-gray-900">{editing ? "Edit Job" : "Post a Job"}</h3>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 flex items-center justify-center transition"><X size={18} /></button>
        </div>

        <form onSubmit={onSubmit} className="p-5 overflow-y-auto space-y-4">
          {error && <div className="text-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{error}</div>}
          <div>
            <label className={lbl}>Job Title *</label>
            <input value={form.title} onChange={(e) => upd("title", e.target.value)} className={field} placeholder="e.g. Junior Interior Designer" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={lbl}>Type</label>
              <select value={form.type} onChange={(e) => upd("type", e.target.value)} className={field}>{JOB_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
            </div>
            <div>
              <label className={lbl}>Work Mode</label>
              <select value={form.workMode} onChange={(e) => upd("workMode", e.target.value)} className={field}>{WORK_MODES.map((t) => <option key={t}>{t}</option>)}</select>
            </div>
            <div>
              <label className={lbl}>Location</label>
              <input value={form.location} onChange={(e) => upd("location", e.target.value)} className={field} placeholder="e.g. Jaipur" />
            </div>
            <div>
              <label className={lbl}>Experience</label>
              <input value={form.experience} onChange={(e) => upd("experience", e.target.value)} className={field} placeholder="e.g. 0-2 years / Fresher" />
            </div>
            <div>
              <label className={lbl}>Salary / Stipend</label>
              <input value={form.salary} onChange={(e) => upd("salary", e.target.value)} className={field} placeholder="e.g. ₹3-5 LPA" />
            </div>
            <div>
              <label className={lbl}>Openings</label>
              <input type="number" min={1} value={form.openings} onChange={(e) => upd("openings", e.target.value)} className={field} />
            </div>
          </div>
          <div>
            <label className={lbl}>Skills <span className="text-gray-400 normal-case font-normal">(comma separated)</span></label>
            <input value={form.skills} onChange={(e) => upd("skills", e.target.value)} className={field} placeholder="AutoCAD, SketchUp, Space Planning" />
          </div>
          <div>
            <label className={lbl}>Description</label>
            <textarea value={form.description} onChange={(e) => upd("description", e.target.value)} rows={4} className={field} placeholder="Role responsibilities, requirements, perks…" />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-full border border-gray-200 hover:border-gray-300 text-gray-600 px-5 py-2.5 text-sm font-semibold transition">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-full bg-[#db254f] hover:bg-[#b91d40] text-white px-6 py-2.5 text-sm font-semibold disabled:opacity-60 transition">{saving ? "Saving…" : editing ? "Save Changes" : "Post Job"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
