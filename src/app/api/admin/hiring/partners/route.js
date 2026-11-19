import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { getAuthUser, bcrypt } from "@/lib/auth";
import HiringPartner from "@/models/HiringPartner";
import HiringJob from "@/models/HiringJob";
import JobApplication from "@/models/JobApplication";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function requireAdmin(request) {
  const auth = await getAuthUser(request);
  if (!auth || auth.role !== "admin") return null;
  return auth;
}

// GET /api/admin/hiring/partners — list every hiring partner with job/applicant counts.
export async function GET(request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await connectToDatabase();
    const [partners, jobs, apps] = await Promise.all([
      HiringPartner.find().sort({ createdAt: -1 }).select("-password").lean(),
      HiringJob.find().select("partnerId status").lean(),
      JobApplication.find().select("partnerId").lean(),
    ]);
    const jobCount = {}, openCount = {}, appCount = {};
    jobs.forEach((j) => { jobCount[j.partnerId] = (jobCount[j.partnerId] || 0) + 1; if (j.status === "Open") openCount[j.partnerId] = (openCount[j.partnerId] || 0) + 1; });
    apps.forEach((a) => { appCount[a.partnerId] = (appCount[a.partnerId] || 0) + 1; });
    return NextResponse.json({
      partners: partners.map((p) => ({
        id: p._id.toString(),
        companyName: p.companyName,
        contactName: p.contactName || "",
        email: p.email,
        phone: p.phone || "",
        website: p.website || "",
        logo: p.logo || "",
        about: p.about || "",
        status: p.status || "Active",
        createdAt: p.createdAt,
        jobCount: jobCount[p._id.toString()] || 0,
        openJobCount: openCount[p._id.toString()] || 0,
        applicationCount: appCount[p._id.toString()] || 0,
      })),
    });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Failed to load partners" }, { status: 500 });
  }
}

// POST /api/admin/hiring/partners — create a company login.
export async function POST(request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await request.json().catch(() => ({}));
    const companyName = (body.companyName || "").trim();
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";
    if (!companyName || !email || !password) {
      return NextResponse.json({ error: "Company name, email and password are required" }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
    }
    await connectToDatabase();
    const exists = await HiringPartner.findOne({ email });
    if (exists) return NextResponse.json({ error: "A partner with this email already exists" }, { status: 409 });
    const hashed = await bcrypt.hash(password, await bcrypt.genSalt(10));
    const doc = await HiringPartner.create({
      companyName,
      contactName: (body.contactName || "").trim(),
      email,
      password: hashed,
      phone: (body.phone || "").trim(),
      website: (body.website || "").trim(),
      logo: body.logo || "",
      about: (body.about || "").trim(),
      status: body.status === "Inactive" ? "Inactive" : "Active",
    });
    return NextResponse.json({ success: true, id: doc._id.toString() });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Failed to create partner" }, { status: 500 });
  }
}
