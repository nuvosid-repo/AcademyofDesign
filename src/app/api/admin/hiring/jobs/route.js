import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import HiringJob from "@/models/HiringJob";
import HiringPartner from "@/models/HiringPartner";
import JobApplication from "@/models/JobApplication";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function cleanSkills(v) {
  if (Array.isArray(v)) return v.map((s) => String(s).trim()).filter(Boolean).slice(0, 20);
  if (typeof v === "string") return v.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 20);
  return [];
}

// GET /api/admin/hiring/jobs — every job posting across all partners, with applicant counts.
export async function GET(request) {
  const auth = await getAuthUser(request);
  if (!auth || auth.role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await connectToDatabase();
    const [jobs, apps] = await Promise.all([
      HiringJob.find().sort({ createdAt: -1 }).lean(),
      JobApplication.find().select("jobId").lean(),
    ]);
    const appCount = {};
    apps.forEach((a) => { appCount[a.jobId] = (appCount[a.jobId] || 0) + 1; });
    return NextResponse.json({
      jobs: jobs.map((j) => ({
        id: j._id.toString(),
        partnerId: j.partnerId,
        companyName: j.companyName || "",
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

// POST /api/admin/hiring/jobs — admin posts a job ON BEHALF OF a selected partner.
export async function POST(request) {
  const auth = await getAuthUser(request);
  if (!auth || auth.role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await request.json().catch(() => ({}));
    const partnerId = (body.partnerId || "").trim();
    const title = (body.title || "").trim();
    if (!partnerId) return NextResponse.json({ error: "Please select a company" }, { status: 400 });
    if (!title) return NextResponse.json({ error: "Job title is required" }, { status: 400 });
    await connectToDatabase();
    const partner = await HiringPartner.findById(partnerId).select("companyName logo").lean();
    if (!partner) return NextResponse.json({ error: "Selected company not found" }, { status: 404 });
    const doc = await HiringJob.create({
      partnerId,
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
