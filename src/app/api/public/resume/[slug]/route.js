import { NextResponse } from "next/server";
import { resolveUseMock, mockResumes } from "@/lib/db";
import { legacyToData } from "@/lib/resume/schema";
import Resume from "@/models/Resume";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/public/resume/:slug — public, read-only view of a shared resume.
// Only resumes the student has shared (isPublic + publicSlug) are returned.
// Used by the public resume page that hiring applications link to.
export async function GET(request, { params }) {
  const { slug } = await params;
  if (!slug) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const useMock = await resolveUseMock();
  const doc = useMock
    ? mockResumes().find((r) => r.publicSlug === slug && r.isPublic)
    : await Resume.findOne({ publicSlug: slug, isPublic: true }).lean().catch(() => null);
  if (!doc) return NextResponse.json({ error: "This resume link is not available." }, { status: 404 });

  const data = doc.data || legacyToData(doc, doc.discipline || "custom");
  return NextResponse.json({
    resume: { data, name: data?.basics?.name || doc.studentName || "Resume" },
  });
}
