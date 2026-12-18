import { authenticated, sameOrigin } from "@/lib/auth";
import { db } from "@/lib/db";

function path(value: unknown, name: string) {
  if (typeof value !== "string" || !/^\/(?:[a-z0-9][a-z0-9\-/.]*)?$/i.test(value) || value.includes("//") || value.length > 500) throw new Error(`${name} must be an internal path beginning with /`);
  return value.length > 1 ? value.replace(/\/$/, "") : value;
}

export async function GET() {
  if (!(await authenticated())) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const result = await db().execute("SELECT source_path, destination_path, status_code, updated_at FROM redirect_rules ORDER BY updated_at DESC LIMIT 500");
  return Response.json({ items: result.rows }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!(await authenticated())) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await sameOrigin(request))) return Response.json({ error: "Invalid origin" }, { status: 403 });
  try {
    const input = await request.json();
    const source = path(input?.source_path, "Broken URL");
    const destination = path(input?.destination_path, "Destination URL");
    if (source === "/" || source === destination) throw new Error("Source and destination must be different non-home paths");
    await db().execute({ sql: "INSERT INTO redirect_rules (source_path, destination_path, status_code, updated_at) VALUES (?, ?, 301, CURRENT_TIMESTAMP) ON CONFLICT(source_path) DO UPDATE SET destination_path = excluded.destination_path, status_code = 301, updated_at = CURRENT_TIMESTAMP", args: [source, destination] });
    return Response.json({ ok: true });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "Could not save redirect" }, { status: 400 }); }
}
