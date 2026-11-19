import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import Enrollment from "@/models/Enrollment";
import Course from "@/models/Course";
import HiringJob from "@/models/HiringJob";
import JobApplication from "@/models/JobApplication";
import { isCourseCompleted } from "@/lib/courseProgress";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/student/hiring — the student's hiring hub.
// Gated: Open jobs are only returned once the student has COMPLETED at least one
// course (certificate-eligible). Always returns eligibility + completed courses
// so the page can show the locked state.
export async function GET(request) {
  const auth = await getAuthUser(request);
  if (!auth || auth.role !== "student") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await connectToDatabase();
    const enrollments = await Enrollment.find({ studentId: auth.id }).lean();
    const courseIds = [...new Set(enrollments.map((e) => e.courseId).filter(Boolean))];
    // Pull the enrolled courses' structure to measure completion.
    const courses = courseIds.length
      ? await Course.find({ _id: { $in: courseIds } }).select("title classes videos").lean()
      : [];
    const courseById = {};
    courses.forEach((c) => { courseById[c._id.toString()] = c; });

    // Completed course titles (certificate-eligible).
    const completedCourses = [];
    for (const e of enrollments) {
      const c = courseById[e.courseId];
      if (c && isCourseCompleted(e, c)) completedCourses.push(c.title);
    }
    const eligible = completedCourses.length > 0;

    // The student's existing applications (always returned).
    const myApps = await JobApplication.find({ studentId: auth.id }).sort({ appliedAt: -1 }).lean();
    const appliedJobIds = new Set(myApps.map((a) => a.jobId));

    // Open jobs are only surfaced to eligible students.
    let jobs = [];
    if (eligible) {
      const open = await HiringJob.find({ status: "Open" }).sort({ createdAt: -1 }).lean();
      jobs = open.map((j) => ({
        id: j._id.toString(),
        companyName: j.companyName || "",
        companyLogo: j.companyLogo || "",
        title: j.title,
        location: j.location || "",
        type: j.type || "",
        workMode: j.workMode || "",
        experience: j.experience || "",
        salary: j.salary || "",
        description: j.description || "",
        skills: j.skills || [],
        createdAt: j.createdAt,
        applied: appliedJobIds.has(j._id.toString()),
      }));
    }

    return NextResponse.json({
      eligible,
      completedCourses,
      jobs,
      myApplications: myApps.map((a) => ({
        id: a._id.toString(),
        jobId: a.jobId,
        jobTitle: a.jobTitle || "",
        companyName: a.companyName || "",
        status: a.status || "Applied",
        appliedAt: a.appliedAt,
      })),
    });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Failed to load hiring" }, { status: 500 });
  }
}
