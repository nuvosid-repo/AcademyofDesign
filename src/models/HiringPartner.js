import mongoose from "mongoose";

// A hiring partner = a company account created by an admin. The partner signs in
// to the partner portal (/partner) with this email + password and posts job
// openings. Role for auth purposes is "partner".
const HiringPartnerSchema = new mongoose.Schema({
  companyName: { type: String, required: [true, "Company name is required"], trim: true },
  contactName: { type: String, default: "", trim: true }, // HR / contact person
  email: { type: String, required: [true, "Email is required"], unique: true, lowercase: true, trim: true },
  password: { type: String, required: [true, "Password is required"] },
  phone: { type: String, default: "", trim: true },
  website: { type: String, default: "", trim: true },
  logo: { type: String, default: "" }, // Cloudinary URL (optional)
  about: { type: String, default: "", trim: true },
  status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
  sessionId: { type: String, default: "" }, // current single active session (set on login)
  createdAt: { type: Date, default: Date.now },
});

// Force a fresh schema on hot-reload so newly added fields aren't silently
// stripped by a stale compiled model.
if (mongoose.models.HiringPartner) delete mongoose.models.HiringPartner;
export default mongoose.model("HiringPartner", HiringPartnerSchema);
