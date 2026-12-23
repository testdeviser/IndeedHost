import { currentUser } from "@/lib/auth";
import { listMedia } from "@/lib/media";

/* The media library for the image picker. Logged-in admins only. */
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await currentUser())) return Response.json({ error: "Please log in again." }, { status: 401 });
  return Response.json(listMedia());
}
