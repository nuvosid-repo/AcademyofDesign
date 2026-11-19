import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import JobApplication from "@/models/JobApplication";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUSES = ["Applied", "Shortlisted", "Contacted", "Rejected"];

// PATCH /api/admin/hiring/applications/[id] — update the hiring-funnel status / note.
export async function PATCH(request, { params }) {
  const auth = await getAuthUser(request);
  if (!auth || auth.role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const set = {};
    if (STATUSES.includes(body.status)) set.status = body.status;
    if (typeof body.adminNote === "string") set.adminNote = body.adminNote;
    if (!Object.keys(set).length) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
    await connectToDatabase();
    await JobApplication.updateOne({ _id: id }, { $set: set }, { strict: false });
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Failed to update application" }, { status: 500 });
  }
}

// DELETE /api/admin/hiring/applications/[id]
export async function DELETE(request, { params }) {
  const auth = await getAuthUser(request);
  if (!auth || auth.role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { id } = await params;
    await connectToDatabase();
    await JobApplication.deleteOne({ _id: id });
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Failed to delete application" }, { status: 500 });
  }
}
