import fs from "node:fs";
import path from "node:path";
import * as cheerio from "cheerio";
import type { AnyNode, Element, Text } from "domhandler";
import priceMap from "@/content/price-map.json";
import { getDb } from "./db";
import { LIST_AREAS } from "./list-areas";
import { adminName, getPage } from "./pages";
import { expandRepeats, getRepeats, saveRepeats, usedByScript, type RepeatContext, type RepeatState } from "./repeats";
import { cleanClass, SECTIONS_KEY } from "./section-types";
import { applySections, canRemove } from "./sections";

/* Editable page content.

   Every text and image on the site pages has an id (data-e="e12", added by scripts/admin/add-edit-ids.mjs).
   A field is one piece of an element's own text ("e12:0"), an image's picture ("e12:src") or description
   ("e12:alt"), or an input's placeholder ("e12:ph").
   A section's extra classes are saved as "@plans:class" (put in by lib/sections.ts). The admin panel saves only the fields that differ from the
   page file, in the texts table; applyEdits() puts them into the page when it is rendered.
   Pages: the page slugs, plus "_nav" (header) and "_foot" (footer), which are shared by every page. */

const LOAD = { xml: { xmlMode: false, decodeEntities: false, lowerCaseAttributeNames: false, lowerCaseTags: false, recognizeSelfClosing: true } };

export const CHROME = { _nav: "nav.html", _foot: "foot.html" } as const;
export type ChromeKey = keyof typeof CHROME;

export function markupFile(page: string): string {
  const dir = path.join(process.cwd(), "content", "tw");
  return page in CHROME ? path.join(dir, "chrome", CHROME[page as ChromeKey]) : path.join(dir, "pages", `${page}.html`);
}

/** Parts of a page whose content comes from elsewhere (the blog), so the page editor leaves them out. */
const MANAGED: Record<string, string> = {
  index: ".bl-card",
  blog: ".bl-card, .nb-tab, .nb-count",
  "blog-post": ".bl-card, .np-article, .np-crumb, .np-title, .np-author, .np-cover, .np-tags a",
};

/** Text the page script rewrites by itself (prices, counters, demo animations): editing it here would not stick. */
const SCRIPT_ATTR =
  /^data-(price|mo|yr|reg|today|save|tldp|tld|count|to|from|dec|suf|pre|ab-t|cart-.*|pf-.*|mig-.*|st-count|threats|scan-.*|sup-time|mbk-.*|sr-.*|dm-.*|cur-label|load|billing|cycle|demo-.*|b-name|tl-.*|domain.*|hl-label|hp-label|app-st|bk-st|wp-status|od.*|who.*|done-.*|inc-sub|sub-.*|msg|chat|sw-note|fw-note|tr-msg|copy-msg|dz-toast|mg-reset|ring|brand|code|ref|contact-label|sy)$/;

export type Field = {
  key: string; // "e12:0", "e12:src", "e12:alt", "e12:ph", "@plans:class"
  kind: "text" | "image" | "alt" | "placeholder" | "class";
  value: string; // as in the page file (plain text, or the image address)
  label: string; // "Heading", "Button", "Image" …
  part?: string; // "part 2 of 3" when an element's own text is split by inner elements
  context: string; // the element's whole text, to show where this piece sits
  locked: boolean; // shown, not editable: set by Plans & Prices, or by the page script
  lockedBy?: "prices" | "script";
  path?: Step[]; // the cards (and lines inside cards) this field sits in, outermost first
  own?: Own; // on the first field of a text that can be removed (or have a new text added below it)
};
/** A single text's place in its own small list: itself, removed, or with new texts added below. */
export type Own = { gid: string; item: string; canAdd: boolean; removed: boolean };
/** One card (or list line) a field sits in. */
export type Step = {
  gid: string; // its group (the run of look-alike cards)
  item: string; // which card: "2" = the page file's third, "2~k8f2" = a copy of it
  pos: number; // its place in the group (0 = first)
  of: number; // how many cards the group has
  size: number; // how many fields the card has
  title: string; // its heading, e.g. the plan name
  editable: boolean; // cards can be added to, removed from and moved in this group
};
/** A whole section of the page: its place in the saved list, and what can be done with it. */
export type Sec = { key: string; added?: string; /* the page it is reused from */ removed: boolean; removable: boolean };
export type FieldGroup = { title: string; fields: Field[]; sec?: Sec };

const LABEL: Record<string, string> = {
  h1: "Main Heading", h2: "Heading", h3: "Heading", h4: "Heading", h5: "Heading", h6: "Heading",
  p: "Text", a: "Link Text", button: "Button Text", li: "List Item", label: "Label", th: "Table Heading",
  td: "Table Cell", dt: "Feature Name", dd: "Feature Detail", summary: "Question", figcaption: "Caption", blockquote: "Quote",
  small: "Small Text", b: "Bold Text", strong: "Bold Text", em: "Text", i: "Text", span: "Text", time: "Date",
  option: "Option", legend: "Label", caption: "Caption", div: "Text", cite: "Name",
};

/** A button's name by its style, as theme editors name them: gradient = primary, outline = secondary;
 *  small controls by what they are: tabs, choices, the copy-code button. */
function buttonName(b: Element): string | undefined {
  const cls = b.attribs.class ?? "";
  if (b.attribs.role === "tab" || /(^|\s|-)tab\b|\bmode-btn\b|\btg\b/.test(cls)) return "Tab";
  if (/^fc\b/.test(cls) || b.attribs["data-cat"] !== undefined || b.attribs["data-f"] !== undefined) return "Filter";
  if (b.attribs["data-sug"] !== undefined) return "Suggestion";
  if (/\btld\b|chip|-opt\b|-reg\b/.test(cls) || b.attribs["data-vote"] !== undefined) return "Choice";
  if (/^close/i.test(b.attribs["aria-label"] ?? "")) return "Close Button";
  if (b.attribs["data-code"] !== undefined) return "Copy Code Button";
  if (/\bbtn-grad\b/.test(cls)) return "Primary Button";
  if (/\bbtn-line\b/.test(cls)) return "Secondary Button";
  if (/\bbtn-dark\b/.test(cls)) return "Dark Button";
  if (/\bbtn|cta\b|button/.test(cls) || b.tagName === "button") return "Button";
}

/** Labels by what an element does on the page, so the editor says "Section Title" or "Button Text", not "Text". */
function roleLabel($: cheerio.CheerioAPI, el: Element, firstInBlock: boolean): string {
  const tag = el.tagName, cls = el.attribs.class ?? "";
  const heading = (t: string) => (t === "h1" ? "Page Title" : t === "h2" ? "Section Title" : "Title");
  if (/^h[1-6]$/.test(tag)) return heading(tag) + ($(el).find("[data-e]").length ? " (First Words)" : "");
  const inHeading = $(el).parent().closest("h1, h2, h3, h4, h5, h6").get(0) as Element | undefined;
  if (inHeading) return `${heading(inHeading.tagName)} (${/\bgrad\b/.test(cls) ? "Coloured Words" : "More Words"})`;
  if (/eyebrow|kicker|pill-/.test(cls)) return "Small Label Above the Title";
  const btn = $(el).closest("a, button").get(0) as Element | undefined;
  const named = btn && buttonName(btn);
  // the title and description inside a tab or choice card are named as its parts
  if (named && btn !== el) {
    if (named === "Copy Code Button" && /^(b|strong|code)$/.test(tag)) return "Coupon Code";
    if (tag === "p" || tidy($(el).text()).length > 40) return `${named} Description`;
    if (/^(b|strong|h[1-6])$/.test(tag)) return `${named} Title`;
  }
  if (named) return named;
  if (tag === "a") return "Link Text";
  if (tag === "p") return /sub|lead|desc|intro/.test(cls) || tidy($(el).text()).length > 60 ? "Description" : "Text";
  if (tag === "b" || tag === "strong") return firstInBlock ? "Title" : "Highlighted Text";
  if (tag === "small") return "Small Note";
  return LABEL[tag] || "Text";
}

const blockTitle = ($: cheerio.CheerioAPI, b: Element) =>
  tidy(decode($(b).find("h3, h4, h5, h6, b, strong, dt, summary").first().text() || $(b).text())).slice(0, 48) || "Item";

/** Turns raw page-file text (entities and all) into plain text, and back. */
const decode = (raw: string) => cheerio.load(`<i>${raw}</i>`, null, false)("i").text();
const encode = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const decodeAttr = (raw: string) => decode(raw);
const tidy = (s: string) => s.replace(/\s+/g, " ").trim();
/** A text that is only a price ("₹899", "$12.50") or a price unit ("/yr", "/mo", "/month", "/mo each"): never edited as page text. */
const PRICE_ONLY = /^(?:[₹$€£]\s?[\d,]+(?:\.\d+)?|\/\s*[a-z]+\.?\*?(?: each)?)$/i;

function ownTexts(el: Element): Text[] {
  return el.children.filter((c): c is Text => c.type === "text" && c.data.trim() !== "");
}

/** The parts of a page that other screens edit, as one selector ("" if there are none). */
export const managedAreas = (page: string) => [MANAGED[page], LIST_AREAS[page]].filter(Boolean).join(", ");

/** What lib/repeats.ts needs to know about a page: which parts it must leave alone. */
export function repeatContext(page: string): RepeatContext {
  const priced = (priceMap as Record<string, Record<string, string>>)[page] ?? {};
  // [data-static]: blocks marked in the page file as fixed (not offered in the page editor; prices still follow the catalog)
  return { managed: [MANAGED[page], LIST_AREAS[page], "[data-static]"].filter(Boolean).join(", "), locked: (id) => !!priced[id], scriptAttr: SCRIPT_ATTR };
}

/** A page file with its saved sections and card order (added, removed and moved) applied. */
export function expandPage(html: string, page: string): string {
  if (page in CHROME) return html;
  const state = getRepeats(page);
  return expandRepeats(applySections(html, page, state[SECTIONS_KEY]).html, page, repeatContext(page), { state }).html;
}

/** Saves a page's sections and card order; returns an error message if it can't be saved. */
export function savePageRepeats(page: string, state: RepeatState): string | undefined {
  if (page in CHROME) return;
  const { html, used } = applySections(fs.readFileSync(markupFile(page), "utf8"), page, state[SECTIONS_KEY]);
  return saveRepeats(page, html, repeatContext(page), state, used && { [SECTIONS_KEY]: used });
}
export { getRepeats };

/** Every editable field of a page, grouped by the page's sections (with the saved card order, or `state`). */
export function pageFields(page: string, state?: RepeatState): FieldGroup[] {
  const file = fs.readFileSync(markupFile(page), "utf8");
  const layout = state ?? (page in CHROME ? {} : getRepeats(page));
  const html = page in CHROME ? file : expandRepeats(applySections(file, page, layout[SECTIONS_KEY], true).html, page, repeatContext(page), { state: layout, mark: true }).html;
  const $ = cheerio.load(html, LOAD, false);
  const managed = [MANAGED[page], LIST_AREAS[page], "[data-static]"].filter(Boolean).join(", ");
  const groups = new Map<AnyNode, FieldGroup>();
  const order: FieldGroup[] = [];
  const seenCards = new Set<Element>();
  const sizes = new Map<Element, number>(); // fields per card
  const cardsOf = new Map<Field, Element[]>();
  const root = $.root().get(0)!;
  $("br").replaceWith(" "); // so "Fast Web Hosting<br>That Simply Works" reads with a space (blank pieces are not counted)

  // every section is listed, also one whose content is edited on another screen: it can still be removed
  $.root().children("[data-sec]").each((_, node) => {
    const key = $(node).attr("data-sec")!;
    const from = getPage(/^\+([a-z-]+)\./.exec(key)?.[1] ?? "");
    const added = from && adminName(from);
    const group: FieldGroup = {
      title: sectionTitle($, node as Element, order.length + 1),
      fields: [],
      sec: { key, added, removed: $(node).attr("data-off") !== undefined, removable: !!added || canRemove(page, key) },
    };
    groups.set(node, group);
    order.push(group);
  });

  $("[data-e]").each((_, node) => {
    const el = node as Element;
    if (managed && $(el).closest(managed).length) return;
    // the section this element sits in: the outermost element of the page (or the header/footer itself)
    let top: Element = el;
    while (top.parent && top.parent !== root && top.parent.type === "tag") top = top.parent as Element;
    if (page === "_nav" || page === "_foot") top = $.root().children().get(0) as Element;
    let group = groups.get(top);
    if (!group) {
      group = { title: sectionTitle($, top, order.length + 1), fields: [] };
      groups.set(top, group);
      order.push(group);
    }
    const gone = $(el).closest("[data-sgone]").get(0);
    if (gone && gone !== el) return; // inside a removed text: shown with it
    const own: Own | undefined = el.attribs["data-sg"]
      ? { gid: el.attribs["data-sg"], item: el.attribs["data-si"], canAdd: el.attribs["data-sx"] === "2", removed: gone === el }
      : undefined;
    const id = $(el).attr("data-e")!;
    const priced = !!(priceMap as Record<string, Record<string, string>>)[page]?.[id];
    // prices come from one place (Plans & Prices) or are worked out by the page script: not shown here at all
    if (priced || el.attribs["data-price"] !== undefined) return;
    const scripted = $(el).add($(el).parents()).toArray().some((x) => Object.keys((x as Element).attribs || {}).some((a) => SCRIPT_ATTR.test(a)));
    // texts the page script changes while it runs (demos, counters, timers) and copies hidden from visitors: not page text
    if (scripted || $(el).closest('[aria-hidden="true"]').length) return;
    const locked = priced || scripted;
    const lockedBy = priced ? ("prices" as const) : scripted ? ("script" as const) : undefined;
    const context = tidy($(el).text()).slice(0, 220);
    const cards: Element[] = []; // outermost first
    for (let a: AnyNode | null = el; a && a !== root; a = a.parent) if ((a as Element).attribs?.["data-rg"]) cards.unshift(a as Element);
    const inner = cards.length ? cards[cards.length - 1] : undefined;
    const firstInBlock = !!inner && !seenCards.has(inner);
    cards.forEach((c) => seenCards.add(c));
    const path: Step[] = cards.map((c) => {
      const twins = $(c).parent().children(`[data-rg="${c.attribs["data-rg"]}"]`).toArray();
      return { gid: c.attribs["data-rg"], item: c.attribs["data-ri"], pos: twins.indexOf(c), of: twins.length, size: 0, title: blockTitle($, c), editable: c.attribs["data-rx"] === "1" };
    });
    const before = group.fields.length;
    const where = path.length ? { path } : {};
    const finish = () => {
      if (own && group!.fields[before]) group!.fields[before].own = own;
      for (const c of cards) sizes.set(c, (sizes.get(c) ?? 0) + group!.fields.length - before);
      for (const f of group!.fields.slice(before)) cardsOf.set(f, cards);
    };
    if (el.tagName === "img") {
      group.fields.push({ key: `${id}:src`, kind: "image", value: decodeAttr($(el).attr("src") || ""), label: "Image", context, locked, lockedBy, ...where });
      group.fields.push({ key: `${id}:alt`, kind: "alt", value: decodeAttr($(el).attr("alt") || ""), label: "Image Description (for Google and screen readers)", context, locked, lockedBy, ...where });
      return finish();
    }
    if ($(el).attr("placeholder") !== undefined)
      group.fields.push({ key: `${id}:ph`, kind: "placeholder", value: decodeAttr($(el).attr("placeholder")!), label: "Hint Inside the Box", context, locked, lockedBy, ...where });
    const pieces = ownTexts(el);
    pieces.forEach((t, i) => {
      if (PRICE_ONLY.test(tidy(decode(t.data)))) return; // a bare price ("₹1,428") or its "/yr", "/mo" after it
      group!.fields.push({
        key: `${id}:${i}`,
        kind: "text",
        value: tidy(decode(t.data)),
        label: priced ? "Price" : roleLabel($, el, firstInBlock && i === 0),
        part: pieces.length > 1 ? `part ${i + 1} of ${pieces.length}` : undefined,
        context,
        locked,
        lockedBy,
        ...where,
      });
    });
    finish();
  });
  for (const [f, cards] of cardsOf) f.path = f.path?.map((s, i) => ({ ...s, size: sizes.get(cards[i]) ?? 1 }));
  for (const g of order) {
    if (g.sec) g.fields.push({ key: `@${g.sec.key}:class`, kind: "class", value: "", label: "Section Class", context: "", locked: false });
  }
  return order.filter((g) => g.fields.length);
}

export function sectionTitle($: cheerio.CheerioAPI, top: Element, n: number): string {
  if ($(top).is("header")) return "Header";
  if ($(top).is("footer")) return "Footer";
  const label = $(top).attr("aria-label") ?? $(top).children("section").attr("aria-label");
  const heading = tidy(decode($(top).find("h1, h2").first().text()));
  if ($(top).attr("id") === "top") return `Top of Page${heading ? ` — ${heading}` : ""}`;
  return heading || label || `Section ${n}`;
}

/* ---------------------------------------------------------------- saved changes */

export function getEdits(page: string): Map<string, string> {
  const rows = getDb().prepare("SELECT key, value FROM texts WHERE page = ?").all(page) as { key: string; value: string }[];
  return new Map(rows.map((r) => [r.key, r.value]));
}

/** Puts the saved changes of `page` into its markup (a page fragment, or the header/footer). */
export function applyEdits(html: string, page: string): string {
  const edits = getEdits(page);
  if (!edits.size) return html;
  const $ = cheerio.load(html, LOAD, false);
  const byId = new Map<string, [string, string][]>();
  for (const [key, value] of edits) {
    if (key.startsWith("@")) continue; // a section's classes: lib/sections.ts
    const [id, which] = key.split(":");
    if (!byId.has(id)) byId.set(id, []);
    byId.get(id)!.push([which, value]);
  }
  for (const [id, list] of byId) {
    const el = $(`[data-e="${id}"]`).get(0) as Element | undefined;
    if (!el) continue; // the element was removed from the page file: the old change no longer applies
    const pieces = ownTexts(el);
    for (const [which, value] of list) {
      if (which === "src") $(el).attr("src", value);
      else if (which === "alt") $(el).attr("alt", value);
      else if (which === "ph") $(el).attr("placeholder", value);
      else {
        const t = pieces[Number(which)];
        if (!t) continue;
        // keep the spaces around the piece: they separate it from the inner elements next to it
        const lead = t.data.match(/^\s*/)![0], trail = t.data.match(/\s*$/)![0];
        t.data = (lead ? " " : "") + encode(value) + (trail ? " " : "");
      }
    }
  }
  return $.html();
}

/** Checks the section classes among an editor's changes; returns what is wrong with the first bad one. */
export function checkClasses(page: string, changes: { key: string; value: string }[], state?: RepeatState): string | undefined {
  if (!changes.some((c) => c.key.startsWith("@"))) return;
  const now = new Map(changes.map((c) => [c.key, c.value]));
  const fields = pageFields(page, state ?? getRepeats(page)).flatMap((g) => g.fields);
  for (const f of fields) {
    if (f.kind !== "class" || !now.has(f.key)) continue;
    for (const c of cleanClass(now.get(f.key)!).split(" ")) {
      if (/["'<>`=&]/.test(c)) return `Section Class “${c}”: a class can't have quotes, <, >, = or &.`;
      if (c && usedByScript(c)) return `Section Class “${c}” is a name the website's own script uses. Choose another one.`;
    }
  }
}

/** Saves an editor's changes for one page. Values equal to the page file are removed (back to the original). */
export function saveEdits(page: string, changes: { key: string; value: string }[]): number {
  const fields = new Map(pageFields(page).flatMap((g) => g.fields).map((f) => [f.key, f]));
  const db = getDb();
  const del = db.prepare("DELETE FROM texts WHERE page = ? AND key = ?");
  const put = db.prepare(
    "INSERT INTO texts (page, key, value) VALUES (?, ?, ?) ON CONFLICT(page, key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')",
  );
  let n = 0;
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const { key, value } of changes) {
      const f = fields.get(key);
      if (!f || f.locked) continue;
      const v = f.kind === "image" ? value.trim() : f.kind === "class" ? cleanClass(value) : tidy(value);
      if (f.kind === "image" && v && !/^(\/media\/|\/assets\/|https:\/\/)/.test(v)) continue;
      if (v === f.value || (f.kind === "text" && !v)) del.run(page, key);
      else put.run(page, key, v);
      n++;
    }
    // texts of copied cards that are no longer on the page
    const leftover = (db.prepare("SELECT key FROM texts WHERE page = ? AND key LIKE '%~%'").all(page) as { key: string }[]).filter((r) => !fields.has(r.key));
    for (const r of leftover) del.run(page, r.key);
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
  return n;
}

/** Page title and description for search engines, as changed in the admin (or undefined). */
export function seoEdits(page: string): { title?: string; description?: string } {
  const e = getEdits(page);
  return { title: e.get("_title"), description: e.get("_desc") };
}

export function saveSeo(page: string, title: string, description: string, defaults: { title: string; description: string }) {
  const db = getDb();
  for (const [key, value, def] of [["_title", tidy(title), defaults.title], ["_desc", tidy(description), defaults.description]]) {
    if (!value || value === def) db.prepare("DELETE FROM texts WHERE page = ? AND key = ?").run(page, key);
    else
      db.prepare(
        "INSERT INTO texts (page, key, value) VALUES (?, ?, ?) ON CONFLICT(page, key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')",
      ).run(page, key, value);
  }
}

export function editCounts(): Map<string, { n: number; at: string }> {
  const rows = getDb()
    .prepare("SELECT page, count(*) AS n, max(updated_at) AS at FROM texts GROUP BY page")
    .all() as { page: string; n: number; at: string }[];
  return new Map(rows.map((r) => [r.page, { n: r.n, at: r.at }]));
}
