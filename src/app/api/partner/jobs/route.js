import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import HiringPartner from "@/models/HiringPartner";
import HiringJob from "@/models/HiringJob";
import JobApplication from "@/models/JobApplication";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function cleanSkills(v) {
  if (Array.isArray(v)) return v.map((s) => String(s).trim()).filter(Boolean).slice(0, 20);
  if (typeof v === "string") return v.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 20);
  return [];
}

// GET /api/partner/jobs — the signed-in partner's own job postings + applicant counts.
export async function GET(request) {
  const auth = await getAuthUser(request);
  if (!auth || auth.role !== "partner") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await connectToDatabase();
    const [jobs, apps] = await Promise.all([
      HiringJob.find({ partnerId: auth.id }).sort({ createdAt: -1 }).lean(),
      JobApplication.find({ partnerId: auth.id }).select("jobId").lean(),
    ]);
    const appCount = {};
    apps.forEach((a) => { appCount[a.jobId] = (appCount[a.jobId] || 0) + 1; });
    return NextResponse.json({
      jobs: jobs.map((j) => ({
        id: j._id.toString(),
        title: j.title,
        location: j.location || "",
        type: j.type || "",
        workMode: j.workMode || "",
        experience: j.experience || "",
        salary: j.salary || "",
        description: j.description || "",
        skills: j.skills || [],
        openings: j.openings || 1,
        status: j.status || "Open",
        createdAt: j.createdAt,
        applicationCount: appCount[j._id.toString()] || 0,
      })),
    });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Failed to load jobs" }, { status: 500 });
  }
}

// POST /api/partner/jobs — create a new job opening.
export async function POST(request) {
  const auth = await getAuthUser(request);
  if (!auth || auth.role !== "partner") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await request.json().catch(() => ({}));
    const title = (body.title || "").trim();
    if (!title) return NextResponse.json({ error: "Job title is required" }, { status: 400 });
    await connectToDatabase();
    const partner = await HiringPartner.findById(auth.id).select("companyName logo status").lean();
    if (!partner || partner.status !== "Active") return NextResponse.json({ error: "Account not active" }, { status: 403 });
    const doc = await HiringJob.create({
      partnerId: auth.id,
      companyName: partner.companyName || "",
      companyLogo: partner.logo || "",
      title,
      location: (body.location || "").trim(),
      type: (body.type || "Full-time").trim(),
      workMode: (body.workMode || "On-site").trim(),
      experience: (body.experience || "").trim(),
      salary: (body.salary || "").trim(),
      description: (body.description || "").trim(),
      skills: cleanSkills(body.skills),
      openings: Math.max(1, parseInt(body.openings, 10) || 1),
      status: body.status === "Closed" ? "Closed" : "Open",
    });
    return NextResponse.json({ success: true, id: doc._id.toString() });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Failed to create job" }, { status: 500 });
  }
}
