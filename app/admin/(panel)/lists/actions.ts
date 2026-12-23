"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { restoreList, saveList } from "@/lib/lists";

export async function saveListAction(id: string, items: unknown): Promise<{ ok?: string; error?: string }> {
  await requireUser();
  const errors = saveList(id, items);
  if (errors.length) return { error: errors.join(" ") };
  revalidatePath("/", "layout");
  return { ok: "Saved. The website shows the new list now." };
}

export async function restoreListAction(id: string): Promise<{ ok?: string }> {
  await requireUser();
  restoreList(id);
  revalidatePath("/", "layout");
  return { ok: "Back to the original list." };
}
