"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { deleteMedia } from "@/lib/media";

export async function removeMedia(id: number) {
  await requireUser();
  deleteMedia(Number(id));
  revalidatePath("/admin/media");
}
