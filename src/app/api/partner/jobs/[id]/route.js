import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import HiringJob from "@/models/HiringJob";
import JobApplication from "@/models/JobApplication";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function cleanSkills(v) {
  if (Array.isArray(v)) return v.map((s) => String(s).trim()).filter(Boolean).slice(0, 20);
  if (typeof v === "string") return v.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 20);
  return undefined;
}

// PATCH /api/partner/jobs/[id] — edit a job or toggle Open/Closed. Ownership-scoped.
export async function PATCH(request, { params }) {
  const auth = await getAuthUser(request);
  if (!auth || auth.role !== "partner") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    await connectToDatabase();
    const job = await HiringJob.findOne({ _id: id, partnerId: auth.id });
    if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });
    const set = {};
    ["title", "location", "type", "workMode", "experience", "salary", "description"].forEach((k) => {
      if (typeof body[k] === "string") set[k] = body[k].trim();
    });
    if (body.status === "Open" || body.status === "Closed") set.status = body.status;
    if (body.openings != null) set.openings = Math.max(1, parseInt(body.openings, 10) || 1);
    const skills = cleanSkills(body.skills);
    if (skills) set.skills = skills;
    await HiringJob.updateOne({ _id: id, partnerId: auth.id }, { $set: set }, { strict: false });
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Failed to update job" }, { status: 500 });
  }
}

// DELETE /api/partner/jobs/[id] — delete a job and its applications. Ownership-scoped.
export async function DELETE(request, { params }) {
  const auth = await getAuthUser(request);
  if (!auth || auth.role !== "partner") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { id } = await params;
    await connectToDatabase();
    const res = await HiringJob.deleteOne({ _id: id, partnerId: auth.id });
    if (res.deletedCount) await JobApplication.deleteMany({ jobId: id });
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Failed to delete job" }, { status: 500 });
  }
}
