import mongoose from "mongoose";

// One student applying to one job opening. Admin sees ALL applications and reaches
// out to students; the partner sees applications to their own jobs.
const JobApplicationSchema = new mongoose.Schema({
  jobId: { type: String, required: true, index: true },
  partnerId: { type: String, default: "", index: true },
  jobTitle: { type: String, default: "" },        // snapshot
  companyName: { type: String, default: "" },     // snapshot
  studentId: { type: String, required: true, index: true },
  studentName: { type: String, default: "" },
  studentEmail: { type: String, default: "" },
  studentPhone: { type: String, default: "" },
  coverNote: { type: String, default: "" },
  resumeUrl: { type: String, default: "" },
  // Snapshot of courses the student had completed at apply time — proof shown to
  // the admin/partner.
  completedCourses: { type: [String], default: [] },
  // Applied → Shortlisted → Contacted / Rejected (admin-controlled hiring funnel).
  status: { type: String, enum: ["Applied", "Shortlisted", "Contacted", "Rejected"], default: "Applied" },
  adminNote: { type: String, default: "" },
  appliedAt: { type: Date, default: Date.now },
});

if (mongoose.models.JobApplication) delete mongoose.models.JobApplication;
export default mongoose.model("JobApplication", JobApplicationSchema);
