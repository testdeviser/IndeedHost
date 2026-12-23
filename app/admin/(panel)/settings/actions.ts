"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/app/admin/actions";
import { requireUser } from "@/lib/auth";
import { checkSettings, saveSettings, SETTINGS } from "@/lib/settings";

export async function saveSiteSettings(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  const values = Object.fromEntries(SETTINGS.map((s) => [s.key, String(fd.get(s.key) ?? "").slice(0, 300)]));
  const errors = checkSettings(values);
  if (errors.length) return { error: errors.join(" ") };
  saveSettings(values);
  revalidatePath("/", "layout");
  return { ok: "Saved. The website shows the new details now." };
}
