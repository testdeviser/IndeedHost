import { clientAddress } from "@/lib/auth";
import { saveMessage } from "@/lib/messages";

/* The website's forms are sent here by public/ih.js (IHsend) and show up in the admin under Messages.
   Limits, so nobody can flood the inbox: 6 per visitor in 10 minutes, and 200 in all. */
const WINDOW = 10 * 6e4;
let start = 0, total = 0;
const sent = new Map<string, number>();

export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.includes("application/json")) return Response.json({ error: "Not a form." }, { status: 415 });
  const text = await req.text();
  if (text.length > 8000) return Response.json({ error: "Too long." }, { status: 413 });
  if (Date.now() - start > WINDOW) {
    start = Date.now();
    total = 0;
    sent.clear();
  }
  const who = await clientAddress();
  const n = sent.get(who) ?? 0;
  if (n >= 6 || total >= 200) return Response.json({ error: "Too many messages. Please try again later." }, { status: 429 });
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return Response.json({ error: "Not a form." }, { status: 400 });
  }
  if (!saveMessage(data)) return Response.json({ error: "Something is missing." }, { status: 400 });
  sent.set(who, n + 1);
  total++;
  return Response.json({ ok: true });
}
