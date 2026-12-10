import { NextRequest, NextResponse } from "next/server";
import { authenticated, sameOrigin } from "@/lib/auth";
import { db } from "@/lib/db";

const statuses = new Set(["new", "contacted", "qualified", "closed", "spam"]);

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await authenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await sameOrigin(request))) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  const { id } = await params;
  if (!/^\d+$/.test(id)) return NextResponse.json({ error: "Invalid lead" }, { status: 400 });
  const body = await request.json().catch(() => null);
  if (!body || !statuses.has(body.status)) return NextResponse.json({ error: "Invalid lead status" }, { status: 400 });
  await db().execute({ sql: "UPDATE emi_assistance_leads SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", args: [body.status, Number(id)] });
  return NextResponse.json({ ok: true });
}
