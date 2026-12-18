import { authenticated, sameOrigin } from "@/lib/auth";
import { db } from "@/lib/db";

export async function DELETE(request: Request, context: { params: Promise<{ source: string }> }) {
  if (!(await authenticated())) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await sameOrigin(request))) return Response.json({ error: "Invalid origin" }, { status: 403 });
  const source = decodeURIComponent((await context.params).source);
  if (!/^\/(?:[a-z0-9][a-z0-9\-/.]*)?$/i.test(source)) return Response.json({ error: "Invalid path" }, { status: 400 });
  await db().execute({ sql: "DELETE FROM redirect_rules WHERE source_path = ?", args: [source] });
  return Response.json({ ok: true });
}
