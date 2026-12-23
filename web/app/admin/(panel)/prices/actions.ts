"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { savePrices } from "@/lib/prices";

export async function savePricesAction(values: Record<string, string>): Promise<{ ok?: string; error?: string }> {
  await requireUser();
  const errors = savePrices(values);
  if (errors.length) return { error: errors.join(" ") };
  revalidatePath("/", "layout");
  return { ok: "Saved. Every page shows the new prices now." };
}
