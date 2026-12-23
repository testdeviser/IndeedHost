import fs from "node:fs";
import path from "node:path";
import { UPLOAD_DIR } from "@/lib/db";
import { FILE_RX, typeOf } from "@/lib/media";

/* Serves images uploaded in the admin panel: /media/<file>. File names are random and never reused,
   so browsers may keep them for a year. */
export async function GET(_req: Request, { params }: RouteContext<"/media/[file]">) {
  const { file } = await params;
  if (!FILE_RX.test(file)) return new Response("Not found", { status: 404 });
  const full = path.join(UPLOAD_DIR, file);
  if (!fs.existsSync(full)) return new Response("Not found", { status: 404 });
  return new Response(fs.readFileSync(full), {
    headers: { "Content-Type": typeOf(file), "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
