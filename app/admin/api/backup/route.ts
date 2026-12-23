import { currentUser } from "@/lib/auth";
import { backupTar } from "@/lib/backup";

/* Downloads a backup of the admin's data (database and uploaded images). Logged-in admins only. */
export async function GET() {
  if (!(await currentUser())) return Response.json({ error: "Please log in again." }, { status: 401 });
  const parts = backupTar();
  const stream = new ReadableStream<Uint8Array>({
    async pull(c) {
      const { value, done } = await parts.next();
      if (done) c.close();
      else if (value.length) c.enqueue(value);
      else await this.pull!(c);
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-tar",
      "Content-Disposition": `attachment; filename="indeedhost-backup-${new Date().toISOString().slice(0, 10)}.tar"`,
      "Cache-Control": "no-store",
    },
  });
}
