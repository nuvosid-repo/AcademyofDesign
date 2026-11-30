import { NextResponse } from "next/server";
import { resolveUseMock, mockStudents, mockEnrollments, mockAssessments } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { isEnrollmentActive } from "@/lib/enrollment";
import Student from "@/models/Student";
import Enrollment from "@/models/Enrollment";
import Assessment from "@/models/Assessment";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/manage-students/:id/assessments — admin view of EXACTLY the
// assessments a student can see on their side, so the two never disagree.
// A student sees an assessment when it's Active AND either:
//   • they are individually assigned (assignedStudentIds), or
//   • it's a Whole-Course (B2C) assessment and they are actively enrolled in it.
// `via` tells the admin HOW the student has access ("assigned" vs "course").
export async function GET(request, { params }) {
  const auth = await getAuthUser(request);
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (auth.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  const useMock = await resolveUseMock();

  let student, enrollments, all;
  if (useMock) {
    student = mockStudents().find((s) => ((s._id && s._id.toString()) || s.id) === id);
    enrollments = mockEnrollments();
    all = mockAssessments();
  } else {
    [student, enrollments, all] = await Promise.all([
      Student.findById(id).select("email").lean().catch(() => null),
      Enrollment.find({}).select("studentId studentEmail courseTitle expiresAt createdAt").lean(),
      Assessment.find().select("title course audience status assignedStudentIds").lean(),
    ]);
  }
  if (!student) return NextResponse.json({ error: "Student not found" }, { status: 404 });

  const sid = String((student._id && student._id.toString()) || student.id || id);
  const email = (student.email || "").toLowerCase();

  // Active enrollments for this student (matched by id OR email, like the
  // students list), reduced to the set of course titles they can access.
  const titles = new Set(
    enrollments
      .filter((e) =>
        ((e.studentId && String(e.studentId) === sid) ||
          (e.studentEmail && email && e.studentEmail.toLowerCase() === email)) &&
        isEnrollmentActive(e)
      )
      .map((e) => e.courseTitle)
      .filter(Boolean)
  );

  const assessments = all
    .map((a) => {
      const aid = (a._id && a._id.toString()) || a.id;
      const assigned = (a.assignedStudentIds || []).map(String).includes(sid);
      const active = (a.status || "Active") !== "Inactive";
      const byCourse = a.audience !== "B2B" && !!(a.course && titles.has(a.course));
      if (!active || (!assigned && !byCourse)) return null;
      return {
        id: aid,
        title: a.title,
        course: a.course || "",
        audience: a.audience === "B2B" ? "B2B" : "B2C",
        via: assigned ? "assigned" : "course", // individually assigned vs via course
      };
    })
    .filter(Boolean);

  return NextResponse.json({ assessments });
}
