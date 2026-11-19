import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import JobApplication from "@/models/JobApplication";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/admin/hiring/applications — every application across all partners/jobs.
// Supports ?jobId= and ?partnerId= filters.
export async function GET(request) {
  const auth = await getAuthUser(request);
  if (!auth || auth.role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await connectToDatabase();
    const { searchParams } = new URL(request.url);
    const q = {};
    if (searchParams.get("jobId")) q.jobId = searchParams.get("jobId");
    if (searchParams.get("partnerId")) q.partnerId = searchParams.get("partnerId");
    const apps = await JobApplication.find(q).sort({ appliedAt: -1 }).lean();
    return NextResponse.json({
      applications: apps.map((a) => ({
        id: a._id.toString(),
        jobId: a.jobId,
        partnerId: a.partnerId,
        jobTitle: a.jobTitle || "",
        companyName: a.companyName || "",
        studentId: a.studentId,
        studentName: a.studentName || "",
        studentEmail: a.studentEmail || "",
        studentPhone: a.studentPhone || "",
        coverNote: a.coverNote || "",
        resumeUrl: a.resumeUrl || "",
        completedCourses: a.completedCourses || [],
        status: a.status || "Applied",
        adminNote: a.adminNote || "",
        appliedAt: a.appliedAt,
      })),
    });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Failed to load applications" }, { status: 500 });
  }
}
