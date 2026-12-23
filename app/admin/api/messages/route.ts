import { currentUser } from "@/lib/auth";
import { messagesCsv } from "@/lib/messages";

/* Downloads the messages or the newsletter list as a spreadsheet (CSV). Logged-in admins only. */
export async function GET(req: Request) {
  if (!(await currentUser())) return Response.json({ error: "Please log in again." }, { status: 401 });
  const what = new URL(req.url).searchParams.get("what") === "newsletter" ? "newsletter" : "messages";
  const name = `indeedhost-${what}-${new Date().toISOString().slice(0, 10)}.csv`;
  return new Response(messagesCsv(what), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" },
  });
}
