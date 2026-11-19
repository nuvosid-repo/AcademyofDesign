import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import JobApplication from "@/models/JobApplication";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUSES = ["Applied", "Shortlisted", "Contacted", "Rejected"];

// PATCH /api/partner/applications/[id] — partner updates the status of an applicant
// to one of their own jobs. Ownership-scoped.
export async function PATCH(request, { params }) {
  const auth = await getAuthUser(request);
  if (!auth || auth.role !== "partner") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    if (!STATUSES.includes(body.status)) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    await connectToDatabase();
    const app = await JobApplication.findOne({ _id: id, partnerId: auth.id });
    if (!app) return NextResponse.json({ error: "Application not found" }, { status: 404 });
    await JobApplication.updateOne({ _id: id, partnerId: auth.id }, { $set: { status: body.status } }, { strict: false });
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Failed to update application" }, { status: 500 });
  }
}
