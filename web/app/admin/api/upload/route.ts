import { currentUser } from "@/lib/auth";
import { saveUpload } from "@/lib/media";

/* Image upload from the admin panel (the image picker and the media library). Logged-in admins only. */
export async function POST(req: Request) {
  if (!(await currentUser())) return Response.json({ error: "Please log in again." }, { status: 401 });
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No image was sent." }, { status: 400 });
  try {
    return Response.json(saveUpload(file.name, Buffer.from(await file.arrayBuffer())));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
