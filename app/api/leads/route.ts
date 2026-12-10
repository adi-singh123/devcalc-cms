import { NextResponse } from "next/server";
import { authenticated } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await authenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const result = await db().execute(`
      SELECT id, name, city, phone, email, loan_amount, annual_interest_rate,
        tenure_years, estimated_emi, status, consent_at, created_at
      FROM emi_assistance_leads
      ORDER BY created_at DESC
      LIMIT 500
    `);
    return NextResponse.json({ leads: result.rows }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load leads";
    return NextResponse.json({ error: message.includes("no such table") ? "The lead database is not ready yet. Run the DevCalc database migration first." : "Could not load leads." }, { status: 500 });
  }
}
