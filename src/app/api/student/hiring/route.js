import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import Enrollment from "@/models/Enrollment";
import Course from "@/models/Course";
import HiringJob from "@/models/HiringJob";
import JobApplication from "@/models/JobApplication";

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

    // Enrollments + the student's applications are independent — run in parallel.
    const [enrollments, myApps] = await Promise.all([
      Enrollment.find({ studentId: auth.id }).lean(),
      JobApplication.find({ studentId: auth.id }).sort({ appliedAt: -1 }).lean(),
    ]);

    // Resolve enrolled course ids to ObjectIds (skip orphan/invalid ids).
    const objIds = [...new Set(enrollments.map((e) => e.courseId).filter(Boolean))]
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    // Compute each course's non-quiz video count IN THE DATABASE, so we never
    // ship the heavy classes/videos arrays over the wire (big perf win).
    const courseAgg = objIds.length
      ? await Course.aggregate([
          { $match: { _id: { $in: objIds } } },
          { $project: {
              title: 1,
              videoCount: {
                $let: {
                  vars: {
                    classes: {
                      $cond: [
                        { $gt: [{ $size: { $ifNull: ["$classes", []] } }, 0] },
                        "$classes",
                        [{ type: "class", videos: { $ifNull: ["$videos", []] } }],
                      ],
                    },
                  },
                  in: {
                    $reduce: {
                      input: "$$classes",
                      initialValue: 0,
                      in: { $add: ["$$value", { $cond: [{ $eq: ["$$this.type", "quiz"] }, 0, { $size: { $ifNull: ["$$this.videos", []] } }] }] },
                    },
                  },
                },
              },
          } },
        ])
      : [];
    const courseById = {};
    courseAgg.forEach((c) => { courseById[c._id.toString()] = c; });

    // Completed course titles (certificate-eligible): watched >= all videos.
    const completedCourses = [];
    for (const e of enrollments) {
      const c = courseById[e.courseId];
      const done = Array.isArray(e.completedVideos) ? e.completedVideos.length : 0;
      if (c && c.videoCount > 0 && done >= c.videoCount) completedCourses.push(c.title);
    }

    const eligible = completedCourses.length > 0;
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
