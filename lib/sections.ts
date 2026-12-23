import * as cheerio from "cheerio";
import type { Element, Text } from "domhandler";
import { getDb } from "./db";
import { encodeAttr, LOAD } from "./markup";
import { reusedSection } from "./reuse";
import { SECTIONS_KEY } from "./section-types";

/* Whole sections that can be removed from a page, put back, and added.

   A page's sections are saved as one list, with the card order (lib/repeats.ts) under the group "_sections":
     "plans"                a section of the page file (its id, or its first class if it has none)
     "-plans"               the same section, removed
     "+hosting.faq~k8f2ab"  a section of another page shown here too: its page, its name and its own code (lib/reuse.ts)
   The page file's sections always keep their order; an added one sits below the section before it in the list.
   The texts of an added section get ids of their own ("e12~k8f2ab"), so they are edited like any other text.

   A removed section stays in the page, but hidden and without its texts: the page script (public/ih.js) works with
   the elements of every section and would stop if one was missing. */

const ADDED = /^\+([a-z-]+)\.([\w-]+)~([a-z0-9]{3,8})$/;
const MAX_ADDED = 12;

/** Sections a page can't do without: its banner, and the parts that other screens fill in (posts, questions). */
const FIXED: Record<string, string[]> = { blog: ["posts"], "blog-post": ["np-body"], faq: ["questions"] };
export const canRemove = (page: string, key: string) => key !== "top" && !FIXED[page]?.includes(key);

/** Where a link to a removed section goes instead. */
const INSTEAD: Record<string, string> = {
  plans: "/pricing", compare: "/pricing#compare", finder: "/pricing", billing: "/pricing", prices: "/domains", domains: "/domains",
  transfer: "/domains", start: "/hosting", expert: "/contact", migration: "/contact", offices: "/contact", faq: "/faq",
  stories: "/customer-stories", reviews: "/customer-stories", refund: "/refund-policy", story: "/about", team: "/about", values: "/about",
};

const load = (html: string) => cheerio.load(html, LOAD, false);
const sectionsOf = ($: cheerio.CheerioAPI) => $.root().children("section").toArray() as Element[];
const keyOf = (s: Element) => s.attribs.id || (s.attribs.class ?? "").trim().split(/\s+/)[0];

/** The list as it can be applied: every section of the page file once and in its place. */
function cleanSections(page: string, keys: string[], items: unknown): string[] {
  const removed = new Set<string>(), below = new Map<string, string[]>(), codes = new Set<string>();
  let at = keys[0];
  for (const it of Array.isArray(items) ? items : []) {
    if (typeof it !== "string") continue;
    const m = ADDED.exec(it);
    if (m) {
      if (codes.has(m[3]) || codes.size >= MAX_ADDED) continue;
      codes.add(m[3]);
      below.set(at, [...(below.get(at) ?? []), it]);
      continue;
    }
    const key = it.replace(/^-/, "");
    if (!keys.includes(key)) continue;
    at = key;
    if (it !== key && canRemove(page, key)) removed.add(key);
  }
  return keys.flatMap((k) => [removed.has(k) ? `-${k}` : k, ...(below.get(k) ?? [])]);
}

/**
 * Puts the added sections into a page and marks the removed ones (data-off).
 * With `mark`, every section also says which one it is (data-sec), for the page editor.
 * `used` is the list that was applied, or undefined if the page is as in its file.
 */
export function applySections(html: string, page: string, items: unknown, mark = false): { html: string; used?: string[] } {
  if (!items && !mark) return { html };
  const $ = load(html);
  const secs = new Map(sectionsOf($).map((s) => [keyOf(s), s]));
  if (!secs.size) return { html };
  const list = cleanSections(page, [...secs.keys()], items);
  const changed = list.some((it) => /^[-+]/.test(it));
  if (!changed && !mark) return { html };
  let last: Element | undefined;
  for (const it of list) {
    const m = ADDED.exec(it);
    if (!m) {
      last = secs.get(it.replace(/^-/, ""))!;
      if (mark) last.attribs["data-sec"] = it.replace(/^-/, "");
      if (it.startsWith("-")) last.attribs["data-off"] = "1";
      continue;
    }
    const reused = reusedSection(m[1], m[2], m[3], page);
    if (!reused) continue; // the original is no longer in its page file
    const sec = load(reused).root().children().get(0) as Element;
    sec.attribs["data-sec"] = it;
    $(last!).after(sec).after("\n\n");
    last = sec;
  }
  return { html: $.html(), used: changed ? list : undefined };
}

/** Takes the reused sections out while the page's own lists, prices and posts are filled in (theirs already are). */
export function withoutReused(html: string, fill: (html: string) => string): string {
  if (!html.includes("data-reuse")) return fill(html);
  const $ = load(html);
  const out: string[] = [];
  $.root().children("[data-reuse]").each((_, el) => {
    out.push($.html(el));
    $(el).replaceWith(`<!--IH:R${out.length - 1}-->`);
  });
  return fill($.html()).replace(/<!--IH:R(\d+)-->/g, (_, n: string) => out[+n]);
}

/** Hides the removed sections and takes their texts out of the page (the last step, once all texts are filled in). */
export function hideRemoved(html: string): string {
  if (!html.includes("data-off")) return html;
  const $ = load(html);
  $("[data-off]").each((_, s) => {
    $(s).attr({ hidden: "", inert: "", "aria-hidden": "true" });
    $(s).find("img").attr({ loading: "lazy", alt: "" });
    $(s).find("[data-e]").each((_, el) => {
      for (const c of (el as Element).children) if (c.type === "text") (c as Text).data = "";
    });
  });
  return $.html();
}

/** Puts the classes from the page editor on the sections, next to the design's own classes. */
export function applyClasses(html: string, page: string): string {
  const rows = getDb().prepare("SELECT key, value FROM texts WHERE page = ? AND key LIKE '@%:class'").all(page) as { key: string; value: string }[];
  if (!rows.length) return html;
  const $ = load(html);
  const secs = new Map<string, Element>(sectionsOf($).map((s) => [keyOf(s), s]));
  $.root().children("[data-reuse]").each((_, w) => void secs.set($(w).attr("data-sec")!, $(w).children("section").get(0) as Element));
  for (const { key, value } of rows) {
    const el = secs.get(key.slice(1, key.lastIndexOf(":")));
    if (el) el.attribs.class = `${el.attribs.class ?? ""} ${encodeAttr(value)}`.trim();
  }
  return $.html();
}

/** The removed sections of every page: "hosting" → plans, faq… */
function removedSections(): Map<string, Set<string>> {
  const rows = getDb().prepare("SELECT page, items FROM repeats WHERE grp = ?").all(SECTIONS_KEY) as { page: string; items: string }[];
  return new Map(rows.map((r) => [r.page, new Set((JSON.parse(r.items) as string[]).filter((x) => x.startsWith("-")).map((x) => x.slice(1)))]));
}

/** Links that lead to a removed section (on this page or another) go to the closest page instead. */
export function fixLinks(html: string, slug: string): string {
  const off = removedSections();
  if (![...off.values()].some((s) => s.size)) return html;
  const here = slug === "index" ? "/" : `/${slug}`;
  const gone = (route: string, id: string) => !!off.get(route === "/" ? "index" : route.slice(1))?.has(id);
  return html.replace(/(<a\b[^>]*?\shref=")(\/[a-z-]*)?#([\w-]+)"/g, (all, start: string, route: string | undefined, id: string) => {
    const page = route ?? here;
    if (!gone(page, id)) return all;
    const [to, toId] = (INSTEAD[id] ?? page).split("#");
    if (to === here) return `${start}#top"`;
    return `${start}${to}${toId && !gone(to, toId) ? `#${toId}` : ""}"`;
  });
}
