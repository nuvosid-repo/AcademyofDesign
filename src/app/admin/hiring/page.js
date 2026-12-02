"use client";
import { useEffect, useMemo, useState } from "react";
import {
  Building2, Users, Briefcase, Plus, Trash2, KeyRound, Power, X, Mail, Phone,
  GraduationCap, Search, Pencil, FileText,
} from "lucide-react";
import AdminShell from "@/components/portal/AdminShell";
import { useConfirm } from "@/components/portal/ConfirmDialog";
import { apiFetch } from "@/lib/api";

const APP_STATUSES = ["Applied", "Shortlisted", "Contacted", "Rejected"];
const JOB_TYPES = ["Full-time", "Part-time", "Internship", "Contract"];
const WORK_MODES = ["On-site", "Remote", "Hybrid"];
const EMPTY_JOB = { partnerId: "", title: "", type: "Full-time", workMode: "On-site", location: "", experience: "", salary: "", openings: 1, skills: "", description: "" };
const fmtDate = (d) => { try { return new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }); } catch { return "—"; } };
// Translucent colors so the status pill reads on BOTH the light and dark admin
// theme (the light bg-*-50 pastels don't adapt in dark mode).
const statusChip = (s) => ({
  Applied: "bg-blue-500/15 text-blue-600 border-blue-500/30",
  Shortlisted: "bg-amber-500/15 text-amber-600 border-amber-500/30",
  Contacted: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30",
  Rejected: "bg-rose-500/15 text-rose-600 border-rose-500/30",
}[s] || "bg-gray-500/15 text-gray-500 border-gray-500/30");

const EMPTY_PARTNER = { companyName: "", contactName: "", email: "", password: "", phone: "", website: "" };

export default function AdminHiringPage() {
  const confirmDialog = useConfirm();
  const [tab, setTab] = useState("partners");
  const [partners, setPartners] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState(null); // create-partner modal
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [reset, setReset] = useState(null); // {id, companyName}
  const [search, setSearch] = useState("");
  const [appFilter, setAppFilter] = useState("all");

  // Job posting (admin posts on behalf of a company)
  const [jobForm, setJobForm] = useState(null);
  const [jobEditingId, setJobEditingId] = useState(null);
  const [jobSaving, setJobSaving] = useState(false);
  const [jobError, setJobError] = useState("");

  const loadPartners = () => apiFetch("/api/admin/hiring/partners", { cache: "no-store" }).then((r) => r.json()).then((d) => setPartners(d.partners || [])).catch(() => setPartners([]));
  const loadJobs = () => apiFetch("/api/admin/hiring/jobs", { cache: "no-store" }).then((r) => r.json()).then((d) => setJobs(d.jobs || [])).catch(() => setJobs([]));
  const loadApps = () => apiFetch("/api/admin/hiring/applications", { cache: "no-store" }).then((r) => r.json()).then((d) => setApps(d.applications || [])).catch(() => setApps([]));

  useEffect(() => { Promise.all([loadPartners(), loadJobs(), loadApps()]).finally(() => setLoading(false)); }, []);

  const upd = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submitPartner = async (e) => {
    e.preventDefault();
    if (!form.companyName.trim() || !form.email.trim() || !form.password) { setFormError("Company, email and password are required"); return; }
    setSaving(true); setFormError("");
    try {
      const res = await apiFetch("/api/admin/hiring/partners", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await res.json();
      if (!res.ok) { setFormError(data.error || "Failed to create"); return; }
      setForm(null); loadPartners();
    } finally { setSaving(false); }
  };

  const toggleActive = async (p) => {
    const next = p.status === "Active" ? "Inactive" : "Active";
    setPartners((xs) => xs.map((x) => x.id === p.id ? { ...x, status: next } : x));
    await apiFetch(`/api/admin/hiring/partners/${p.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }) }).catch(() => {});
  };

  const removePartner = async (p) => {
    const ok = await confirmDialog({ title: "Delete partner?", text: `"${p.companyName}", its jobs and all applications will be permanently removed.` });
    if (!ok) return;
    setPartners((xs) => xs.filter((x) => x.id !== p.id));
    await apiFetch(`/api/admin/hiring/partners/${p.id}`, { method: "DELETE" }).catch(() => {});
    loadJobs(); loadApps();
  };

  const submitReset = async (e) => {
    e.preventDefault();
    if (!reset.password || reset.password.length < 6) { setReset((r) => ({ ...r, error: "Min 6 characters" })); return; }
    const res = await apiFetch(`/api/admin/hiring/partners/${reset.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: reset.password }) });
    if (res.ok) setReset(null); else setReset((r) => ({ ...r, error: "Failed" }));
  };

  const setAppStatus = async (a, status) => {
    setApps((xs) => xs.map((x) => x.id === a.id ? { ...x, status } : x));
    await apiFetch(`/api/admin/hiring/applications/${a.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) }).catch(() => {});
  };

  const removeApp = async (a) => {
    const ok = await confirmDialog({ title: "Delete application?", text: `${a.studentName}'s application will be removed.` });
    if (!ok) return;
    setApps((xs) => xs.filter((x) => x.id !== a.id));
    await apiFetch(`/api/admin/hiring/applications/${a.id}`, { method: "DELETE" }).catch(() => {});
  };

  const openJobCreate = () => {
    if (!partners.length) return;
    const activeFirst = partners.find((p) => p.status === "Active") || partners[0];
    setJobForm({ ...EMPTY_JOB, partnerId: activeFirst?.id || "" });
    setJobEditingId(null); setJobError("");
  };
  const openJobEdit = (j) => {
    setJobForm({ partnerId: j.partnerId, title: j.title, type: j.type || "Full-time", workMode: j.workMode || "On-site", location: j.location || "", experience: j.experience || "", salary: j.salary || "", openings: j.openings || 1, skills: (j.skills || []).join(", "), description: j.description || "" });
    setJobEditingId(j.id); setJobError("");
  };
  const submitJob = async (e) => {
    e.preventDefault();
    if (!jobForm.partnerId) { setJobError("Please select a company"); return; }
    if (!jobForm.title.trim()) { setJobError("Job title is required"); return; }
    setJobSaving(true); setJobError("");
    try {
      const res = jobEditingId
        ? await apiFetch(`/api/admin/hiring/jobs/${jobEditingId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(jobForm) })
        : await apiFetch("/api/admin/hiring/jobs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(jobForm) });
      const data = await res.json();
      if (!res.ok) { setJobError(data.error || "Failed to save"); return; }
      setJobForm(null); setJobEditingId(null); loadJobs(); loadPartners();
    } finally { setJobSaving(false); }
  };
  const toggleJobStatus = async (j) => {
    const next = j.status === "Open" ? "Closed" : "Open";
    setJobs((xs) => xs.map((x) => x.id === j.id ? { ...x, status: next } : x));
    await apiFetch(`/api/admin/hiring/jobs/${j.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }) }).catch(() => {});
    loadPartners();
  };
  const removeJob = async (j) => {
    const ok = await confirmDialog({ title: "Delete this job?", text: `"${j.title}" and all its applications will be removed.` });
    if (!ok) return;
    setJobs((xs) => xs.filter((x) => x.id !== j.id));
    await apiFetch(`/api/admin/hiring/jobs/${j.id}`, { method: "DELETE" }).catch(() => {});
    loadPartners(); loadApps();
  };

  const filteredPartners = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? partners.filter((p) => (p.companyName + p.email).toLowerCase().includes(q)) : partners;
  }, [partners, search]);
  const filteredApps = useMemo(() => appFilter === "all" ? apps : apps.filter((a) => a.partnerId === appFilter), [apps, appFilter]);

  const totalOpen = jobs.filter((j) => j.status === "Open").length;

  return (
    <AdminShell title="Hiring" subtitle="Manage hiring partners, job postings and student applications.">
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6">
        {[
          { label: "Partners", value: partners.length, icon: Building2, color: "text-[#db254f] bg-rose-50" },
          { label: "Open Roles", value: totalOpen, icon: Briefcase, color: "text-emerald-600 bg-emerald-50" },
          { label: "Total Jobs", value: jobs.length, icon: Briefcase, color: "text-indigo-600 bg-indigo-50" },
          { label: "Applications", value: apps.length, icon: Users, color: "text-blue-600 bg-blue-50" },
        ].map((s) => { const Icon = s.icon; return (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
            <span className={`w-11 h-11 rounded-xl flex items-center justify-center ${s.color}`}><Icon size={20} /></span>
            <div><p className="text-2xl font-extrabold text-gray-900 leading-none">{s.value}</p><p className="text-xs text-gray-500 mt-1">{s.label}</p></div>
          </div>
        ); })}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 mb-5">
        {[{ k: "partners", label: "Hiring Partners", icon: Building2 }, { k: "jobs", label: "Job Postings", icon: Briefcase }, { k: "apps", label: "Applications", icon: Users }].map((t) => {
          const Icon = t.icon; const active = tab === t.k;
          return (
            <button key={t.k} onClick={() => setTab(t.k)} className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold border transition ${active ? "bg-[#db254f] text-white border-[#db254f] shadow-sm shadow-rose-200" : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"}`}>
              <Icon size={15} /> {t.label}
            </button>
          );
        })}
        {tab === "partners" && (
          <button onClick={() => { setForm({ ...EMPTY_PARTNER }); setFormError(""); }} className="ml-auto inline-flex items-center gap-2 rounded-full bg-[#db254f] hover:bg-[#b91d40] text-white text-sm font-semibold px-5 py-2 shadow-sm shadow-rose-200 transition">
            <Plus size={16} /> Add Partner
          </button>
        )}
        {tab === "jobs" && (
          <button onClick={openJobCreate} disabled={!partners.length} title={!partners.length ? "Add a hiring partner first" : ""} className="ml-auto inline-flex items-center gap-2 rounded-full bg-[#db254f] hover:bg-[#b91d40] text-white text-sm font-semibold px-5 py-2 shadow-sm shadow-rose-200 disabled:opacity-50 disabled:cursor-not-allowed transition">
            <Plus size={16} /> Post a Job
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-20 text-center text-gray-400">Loading…</div>
      ) : tab === "partners" ? (
        <PartnersTable partners={filteredPartners} search={search} setSearch={setSearch} onToggle={toggleActive} onReset={(p) => setReset({ id: p.id, companyName: p.companyName, password: "" })} onDelete={removePartner} onAdd={() => { setForm({ ...EMPTY_PARTNER }); setFormError(""); }} />
      ) : tab === "jobs" ? (
        <JobsTable jobs={jobs} onPost={openJobCreate} canPost={!!partners.length} onEdit={openJobEdit} onToggle={toggleJobStatus} onDelete={removeJob} />
      ) : (
        <ApplicationsList apps={filteredApps} partners={partners} appFilter={appFilter} setAppFilter={setAppFilter} onStatus={setAppStatus} onDelete={removeApp} />
      )}

      {/* Create partner modal */}
      {form && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setForm(null)}>
          <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-rose-50/60 to-transparent">
              <div className="flex items-center gap-3 min-w-0"><span className="w-10 h-10 rounded-xl bg-rose-100 text-[#db254f] flex items-center justify-center shrink-0"><Building2 size={18} /></span><h3 className="font-bold text-gray-900 truncate" style={{ fontSize: "1.0625rem", lineHeight: 1.15, letterSpacing: "0.02em" }}>Add Hiring Partner</h3></div>
              <button onClick={() => setForm(null)} className="w-8 h-8 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 flex items-center justify-center transition"><X size={18} /></button>
            </div>
            <form onSubmit={submitPartner} className="p-5 space-y-4">
              {formError && <div className="text-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{formError}</div>}
              {[
                { k: "companyName", label: "Company Name *", ph: "e.g. Studio Lumen Interiors" },
                { k: "contactName", label: "Contact Person", ph: "HR / recruiter name" },
                { k: "email", label: "Login Email *", ph: "hr@company.com", type: "email" },
                { k: "password", label: "Password *", ph: "Min 6 characters", type: "text" },
                { k: "phone", label: "Phone", ph: "Optional" },
                { k: "website", label: "Website", ph: "https://" },
              ].map((f) => (
                <div key={f.k}>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1.5">{f.label}</label>
                  <input type={f.type || "text"} value={form[f.k]} onChange={(e) => upd(f.k, e.target.value)} placeholder={f.ph} className="w-full rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-[#db254f] px-3.5 py-2.5 text-sm text-gray-800 outline-none transition" />
                </div>
              ))}
              <p className="text-xs text-gray-400">Share these credentials with the company. They sign in at <b>/partner/login</b> to post jobs.</p>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button type="button" onClick={() => setForm(null)} className="rounded-full border border-gray-200 hover:border-gray-300 text-gray-600 px-5 py-2.5 text-sm font-semibold transition">Cancel</button>
                <button type="submit" disabled={saving} className="rounded-full bg-[#db254f] hover:bg-[#b91d40] text-white px-6 py-2.5 text-sm font-semibold disabled:opacity-60 transition">{saving ? "Creating…" : "Create Login"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset password modal */}
      {reset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setReset(null)}>
          <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-gray-100">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0"><KeyRound size={18} /></span>
                <h3 className="font-bold text-gray-900 truncate" style={{ fontSize: "1.0625rem", lineHeight: 1.15, letterSpacing: "0.02em" }}>Reset Password</h3>
              </div>
              <button onClick={() => setReset(null)} className="w-8 h-8 rounded-lg text-gray-400 hover:bg-gray-100 flex items-center justify-center transition shrink-0"><X size={18} /></button>
            </div>
            <form onSubmit={submitReset} className="p-5 space-y-4">
              <p className="text-sm text-gray-500 leading-relaxed">New password for <b className="text-gray-800">{reset.companyName}</b>. They’ll be logged out of other sessions.</p>
              {reset.error && <div className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{reset.error}</div>}
              <input type="text" autoFocus value={reset.password} onChange={(e) => setReset((r) => ({ ...r, password: e.target.value, error: "" }))} placeholder="Enter a new password (min 6 characters)" className="w-full rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-[#db254f] px-3.5 py-2.5 text-sm outline-none transition" />
              <div className="flex items-center gap-2.5 pt-0.5">
                <button type="button" onClick={() => setReset(null)} className="flex-1 rounded-full border border-gray-200 text-gray-600 hover:bg-gray-50 py-2.5 text-sm font-semibold transition">Cancel</button>
                <button type="submit" className="flex-1 rounded-full bg-[#db254f] hover:bg-[#b91d40] text-white py-2.5 text-sm font-semibold shadow-md shadow-rose-500/25 transition">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Post / edit job modal */}
      {jobForm && (
        <JobFormModal form={jobForm} setForm={setJobForm} partners={partners} editing={!!jobEditingId} saving={jobSaving} error={jobError} onClose={() => { setJobForm(null); setJobEditingId(null); }} onSubmit={submitJob} />
      )}
    </AdminShell>
  );
}

function PartnersTable({ partners, search, setSearch, onToggle, onReset, onDelete, onAdd }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h3 className="font-bold text-gray-900">Hiring Partners</h3>
        <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-full px-3.5 py-2 w-full sm:w-64">
          <Search size={15} className="text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search company…" className="bg-transparent text-sm outline-none w-full" />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-gray-500 text-left bg-gray-50">
            <tr>
              {["Company", "Login Email", "Jobs", "Applicants", "Status", "Added On", "Action"].map((h, i, a) => (
                <th key={h} className={`py-3 px-4 font-semibold ${i === 0 ? "rounded-l-lg" : ""} ${i === a.length - 1 ? "rounded-r-lg" : ""}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {!partners.length ? (
              <tr><td colSpan={7} className="py-12 text-center text-gray-400">No partners yet. <button onClick={onAdd} className="text-[#db254f] font-semibold hover:underline">Add one</button>.</td></tr>
            ) : partners.map((p) => (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#db254f] to-[#e56b85] text-white text-xs font-bold flex items-center justify-center shrink-0">{p.companyName.charAt(0).toUpperCase()}</span>
                    <div className="min-w-0"><p className="font-semibold text-gray-800 truncate">{p.companyName}</p>{p.contactName && <p className="text-xs text-gray-400 truncate">{p.contactName}</p>}</div>
                  </div>
                </td>
                <td className="py-3 px-4 text-gray-600">{p.email}</td>
                <td className="py-3 px-4 text-gray-600">{p.openJobCount}/{p.jobCount}</td>
                <td className="py-3 px-4 text-gray-600">{p.applicationCount}</td>
                <td className="py-3 px-4"><span className={`text-xs px-2.5 py-1 rounded-md font-medium ${p.status === "Active" ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>{p.status}</span></td>
                <td className="py-3 px-4 text-gray-500">{fmtDate(p.createdAt)}</td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => onToggle(p)} title={p.status === "Active" ? "Deactivate" : "Activate"} className={`w-8 h-8 rounded-lg border flex items-center justify-center transition ${p.status === "Active" ? "border-gray-200 text-gray-500 hover:text-amber-600 hover:border-amber-200" : "border-emerald-200 text-emerald-600 bg-emerald-50"}`}><Power size={14} /></button>
                    <button onClick={() => onReset(p)} title="Reset password" className="w-8 h-8 rounded-lg border border-gray-200 hover:border-amber-200 hover:text-amber-600 text-gray-500 flex items-center justify-center transition"><KeyRound size={14} /></button>
                    <button onClick={() => onDelete(p)} title="Delete" className="w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-500 flex items-center justify-center transition"><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-gray-500 mt-4">Showing {partners.length} {partners.length === 1 ? "partner" : "partners"}</p>
    </div>
  );
}

function JobsTable({ jobs, onPost, canPost, onEdit, onToggle, onDelete }) {
  if (!jobs.length) return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm py-16 text-center">
      <span className="w-14 h-14 rounded-2xl bg-rose-50 text-[#db254f] flex items-center justify-center mx-auto mb-4"><Briefcase size={26} /></span>
      <p className="font-bold text-gray-900">No job postings yet</p>
      <p className="text-sm text-gray-500 mt-1 mb-5">{canPost ? "Post an opening for one of your hiring partners." : "Add a hiring partner first, then post a job."}</p>
      {canPost && <button onClick={onPost} className="inline-flex items-center gap-2 rounded-full bg-[#db254f] hover:bg-[#b91d40] text-white text-sm font-semibold px-5 py-2.5 transition"><Plus size={16} /> Post a Job</button>}
    </div>
  );
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
      <h3 className="font-bold text-gray-900 mb-4">All Job Postings</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-gray-500 text-left bg-gray-50">
            <tr>{["Role", "Company", "Type", "Location", "Applicants", "Status", "Posted", "Action"].map((h, i, a) => <th key={h} className={`py-3 px-4 font-semibold ${i === 0 ? "rounded-l-lg" : ""} ${i === a.length - 1 ? "rounded-r-lg" : ""}`}>{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {jobs.map((j) => (
              <tr key={j.id} className="hover:bg-gray-50">
                <td className="py-3 px-4 font-semibold text-gray-800">{j.title}</td>
                <td className="py-3 px-4 text-gray-600">{j.companyName}</td>
                <td className="py-3 px-4 text-gray-600">{j.type}{j.workMode ? ` · ${j.workMode}` : ""}</td>
                <td className="py-3 px-4 text-gray-600">{j.location || "—"}</td>
                <td className="py-3 px-4 text-gray-600">{j.applicationCount}</td>
                <td className="py-3 px-4"><span className={`text-xs px-2.5 py-1 rounded-md font-medium ${j.status === "Open" ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>{j.status}</span></td>
                <td className="py-3 px-4 text-gray-500">{fmtDate(j.createdAt)}</td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => onToggle(j)} title={j.status === "Open" ? "Close role" : "Reopen role"} className="text-xs font-semibold rounded-lg border border-gray-200 hover:border-gray-300 text-gray-600 px-2.5 py-1.5 transition">{j.status === "Open" ? "Close" : "Reopen"}</button>
                    <button onClick={() => onEdit(j)} title="Edit" className="w-8 h-8 rounded-lg border border-gray-200 hover:border-[#db254f]/40 hover:text-[#db254f] text-gray-500 flex items-center justify-center transition"><Pencil size={14} /></button>
                    <button onClick={() => onDelete(j)} title="Delete" className="w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-500 flex items-center justify-center transition"><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function JobFormModal({ form, setForm, partners, editing, saving, error, onClose, onSubmit }) {
  const upd = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const field = "w-full rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-[#db254f] px-3.5 py-2.5 text-sm text-gray-800 outline-none transition";
  const lbl = "block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1.5";
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-rose-50/60 to-transparent">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-rose-100 text-[#db254f] flex items-center justify-center shrink-0"><Briefcase size={18} /></span>
            <h3 className="font-bold text-gray-900 truncate" style={{ fontSize: "1.0625rem", lineHeight: 1.15, letterSpacing: "0.02em" }}>{editing ? "Edit Job" : "Post a Job"}</h3>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 flex items-center justify-center transition"><X size={18} /></button>
        </div>
        <form onSubmit={onSubmit} className="p-5 overflow-y-auto space-y-4">
          {error && <div className="text-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{error}</div>}
          <div>
            <label className={lbl}>Company *</label>
            <select value={form.partnerId} onChange={(e) => upd("partnerId", e.target.value)} disabled={editing} className={`${field} ${editing ? "opacity-60 cursor-not-allowed" : ""}`}>
              <option value="">Select a hiring partner…</option>
              {partners.map((p) => <option key={p.id} value={p.id}>{p.companyName}{p.status !== "Active" ? " (Inactive)" : ""}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Job Title *</label>
            <input value={form.title} onChange={(e) => upd("title", e.target.value)} className={field} placeholder="e.g. Junior Interior Designer" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className={lbl}>Type</label><select value={form.type} onChange={(e) => upd("type", e.target.value)} className={field}>{JOB_TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
            <div><label className={lbl}>Work Mode</label><select value={form.workMode} onChange={(e) => upd("workMode", e.target.value)} className={field}>{WORK_MODES.map((t) => <option key={t}>{t}</option>)}</select></div>
            <div><label className={lbl}>Location</label><input value={form.location} onChange={(e) => upd("location", e.target.value)} className={field} placeholder="e.g. Jaipur" /></div>
            <div><label className={lbl}>Experience</label><input value={form.experience} onChange={(e) => upd("experience", e.target.value)} className={field} placeholder="e.g. 0-2 years / Fresher" /></div>
            <div><label className={lbl}>Salary / Stipend</label><input value={form.salary} onChange={(e) => upd("salary", e.target.value)} className={field} placeholder="e.g. ₹3-5 LPA" /></div>
            <div><label className={lbl}>Openings</label><input type="number" min={1} value={form.openings} onChange={(e) => upd("openings", e.target.value)} className={field} /></div>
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

function ApplicationsList({ apps, partners, appFilter, setAppFilter, onStatus, onDelete }) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <select value={appFilter} onChange={(e) => setAppFilter(e.target.value)} className="rounded-lg border border-gray-200 bg-white text-sm text-gray-700 px-3 py-2 outline-none focus:border-[#db254f]">
          <option value="all">All companies</option>
          {partners.map((p) => <option key={p.id} value={p.id}>{p.companyName}</option>)}
        </select>
      </div>
      {!apps.length ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm py-16 text-center text-gray-400">No applications yet.</div>
      ) : (
        <div className="space-y-3">
          {apps.map((a) => (
            <div key={a.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <span className="w-11 h-11 rounded-full bg-gradient-to-br from-[#db254f] to-[#e56b85] text-white font-bold flex items-center justify-center shrink-0">{a.studentName ? a.studentName.charAt(0).toUpperCase() : "S"}</span>
                  <div className="min-w-0">
                    <p className="font-bold text-gray-900">{a.studentName}</p>
                    <p className="text-xs text-gray-500">Applied for <span className="font-semibold text-gray-700">{a.jobTitle}</span> at <span className="font-semibold text-gray-700">{a.companyName}</span> · {fmtDate(a.appliedAt)}</p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-xs text-gray-600">
                      {a.studentEmail && <a href={`mailto:${a.studentEmail}`} className="inline-flex items-center gap-1 hover:text-[#db254f]"><Mail size={12} /> {a.studentEmail}</a>}
                      {a.studentPhone && <a href={`tel:${a.studentPhone}`} className="inline-flex items-center gap-1 hover:text-[#db254f]"><Phone size={12} /> {a.studentPhone}</a>}
                      {a.resumeUrl && <a href={a.resumeUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#db254f] hover:underline"><FileText size={12} /> View resume</a>}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select value={a.status} onChange={(e) => onStatus(a, e.target.value)} className={`text-xs font-semibold rounded-lg border px-2.5 py-1.5 outline-none cursor-pointer ${statusChip(a.status)}`}>
                    {APP_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <button onClick={() => onDelete(a)} title="Delete" className="w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-500 flex items-center justify-center transition"><Trash2 size={14} /></button>
                </div>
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
