import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import Enrollment from "@/models/Enrollment";
import Course from "@/models/Course";
import Student from "@/models/Student";
import HiringJob from "@/models/HiringJob";
import JobApplication from "@/models/JobApplication";
import { isCourseCompleted } from "@/lib/courseProgress";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/student/hiring/apply { jobId, phone, coverNote }
export async function POST(request) {
  const auth = await getAuthUser(request);
  if (!auth || auth.role !== "student") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await request.json().catch(() => ({}));
    const jobId = (body.jobId || "").trim();
    if (!jobId) return NextResponse.json({ error: "Job is required" }, { status: 400 });

    await connectToDatabase();

    // Re-check eligibility server-side (never trust the client).
    const enrollments = await Enrollment.find({ studentId: auth.id }).lean();
    const courseIds = [...new Set(enrollments.map((e) => e.courseId).filter(Boolean))];
    const courses = courseIds.length
      ? await Course.find({ _id: { $in: courseIds } }).select("title classes videos").lean()
      : [];
    const courseById = {};
    courses.forEach((c) => { courseById[c._id.toString()] = c; });
    const completedCourses = [];
    for (const e of enrollments) {
      const c = courseById[e.courseId];
      if (c && isCourseCompleted(e, c)) completedCourses.push(c.title);
    }
    if (!completedCourses.length) {
      return NextResponse.json({ error: "Complete a course to unlock job applications." }, { status: 403 });
    }

    const job = await HiringJob.findById(jobId).lean();
    if (!job || job.status !== "Open") return NextResponse.json({ error: "This opening is no longer available." }, { status: 404 });

    const already = await JobApplication.findOne({ jobId, studentId: auth.id }).lean();
    if (already) return NextResponse.json({ error: "You have already applied to this job.", alreadyApplied: true }, { status: 409 });

    const me = await Student.findById(auth.id).select("name email phone mobile contactNo").lean().catch(() => null);
    const phone = (body.phone || me?.phone || me?.mobile || me?.contactNo || "").toString().trim();

    await JobApplication.create({
      jobId,
      partnerId: job.partnerId,
      jobTitle: job.title,
      companyName: job.companyName || "",
      studentId: auth.id,
      studentName: me?.name || auth.name || "Student",
      studentEmail: me?.email || "",
      studentPhone: phone,
      coverNote: (body.coverNote || "").toString().trim().slice(0, 1500),
      completedCourses,
      status: "Applied",
    });

    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Failed to apply" }, { status: 500 });
  }
}
