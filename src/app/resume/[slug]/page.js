"use client";
import { use, useEffect, useState } from "react";
import { FileText } from "lucide-react";
import ResumePaper from "@/components/resume/ResumePaper";

// Public, read-only resume view — the link hiring applications carry, so the
// admin/partner (and anyone with the link) can open a candidate's resume.
export default function PublicResumePage({ params }) {
  const { slug } = use(params);
  const [resume, setResume] = useState(null);
  const [state, setState] = useState("loading"); // loading | ready | error

  useEffect(() => {
    fetch(`/api/public/resume/${slug}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.resume) { setResume(d.resume); setState("ready"); }
        else setState("error");
      })
      .catch(() => setState("error"));
  }, [slug]);

  return (
    <div style={{ minHeight: "100vh", background: "#eef0f3", padding: "24px 16px" }}>
      {state === "loading" && (
        <p style={{ textAlign: "center", color: "#64748b", marginTop: 48 }}>Loading resume…</p>
      )}
      {state === "error" && (
        <div style={{ maxWidth: 440, margin: "64px auto", textAlign: "center", color: "#475569" }}>
          <div style={{ width: 56, height: 56, borderRadius: 16, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px", boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
            <FileText size={26} color="#db254f" />
          </div>
          <h1 style={{ fontSize: 18, fontWeight: 700, color: "#0f172a", marginBottom: 6 }}>Resume not available</h1>
          <p style={{ fontSize: 14 }}>This resume link is invalid or the candidate has not shared it.</p>
        </div>
      )}
      {state === "ready" && resume && (
        <div style={{ maxWidth: 820, margin: "0 auto", display: "flex", justifyContent: "center" }}>
          <ResumePaper data={resume.data} />
        </div>
      )}
    </div>
  );
}
