import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { connectToDatabase } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import Enrollment from "@/models/Enrollment";
import Course from "@/models/Course";
import Student from "@/models/Student";
import Resume from "@/models/Resume";
import HiringJob from "@/models/HiringJob";
import JobApplication from "@/models/JobApplication";
import { isCourseCompleted } from "@/lib/courseProgress";
import { isResumeComplete, legacyToData } from "@/lib/resume/schema";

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

    // Resume gate — a student can only apply once they have built a complete
    // resume. If they have one, it is auto-attached (shared link) to the
    // application so the admin/partner can open it.
    const resumeDoc = await Resume.findOne({ studentId: auth.id }).lean().catch(() => null);
    const resumeData = resumeDoc ? (resumeDoc.data || legacyToData(resumeDoc, resumeDoc.discipline || "custom")) : null;
    if (!resumeDoc || !isResumeComplete(resumeData)) {
      return NextResponse.json({ error: "Build your resume before applying.", needResume: true }, { status: 403 });
    }

    const job = await HiringJob.findById(jobId).lean();
    if (!job || job.status !== "Open") return NextResponse.json({ error: "This opening is no longer available." }, { status: 404 });

    const already = await JobApplication.findOne({ jobId, studentId: auth.id }).lean();
    if (already) return NextResponse.json({ error: "You have already applied to this job.", alreadyApplied: true }, { status: 409 });

    // Ensure the resume has a shareable public link (generate one on first apply).
    let slug = resumeDoc.publicSlug;
    if (!resumeDoc.isPublic || !slug) {
      slug = slug || `${randomBytes(9).toString("hex")}`;
      await Resume.updateOne({ _id: resumeDoc._id }, { $set: { isPublic: true, publicSlug: slug } });
    }
    const resumeUrl = `/resume/${slug}`;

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
      resumeUrl,
      completedCourses,
      status: "Applied",
    });

    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Failed to apply" }, { status: 500 });
  }
}
