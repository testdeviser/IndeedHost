import * as cheerio from "cheerio";
import type { Element, Text } from "domhandler";
import catalogFile from "@/content/prices.json";
import priceMap from "@/content/price-map.json";
import { getDb } from "./db";

/* Plans & prices: one catalog (content/prices.json, with the starting prices) that the admin panel changes
   (saved in the prices table). content/price-map.json ties every price on the pages to it (made by
   scripts/admin/make-price-map.mjs); applyPrices() writes the catalog into a page when it is rendered.
   All prices are in rupees; the page script still converts them when a visitor picks another currency. */

export type PriceField = { id: string; label: string; unit: string; value: number };
export type PriceItem = { key: string; name: string; about?: string; fields: PriceField[] };
export type PriceGroup = { id: string; title: string; note: string; items: PriceItem[] };

const CATALOG = catalogFile as { groups: PriceGroup[] };
const MAP = priceMap as Record<string, Record<string, string>>;

/** Every price key ("hosting.starter.mo", "dom.com.reg" …) with its starting value from the page files. */
const DEFAULTS: Record<string, number> = Object.fromEntries(
  CATALOG.groups.flatMap((g) => g.items.flatMap((it) => it.fields.map((f) => [`${it.key}.${f.id}`, f.value]))),
);

function saved(): Record<string, number> {
  const rows = getDb().prepare("SELECT key, value FROM prices").all() as { key: string; value: number }[];
  return Object.fromEntries(rows.filter((r) => r.key in DEFAULTS).map((r) => [r.key, r.value]));
}

/** The current price of every key. */
export function getPrices(): Record<string, number> {
  return { ...DEFAULTS, ...saved() };
}

/** The catalog with current values, for the admin screen. */
export function getCatalog(): { groups: (PriceGroup & { items: (PriceItem & { fields: (PriceField & { original: number })[] })[] })[] } {
  const now = getPrices();
  return {
    groups: CATALOG.groups.map((g) => ({
      ...g,
      items: g.items.map((it) => ({ ...it, fields: it.fields.map((f) => ({ ...f, original: f.value, value: now[`${it.key}.${f.id}`] })) })),
    })),
  };
}

/** Saves the catalog; values equal to the starting price are removed. Returns problems to fix, if any. */
export function savePrices(values: Record<string, unknown>): string[] {
  const errors: string[] = [];
  const clean: Record<string, number> = {};
  for (const [k, raw] of Object.entries(values)) {
    if (!(k in DEFAULTS)) continue;
    const v = Number(String(raw).replace(/[₹,\s]/g, ""));
    if (!Number.isInteger(v) || v < 0 || v > 10_000_000) errors.push(`${label(k)}: use a whole number of rupees.`);
    else clean[k] = v;
  }
  // yearly (paid ahead) should not cost more than monthly
  for (const g of CATALOG.groups) for (const it of g.items) {
    const mo = clean[`${it.key}.mo`], yr = clean[`${it.key}.yr`];
    if (mo !== undefined && yr !== undefined && yr > mo) errors.push(`${it.name}: the yearly price per month is higher than the monthly price.`);
  }
  if (errors.length) return errors;
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const del = db.prepare("DELETE FROM prices WHERE key = ?");
    const put = db.prepare("INSERT INTO prices (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value");
    for (const [k, v] of Object.entries(clean)) {
      if (v === DEFAULTS[k]) del.run(k);
      else put.run(k, v);
    }
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
  return [];
}

function label(key: string): string {
  for (const g of CATALOG.groups) for (const it of g.items) for (const f of it.fields) if (`${it.key}.${f.id}` === key) return `${it.name} ${f.label}`;
  return key;
}

/* ---------------------------------------------------------------- formulas, as in make-price-map.mjs */

function evaluate(expr: string, v: Record<string, number>): number {
  expr = expr.trim();
  const m = expr.match(/^(sum|sub|mul|pct)\((.*)\)$/);
  if (!m) return /^\d+$/.test(expr) ? +expr : (v[expr] ?? NaN);
  const args: string[] = [];
  let depth = 0, cur = "";
  for (const ch of m[2]) {
    if (ch === "," && !depth) { args.push(cur); cur = ""; continue; }
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    cur += ch;
  }
  args.push(cur);
  const n = args.map((a) => evaluate(a, v));
  if (m[1] === "sum") return n.reduce((a, b) => a + b, 0);
  if (m[1] === "sub") return n[0] - n[1];
  if (m[1] === "mul") return n[0] * n[1];
  return n[1] ? Math.max(0, Math.round(100 * (1 - n[0] / n[1]))) : 0;
}

/* ---------------------------------------------------------------- into the page */

const LOAD = { xml: { xmlMode: false, decodeEntities: false, lowerCaseAttributeNames: false, lowerCaseTags: false, recognizeSelfClosing: true } };
export const money = (v: number) => "₹" + Math.round(v).toLocaleString("en-IN");
const ownTexts = (el: Element) => el.children.filter((c): c is Text => c.type === "text");

/** Replaces the first match of `rx` in the element's own text (not its children's). */
function replaceOwn(el: Element, rx: RegExp, to: string) {
  for (const t of ownTexts(el)) if (rx.test(t.data)) { t.data = t.data.replace(rx, to); return; }
}

const PLAN_NAMES: Record<string, string> = {
  "hosting.starter": "Starter", "hosting.business": "Business", "hosting.pro": "Pro",
  "wp.starter": "WP Starter", "wp.business": "WP Business", "wp.pro": "WP Pro",
};
const HOME_TLDS = [".com", ".in", ".co.in", ".net", ".org", ".store", ".online", ".io"];

/** Writes the current prices into a page's markup (pages with no prices are returned as they are). */
export function applyPrices(html: string, page: string): string {
  const entries = MAP[page];
  if (!entries) return html;
  const v = getPrices();
  const changed = Object.keys(saved()).length > 0;
  const $ = cheerio.load(html, LOAD, false);
  if (changed) {
    for (const [id, spec] of Object.entries(entries)) {
      const el = $(`[data-e="${id}"]`).get(0) as Element | undefined;
      if (!el) continue;
      const parts = Object.fromEntries(spec.split(" ").map((p) => p.split("=") as [string, string]));
      const val = (attr: string) => evaluate(parts[attr], v);
      for (const attr of Object.keys(parts)) {
        const n = val(attr);
        if (!Number.isFinite(n)) continue;
        if (attr === "price" || attr === "tldp") {
          $(el).attr(`data-${attr}`, String(n));
          replaceOwn(el, /₹[\d,]+/, money(n));
        } else if (attr === "mo" || attr === "yr" || attr === "save" || attr === "bprice") {
          $(el).attr(`data-${attr}`, String(n));
        } else if (attr === "pct") {
          replaceOwn(el, /\d+%/, `${n}%`);
        } else if (attr === "today") {
          // "Today you pay <b>₹1,428</b> for 12 months + GST · Renews at ₹119/mo"
          const b = $(el).children("b").first();
          if (b.length) b.text(money(n * 12));
          replaceOwn(el, /₹[\d,]+/, money(n));
        }
      }
      // plan prices show the yearly price first (the pages open on yearly billing)
      if (parts.yr) replaceOwn(el, /₹[\d,]+/, money(val("yr")));
    }
  }
  // the page script's own copies of plan and domain prices (see scripts/admin/patch-ih-prices.mjs)
  const data = {
    plans: Object.fromEntries(Object.entries(PLAN_NAMES).map(([k, name]) => [name, { mo: v[`${k}.mo`], yr: v[`${k}.yr`] }])),
    tlds: Object.fromEntries(HOME_TLDS.map((t) => [t, v[`dom.${t.slice(1).replace(/\./g, "_")}.reg`]])),
  };
  $.root().append(`<script type="application/json" id="ihPrices">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`);
  return $.html();
}
