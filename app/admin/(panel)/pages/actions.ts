"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { checkClasses, CHROME, pageFields, saveEdits, savePageRepeats, saveSeo, type FieldGroup } from "@/lib/content";
import type { RepeatState } from "@/lib/repeats";
import { getPage } from "@/lib/pages";

const known = (page: string) => page in CHROME || (!!getPage(page) && page !== "404");

/** Saves a page's changed texts and images (and its search-engine title and description), then refreshes the site. */
export async function savePage(
  page: string,
  changes: { key: string; value: string }[],
  seo?: { title: string; description: string },
  layout?: RepeatState,
): Promise<{ ok?: string; error?: string }> {
  await requireUser();
  if (!known(page)) return { error: "Unknown page." };
  try {
    const list = changes.slice(0, 5000).map((c) => ({ key: String(c.key), value: String(c.value).slice(0, 5000) }));
    const wrong = checkClasses(page, list, layout && cleanLayout(layout));
    if (wrong) return { error: wrong };
    if (layout) {
      const error = savePageRepeats(page, cleanLayout(layout));
      if (error) return { error };
    }
    const n = saveEdits(page, list);
    const info = getPage(page);
    if (seo && info) saveSeo(page, seo.title.slice(0, 200), seo.description.slice(0, 400), { title: info.title, description: info.description || "" });
    revalidatePath("/", "layout"); // every page: the header and footer are on all of them
    return { ok: n || seo || layout ? "Saved. The website shows the changes now." : "Nothing to save." };
  } catch (e) {
    return { error: `Could not save: ${(e as Error).message}` };
  }
}

/** A card order from the browser, as plain strings (lib/repeats.ts checks every item against the page). */
function cleanLayout(layout: unknown): RepeatState {
  if (!layout || typeof layout !== "object") return {};
  return Object.fromEntries(
    Object.entries(layout as Record<string, unknown>)
      .slice(0, 500)
      .filter(([, v]) => Array.isArray(v))
      .map(([k, v]) => [String(k).slice(0, 40), (v as unknown[]).slice(0, 40).map((x) => String(x).slice(0, 60))]),
  );
}

/** The page's fields with a card order that is not saved yet (cards added, removed or moved in the editor). */
export async function previewPage(page: string, layout: RepeatState): Promise<{ groups?: FieldGroup[]; error?: string }> {
  await requireUser();
  if (!known(page) || page in CHROME) return { error: "Unknown page." };
  return { groups: JSON.parse(JSON.stringify(pageFields(page, cleanLayout(layout)))) };
}
