import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import HiringPartner from "@/models/HiringPartner";
import HiringJob from "@/models/HiringJob";
import JobApplication from "@/models/JobApplication";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/partner/me — the signed-in partner's profile + headline counts.
export async function GET(request) {
  const auth = await getAuthUser(request);
  if (!auth || auth.role !== "partner") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await connectToDatabase();
    const [p, jobs, apps] = await Promise.all([
      HiringPartner.findById(auth.id).select("-password").lean(),
      HiringJob.find({ partnerId: auth.id }).select("status").lean(),
      JobApplication.find({ partnerId: auth.id }).select("status").lean(),
    ]);
    if (!p) return NextResponse.json({ error: "Account not found" }, { status: 404 });
    return NextResponse.json({
      partner: {
        id: p._id.toString(),
        companyName: p.companyName,
        contactName: p.contactName || "",
        email: p.email,
        phone: p.phone || "",
        website: p.website || "",
        logo: p.logo || "",
        about: p.about || "",
      },
      stats: {
        totalJobs: jobs.length,
        openJobs: jobs.filter((j) => j.status === "Open").length,
        applicants: apps.length,
        shortlisted: apps.filter((a) => a.status === "Shortlisted").length,
      },
    });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Failed to load profile" }, { status: 500 });
  }
}
