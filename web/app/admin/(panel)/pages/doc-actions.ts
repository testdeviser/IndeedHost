"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { saveSeo } from "@/lib/content";
import { cleanDocHtml, docDefaults, getDoc, isDocPage, MAX_BODY, restoreDoc, saveDoc, validDate, type Doc } from "@/lib/docs";
import { getPage } from "@/lib/pages";

const clip = (s: unknown, n: number) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);

/** Saves a legal page (title, intro, date, policy text) and its search-engine title and description. */
export async function saveDocAction(
  slug: string,
  f: Doc,
  seo: { title: string; description: string },
): Promise<{ ok?: string; error?: string; doc?: Doc & { changed: boolean } }> {
  await requireUser();
  const info = getPage(slug);
  if (!info || !isDocPage(slug)) return { error: "Unknown page." };
  const body = cleanDocHtml(String(f.body ?? "").slice(0, MAX_BODY * 2));
  if (body.length > MAX_BODY) return { error: "The policy text is too long." };
  const doc: Doc = {
    title: clip(f.title, 160),
    intro: clip(f.intro, 600),
    date: validDate(String(f.date)) ? String(f.date) : docDefaults(slug).date,
    body,
  };
  if (!doc.title) return { error: "Please give the page a title." };
  if (!body.replace(/<[^>]+>/g, "").trim()) return { error: "The policy text can't be empty." };
  try {
    saveDoc(slug, doc);
    saveSeo(slug, clip(seo.title, 200), clip(seo.description, 400), { title: info.title, description: info.description || "" });
    revalidatePath("/", "layout");
    return { ok: "Saved. The website shows the changes now.", doc: { ...getDoc(slug) } };
  } catch (e) {
    return { error: `Could not save: ${(e as Error).message}` };
  }
}

/** Puts the page's original text back. */
export async function restoreDocAction(slug: string): Promise<{ ok?: string; error?: string; doc?: Doc & { changed: boolean } }> {
  await requireUser();
  if (!isDocPage(slug)) return { error: "Unknown page." };
  restoreDoc(slug);
  revalidatePath("/", "layout");
  return { ok: "The original text is back on the website.", doc: { ...getDoc(slug) } };
}
