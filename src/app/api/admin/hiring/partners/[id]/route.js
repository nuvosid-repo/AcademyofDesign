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

// PATCH /api/admin/hiring/partners/[id] — update details, toggle status, or reset password.
export async function PATCH(request, { params }) {
  if (!(await requireAdmin(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    await connectToDatabase();
    const set = {};
    ["companyName", "contactName", "phone", "website", "about", "logo"].forEach((k) => {
      if (typeof body[k] === "string") set[k] = body[k].trim ? body[k].trim() : body[k];
    });
    if (body.status === "Active" || body.status === "Inactive") set.status = body.status;
    if (body.password) {
      if (body.password.length < 6) return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
      set.password = await bcrypt.hash(body.password, await bcrypt.genSalt(10));
      set.sessionId = ""; // force re-login after a password reset
    }
    await HiringPartner.updateOne({ _id: id }, { $set: set }, { strict: false });
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Failed to update partner" }, { status: 500 });
  }
}

// DELETE /api/admin/hiring/partners/[id] — remove the partner and cascade its jobs + applications.
export async function DELETE(request, { params }) {
  if (!(await requireAdmin(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { id } = await params;
    await connectToDatabase();
    await Promise.all([
      HiringPartner.deleteOne({ _id: id }),
      HiringJob.deleteMany({ partnerId: id }),
      JobApplication.deleteMany({ partnerId: id }),
    ]);
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Failed to delete partner" }, { status: 500 });
  }
}
