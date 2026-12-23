import fs from "node:fs";
import path from "node:path";
import * as cheerio from "cheerio";
import type { AnyNode, Element } from "domhandler";
import { getDb } from "./db";
import { LOAD, replaceSeries } from "./markup";

/* Cards that can be added and removed in the page editor.

   A "group" is a run of look-alike siblings (same tag and first class) that hold editable text: the feature cards
   of a section, the lines of a list inside a card… Its id is the data-e id of its first text plus its depth in the
   page ("e310/5"), so it stays the same whatever is saved.
   What is saved per group is the order of its items: "2" is the page file's third card, "2~k8f2" a copy of it.
   A copy's texts get ids of their own ("e312~k8f2"), so they are edited apart from the card they were copied from.
   Groups the page script counts or links (tabs, steps, prices, demos) or that are placed by hand on the page
   (absolute) are never changed: their items are shown, without add or remove.

   Single texts work the same way, one element each (group id "e312/s", items "0" = the text itself): an empty
   order removes it from the page, "0~k8f2" after it adds a new text below, made like it. */

export type RepeatState = Record<string, string[]>;

const CARD_TAGS = new Set(["article", "div", "li", "section", "figure", "a", "dl", "aside"]);
const HOOKS = "button, input, select, textarea, form, video, iframe, [id], [role], [aria-controls], [for], [name]";
export const MAX_ITEMS = 40;
const ITEM = /^(\d+)(?:~([a-z0-9]{3,8}))?$/;
/** Texts that can get a new one below them (inline pieces such as a coloured word can only be removed). */
const ADDABLE = new Set(["p", "li", "h2", "h3", "h4", "h5", "h6", "a", "small", "div", "dt", "dd", "blockquote", "figcaption"]);

/** Placed by hand on the page (its own position, not a decoration's such as "after:absolute"). */
const placed = (e: Element) => (e.attribs.class ?? "").split(/\s+/).some((c) => c === "absolute" || c === "fixed");
const firstClass = (e: Element) => (e.attribs.class ?? "").trim().split(/\s+/)[0] ?? "";
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const elementKids = (n: AnyNode) => ((n as Element).children ?? []).filter((c): c is Element => c.type === "tag");

let script: string | undefined;
/** The site's own code: the bundled animation library (minified, very long lines) is left out. */
const siteScript = () =>
  (script ??= fs.readFileSync(path.join(process.cwd(), "public", "ih.js"), "utf8").split("\n").filter((l) => l.length < 1000).join("\n"));

/** The page script uses this class for more than animating or looping over every one of them
 *  (it counts them, links them to something else, or picks one out)? */
const logicOf = new Map<string, boolean>(); // the script never changes while the site runs, so each class is looked up once
function scriptLogic(cls: string): boolean {
  const known = logicOf.get(cls);
  if (known !== undefined) return known;
  const rx = new RegExp(`\\.${esc(cls)}(?![\\w-])`);
  // animations, the point a scroll animation starts at, and loops over every one of them
  const harmless = /gsap\.(from|fromTo|to|set)\(|\brise\(|ScrollTrigger\.create\(\{ trigger:|\$\$\([^)]*\)\.forEach\(|toArray\([^)]*\)\.forEach\(/;
  const found = siteScript().split("\n").some((line) => rx.test(line) && !harmless.test(line));
  logicOf.set(cls, found);
  return found;
}

/** The page script reads this data-attribute (data-cats → "data-cats", "[data-cats" or dataset.cats)? */
const readsOf = new Map<string, boolean>();
function scriptReads(attr: string): boolean {
  const known = readsOf.get(attr);
  if (known !== undefined) return known;
  const name = attr.slice(5);
  const camel = name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
  const js = siteScript();
  const found = js.includes(attr) || new RegExp(`dataset\\.${esc(camel)}\\b`).test(js);
  readsOf.set(attr, found);
  return found;
}

/** The page script works with elements of this class, so it must not be put on others. */
export const usedByScript = (cls: string) => /^[a-z][\w-]*$/i.test(cls) && scriptLogic(cls);

export type RepeatContext = {
  managed: string; // areas other editors own (blog cards, FAQ, reviews…)
  locked: (id: string) => boolean; // a text set by Plans & Prices
  scriptAttr: RegExp; // attributes the page script works on
};

/** The page script uses one of these classes for more than an entrance animation? */
const anyScriptLogic = (e: Element) =>
  (e.attribs.class ?? "").split(/\s+/).some((c) => c && !/[:[\]/()]/.test(c) && scriptLogic(c));

/** Every item of the saved order that is valid for a group of `n` page-file items, in order (or null if none). */
function cleanItems(items: unknown, n: number): string[] | null {
  if (!Array.isArray(items)) return null;
  const out: string[] = [], origs = new Set<number>(), copies = new Set<string>();
  for (const it of items.slice(0, MAX_ITEMS)) {
    const m = typeof it === "string" ? ITEM.exec(it) : null;
    if (!m || +m[1] >= n) continue;
    if (m[2] ? copies.has(m[2]) : origs.has(+m[1])) continue;
    if (m[2]) copies.add(m[2]);
    else origs.add(+m[1]);
    out.push(it as string);
  }
  return out.length ? out : null;
}
const isDefault = (items: string[], n: number) => items.length === n && items.every((it, i) => it === String(i));

/**
 * Applies a page's card order (saved, or `state`) to its markup.
 * With `mark`, every item is tagged data-rg (group id), data-ri (item) and data-rx="1" if it can be added/removed,
 * for the page editor. `used` is the order actually applied (valid groups that differ from the page file);
 * `emptied` lists groups that were left with no items (not allowed).
 */
export function expandRepeats(html: string, page: string, ctx: RepeatContext, opts: { state?: RepeatState; mark?: boolean } = {}) {
  const state = opts.state ?? getRepeats(page);
  const used: RepeatState = {};
  const emptied: string[] = [];
  if (!opts.mark && !Object.keys(state).length) return { html, used, emptied };
  const $ = cheerio.load(html, LOAD, false);
  const root = $.root().get(0)!;
  const hasText = (e: Element) => $(e).is("[data-e]") || $(e).find("[data-e]").length > 0;

  /** An attribute the page script works with (a data-attribute it reads, or one of its known ones). */
  const hook = (a: string) => a.startsWith("data-") && a !== "data-e" && (ctx.scriptAttr.test(a) || scriptReads(a));

  const canChange = (parent: AnyNode, twins: Element[]): boolean => {
    if (parent === root || !CARD_TAGS.has(twins[0].tagName)) return false;
    const kids = elementKids(parent);
    const at = kids.indexOf(twins[0]);
    if (twins.some((t, i) => kids[at + i] !== t)) return false; // not side by side
    if (placed(twins[0]) || scriptLogic(firstClass(twins[0]))) return false;
    if (ctx.managed && ($(parent).closest(ctx.managed).length || twins.some((t) => $(t).find(ctx.managed).length || $(t).is(ctx.managed)))) return false;
    if ($(parent).add($(parent).parents()).toArray().some((x) => Object.keys((x as Element).attribs ?? {}).some((a) => ctx.scriptAttr.test(a)))) return false;
    return twins.every((t) => {
      if ($(t).is(HOOKS) || $(t).find(HOOKS).length) return false;
      const all = [t, ...($(t).find("*").toArray() as Element[])];
      return !all.some((x) => Object.keys(x.attribs).some((a) => hook(a)) || (x.attribs["data-e"] && ctx.locked(x.attribs["data-e"])));
    });
  };

  /** A single text can be removed (and has a new one added below)? Same rules as cards, for one element. */
  const canChangeOne = (parent: AnyNode, el: Element): boolean => {
    if (parent === root || placed(el)) return false;
    // the script finds texts through a class on them or on a parent close by (".pr-rf-badge b")
    for (let a: AnyNode | null = el, n = 0; a && a !== root && n < 4; a = a.parent, n++) if (anyScriptLogic(a as Element)) return false;
    if (ctx.managed && ($(el).closest(ctx.managed).length || $(el).find(ctx.managed).length)) return false;
    if ($(el).parents().toArray().some((x) => Object.keys((x as Element).attribs ?? {}).some((a) => ctx.scriptAttr.test(a)))) return false;
    if ($(el).is(HOOKS) || $(el).find(HOOKS).length) return false;
    const all = [el, ...($(el).find("*").toArray() as Element[])];
    return !all.some((x) => Object.keys(x.attribs).some((a) => hook(a)) || (x.attribs["data-e"] && ctx.locked(x.attribs["data-e"])));
  };

  /** Applies a single text's saved order: removed, or with new texts below. Returns what to look inside next. */
  const single = (node: AnyNode, el: Element): Element[] => {
    const id = el.attribs["data-e"];
    if (!id) return [el];
    const gid = `${id}/s`;
    const editable = canChangeOne(node, el);
    if (opts.mark && editable) {
      el.attribs["data-sg"] = gid;
      el.attribs["data-si"] = "0";
      el.attribs["data-sx"] = ADDABLE.has(el.tagName) ? "2" : "1";
    }
    if (!editable || !(gid in state)) return [el];
    const items = cleanItems(state[gid], 1) ?? [];
    if (items.length === 1 && items[0] === "0") return [el];
    used[gid] = items;
    const gap = el.prev?.type === "text" && !el.prev.data.trim() ? el.prev.data : "";
    const list = items.map((it) => {
      const sfx = ITEM.exec(it)![2];
      if (!sfx) return el;
      const copy = $(el).clone();
      copy.find("[data-e]").addBack("[data-e]").each((_, x) => void ((x as Element).attribs["data-e"] += `~${sfx}`));
      const c = copy.get(0) as Element;
      if (opts.mark) c.attribs["data-si"] = it;
      return c;
    });
    if (opts.mark && !items.includes("0")) {
      el.attribs["data-sgone"] = "1"; // removed: the editor shows it with Put Back
      list.unshift(el);
    }
    const marker = $("<i data-rep></i>");
    $(el).before(marker);
    $(el).remove();
    list.forEach((x, i) => {
      if (i && gap) marker.before(gap);
      marker.before(x);
    });
    marker.remove();
    return list.filter((x) => x.attribs["data-sgone"] !== "1");
  };

  const expand = (node: AnyNode, depth: number) => {
    const buckets = new Map<string, Element[]>();
    // the sections themselves are not cards (lib/sections.ts), even when two are alike
    for (const k of node === root ? [] : elementKids(node)) {
      const c = firstClass(k);
      if (!c) continue;
      const key = `${k.tagName}.${c}`;
      buckets.set(key, [...(buckets.get(key) ?? []), k]);
    }
    const inGroups = new Set<Element>();
    for (const twins of buckets.values()) {
      if (twins.length < 2 || !twins.some(hasText)) continue;
      twins.forEach((t) => inGroups.add(t));
      const firstE = twins.map((t) => ($(t).is("[data-e]") ? t : $(t).find("[data-e]").get(0))).find(Boolean) as Element;
      const gid = `${firstE.attribs["data-e"]}/${depth}`;
      const editable = canChange(node, twins);
      let items = twins.map((_, i) => String(i));
      if (editable && gid in state) {
        const clean = cleanItems(state[gid], twins.length);
        if (!clean) emptied.push(gid);
        else if (!isDefault(clean, twins.length)) items = used[gid] = clean;
      }
      let instances = twins;
      if (!isDefault(items, twins.length)) {
        instances = items.map((it) => {
          const [, i, sfx] = ITEM.exec(it)!;
          const copy = $(twins[+i]).clone();
          if (sfx) copy.find("[data-e]").addBack("[data-e]").each((_, x) => void ((x as Element).attribs["data-e"] += `~${sfx}`));
          return copy.get(0) as Element;
        });
        replaceSeries($, twins, instances);
      }
      instances.forEach((inst, n) => {
        if (opts.mark) {
          inst.attribs["data-rg"] = gid;
          inst.attribs["data-ri"] = items[n];
          if (editable) inst.attribs["data-rx"] = "1";
        }
        expand(inst, depth + 1);
      });
    }
    for (const k of elementKids(node)) if (!inGroups.has(k)) for (const x of single(node, k)) expand(x, depth + 1);
  };
  expand(root, 0);
  return { html: $.html(), used, emptied };
}

/* ---------------------------------------------------------------- storage */

export function getRepeats(page: string): RepeatState {
  const rows = getDb().prepare("SELECT grp, items FROM repeats WHERE page = ?").all(page) as { grp: string; items: string }[];
  return Object.fromEntries(rows.map((r) => [r.grp, JSON.parse(r.items) as string[]]));
}

/** Saves a page's card order: only valid groups that differ from the page file are kept. `extra` is saved with it (the page's sections). */
export function saveRepeats(page: string, html: string, ctx: RepeatContext, state: RepeatState, extra: RepeatState = {}): string | undefined {
  const { used, emptied } = expandRepeats(html, page, ctx, { state });
  if (emptied.length) return "Each list needs at least one card: put one back before saving.";
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare("DELETE FROM repeats WHERE page = ?").run(page);
    const put = db.prepare("INSERT INTO repeats (page, grp, items, updated_at) VALUES (?, ?, ?, datetime('now'))");
    for (const [gid, items] of Object.entries({ ...used, ...extra })) put.run(page, gid, JSON.stringify(items));
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
