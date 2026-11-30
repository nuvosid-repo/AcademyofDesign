import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import JobApplication from "@/models/JobApplication";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/partner/applications — applications to the signed-in partner's jobs.
// Optional ?jobId= filter (must belong to this partner).
export async function GET(request) {
  const auth = await getAuthUser(request);
  if (!auth || auth.role !== "partner") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await connectToDatabase();
    const { searchParams } = new URL(request.url);
    const q = { partnerId: auth.id };
    if (searchParams.get("jobId")) q.jobId = searchParams.get("jobId");
    const apps = await JobApplication.find(q).sort({ appliedAt: -1 }).lean();
    return NextResponse.json({
      applications: apps.map((a) => ({
        id: a._id.toString(),
        jobId: a.jobId,
        jobTitle: a.jobTitle || "",
        studentName: a.studentName || "",
        studentEmail: a.studentEmail || "",
        studentPhone: a.studentPhone || "",
        coverNote: a.coverNote || "",
        resumeUrl: a.resumeUrl || "",
        completedCourses: a.completedCourses || [],
        status: a.status || "Applied",
        appliedAt: a.appliedAt,
      })),
    });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Failed to load applications" }, { status: 500 });
  }
}
