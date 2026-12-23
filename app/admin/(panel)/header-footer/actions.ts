"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { restorePart, savePart, type Part } from "@/lib/site-parts";

const PARTS: Part[] = ["header", "footer"];

/** Saves the changed parts (header, footer or both), then refreshes every page. */
export async function saveParts(changes: Partial<Record<Part, unknown>>): Promise<{ ok?: string; error?: string }> {
  await requireUser();
  const errors = PARTS.filter((p) => p in changes).flatMap((p) => savePart(p, changes[p]));
  if (errors.length) return { error: errors.join(" ") };
  revalidatePath("/", "layout");
  return { ok: "Saved. Every page shows the new header and footer now." };
}

export async function restoreParts(part: Part): Promise<{ ok?: string }> {
  await requireUser();
  if (!PARTS.includes(part)) return {};
  restorePart(part);
  revalidatePath("/", "layout");
  return { ok: `The ${part} is back to the original.` };
}
