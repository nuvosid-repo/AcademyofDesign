import mongoose from "mongoose";

// A job opening posted by a hiring partner. Students who have completed a course
// (certificate-eligible) can see Open jobs and apply.
const HiringJobSchema = new mongoose.Schema({
  partnerId: { type: String, required: true, index: true },
  companyName: { type: String, default: "", trim: true }, // snapshot for fast listing
  companyLogo: { type: String, default: "" },
  title: { type: String, required: [true, "Job title is required"], trim: true },
  location: { type: String, default: "", trim: true },
  type: { type: String, default: "Full-time", trim: true },      // Full-time / Part-time / Internship / Contract
  workMode: { type: String, default: "On-site", trim: true },     // On-site / Remote / Hybrid
  experience: { type: String, default: "", trim: true },          // e.g. "0-2 years", "Fresher"
  salary: { type: String, default: "", trim: true },              // e.g. "₹4-6 LPA"
  description: { type: String, default: "", trim: true },
  skills: { type: [String], default: [] },
  openings: { type: Number, default: 1 },
  status: { type: String, enum: ["Open", "Closed"], default: "Open" },
  createdAt: { type: Date, default: Date.now },
});

if (mongoose.models.HiringJob) delete mongoose.models.HiringJob;
export default mongoose.model("HiringJob", HiringJobSchema);
