import fs from "node:fs";
import path from "node:path";
import * as cheerio from "cheerio";
import type { AnyNode } from "domhandler";
import { applyEdits } from "./content";
import { getDb } from "./db";
import { attr, encodeAttr, fresh, LOAD, own, replaceSeries, safeUrl, setAttr, setOwn } from "./markup";

/* The header and footer as the admin edits them in "Header & Footer": logo (an uploaded picture, or the text logo
   when there is none), the main menu and the footer link columns (add, remove, reorder) and their other texts.
   Read from the shared markup (content/tw/chrome, with any older text changes); once saved, stored as JSON in the
   site_parts table and written back into the markup on every render, changing only what differs. */

export type Link = { label: string; href: string };
export type HeaderData = {
  logo: string; // picture address; empty = the text logo
  logoText: string;
  logoAccent: string;
  menu: Link[];
  portal: Link;
  cta: Link;
  currencyTitle: string;
  regions: { name: string; note: string }[];
};
export type FooterData = {
  title: string;
  titleAccent: string;
  text: string;
  status: string;
  columns: { title: string; links: Link[] }[];
  payTitle: string;
  hours: string;
  copyright: string;
  backToTop: string;
  bigWord: string;
};
type Parts = { header: HeaderData; footer: FooterData };
export type Part = keyof Parts;

const FILE: Record<Part, [string, string]> = { header: ["nav.html", "_nav"], footer: ["foot.html", "_foot"] };
/** The size of the uploaded logo picture: as tall as the round logo mark, never wider than 220px. */
const LOGO_IMG = "logo-img block h-11.5 w-auto max-w-[220px] object-contain";

const source = (part: Part) => applyEdits(fs.readFileSync(path.join(process.cwd(), "content", "tw", "chrome", FILE[part][0]), "utf8"), FILE[part][1]);
const link = (a: cheerio.Cheerio<AnyNode>): Link => ({ label: own(a), href: attr(a, "href") });

/* ---------------------------------------------------------------- reading */

function readHeader($: cheerio.CheerioAPI): HeaderData {
  return {
    logo: attr($("a.logo img.logo-img"), "src"),
    logoText: own($(".logo-text")),
    logoAccent: own($(".logo-text .grad")),
    menu: $("nav.nav-links > a").map((_, a) => link($(a))).get(),
    portal: link($("a.portal")),
    cta: link($("a.nav-cta")),
    currencyTitle: own($(".cur-h")),
    regions: $(".cur-opt").map((_, o) => ({ name: own($(o).find(".cur-txt b")), note: own($(o).find(".cur-txt small")) })).get(),
  };
}

function readFooter($: cheerio.CheerioAPI): FooterData {
  return {
    title: own($(".foot-brand h3")),
    titleAccent: own($(".foot-brand h3 .grad")),
    text: own($(".foot-brand > p")),
    status: own($(".foot-status")),
    columns: $("nav.foot-cols > div").map((_, c) => ({ title: own($(c).children("b")), links: $(c).children("a").map((__, a) => link($(a))).get() })).get(),
    payTitle: own($(".foot-pay > b")),
    hours: own($(".foot-hours")),
    copyright: own($(".foot-base > span").first()),
    backToTop: own($(".foot-up")),
    bigWord: own($("[data-foot-word]")),
  };
}

/* ---------------------------------------------------------------- writing */

function setLink(a: cheerio.Cheerio<AnyNode>, l: Link) {
  setOwn(a, l.label);
  setAttr(a, "href", l.href || "#");
}

/** Rebuilds a run of links from `links`, each a copy of the link at the same place (or of the first one). */
function writeLinks($: cheerio.CheerioAPI, olds: AnyNode[], links: Link[], spare: cheerio.Cheerio<AnyNode>) {
  const news = links.map((l, i) => {
    const a = olds[i] ? $(olds[i]).clone() : fresh(spare.clone());
    setLink(a, l);
    a.removeAttr("aria-current");
    return a.get(0)!;
  });
  replaceSeries($, olds, news);
}

function writeHeader($: cheerio.CheerioAPI, d: HeaderData) {
  const logo = $("a.logo");
  const name = `${d.logoText}${d.logoAccent}`;
  if (d.logo) {
    const img = logo.find("img.logo-img");
    if (img.length) setAttr(img, "src", d.logo);
    else logo.html(`<img src="${encodeAttr(d.logo)}" alt="${encodeAttr(name)}" class="${LOGO_IMG}">`);
    setAttr(logo.find("img.logo-img"), "alt", name);
  } else {
    setOwn($(".logo-text"), d.logoText);
    setOwn($(".logo-text .grad"), d.logoAccent);
  }
  const menu = $("nav.nav-links > a").toArray();
  writeLinks($, menu, d.menu, $(menu[0]));
  setLink($("a.portal"), d.portal);
  setLink($("a.nav-cta"), d.cta);
  setOwn($(".cur-h"), d.currencyTitle);
  $(".cur-opt").each((i, o) => {
    if (!d.regions[i]) return;
    setOwn($(o).find(".cur-txt b"), d.regions[i].name);
    setOwn($(o).find(".cur-txt small"), d.regions[i].note);
  });
}

function writeFooter($: cheerio.CheerioAPI, d: FooterData) {
  setOwn($(".foot-brand h3"), d.title);
  setOwn($(".foot-brand h3 .grad"), d.titleAccent);
  setOwn($(".foot-brand > p"), d.text);
  setOwn($(".foot-status"), d.status);
  const cols = $("nav.foot-cols > div").toArray();
  const spare = $(cols[0]).children("a").first();
  const news = d.columns.map((c, i) => {
    const col = cols[i] ? $(cols[i]).clone() : fresh($(cols[0]).clone());
    setOwn(col.children("b"), c.title);
    writeLinks($, col.children("a").toArray(), c.links, spare);
    return col.get(0)!;
  });
  replaceSeries($, cols, news);
  setOwn($(".foot-pay > b"), d.payTitle);
  setOwn($(".foot-hours"), d.hours);
  setOwn($(".foot-base > span").first(), d.copyright);
  setOwn($(".foot-up"), d.backToTop);
  setOwn($("[data-foot-word]"), d.bigWord);
}

/** The round logo icon of the text logo (for the admin preview). */
export function logoMark(): string {
  return cheerio.load(source("header"), LOAD, false)(".logo-mark").html() ?? "";
}

/* ---------------------------------------------------------------- storage */

function saved<P extends Part>(part: P): Parts[P] | undefined {
  const row = getDb().prepare("SELECT data FROM site_parts WHERE part = ?").get(part) as { data: string } | undefined;
  return row ? JSON.parse(row.data) : undefined;
}

/** The header or footer for the editor: its current content, its content in the page files, and if it was changed. */
export function getPart<P extends Part>(part: P): { data: Parts[P]; original: Parts[P]; changed: boolean } {
  const $ = cheerio.load(source(part), LOAD, false);
  const original = (part === "header" ? readHeader($) : readFooter($)) as Parts[P];
  const s = saved(part);
  return { data: s ?? original, original, changed: !!s };
}

/** Writes the saved header or footer into its markup (the markup is returned as it is when nothing was saved). */
export function applyPart(html: string, part: Part): string {
  const s = saved(part);
  if (!s) return html;
  const $ = cheerio.load(html, LOAD, false);
  if (part === "header") writeHeader($, s as HeaderData);
  else writeFooter($, s as FooterData);
  return $.html();
}

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Checks and saves the header or footer. Returns the problems to fix, if any. */
export function savePart(part: Part, input: unknown): string[] {
  const r = (input ?? {}) as Record<string, unknown>;
  const errors: string[] = [];
  const linkOf = (v: unknown, where: string, required = true): Link => {
    const o = (v ?? {}) as Record<string, unknown>;
    const l = { label: str(o.label, 60), href: str(o.href, 300) };
    if (required && !l.label) errors.push(`${where}: the text is empty.`);
    if (l.href && !safeUrl(l.href)) errors.push(`${where}: the link should start with /, #, https:// or mailto:.`);
    return l;
  };
  const need = (v: string, what: string) => {
    if (!v) errors.push(`${what} is empty.`);
    return v;
  };
  let data: HeaderData | FooterData;
  if (part === "header") {
    const menu = Array.isArray(r.menu) ? r.menu.slice(0, 8) : [];
    if (!menu.length) errors.push("The menu needs at least one link.");
    const logo = str(r.logo, 500);
    if (logo && !/^(https:\/\/|\/)/.test(logo)) errors.push("The logo should be an uploaded picture or an https:// address.");
    const regions = Array.isArray(r.regions) ? r.regions : [];
    data = {
      logo,
      logoText: need(str(r.logoText, 40), "The logo text"),
      logoAccent: str(r.logoAccent, 40),
      menu: menu.map((m, i) => linkOf(m, `Menu link ${i + 1}`)),
      portal: linkOf(r.portal, "Client Portal button"),
      cta: linkOf(r.cta, "Main button"),
      currencyTitle: str(r.currencyTitle, 60),
      regions: regions.slice(0, 4).map((x) => ({ name: str((x as Link & { name: string }).name, 60), note: str((x as { note: string }).note, 60) })),
    };
  } else {
    const columns = Array.isArray(r.columns) ? r.columns.slice(0, 5) : [];
    if (!columns.length) errors.push("The footer needs at least one link column.");
    data = {
      title: need(str(r.title, 120), "The footer heading"),
      titleAccent: str(r.titleAccent, 80),
      text: str(r.text, 400),
      status: str(r.status, 60),
      columns: columns.map((c, i) => {
        const o = (c ?? {}) as Record<string, unknown>;
        const links = Array.isArray(o.links) ? o.links.slice(0, 10) : [];
        if (!links.length) errors.push(`Column ${i + 1} needs at least one link.`);
        return { title: need(str(o.title, 40), `Column ${i + 1}'s title`), links: links.map((l, j) => linkOf(l, `Column ${i + 1}, link ${j + 1}`)) };
      }),
      payTitle: str(r.payTitle, 60),
      hours: str(r.hours, 80),
      copyright: str(r.copyright, 120),
      backToTop: str(r.backToTop, 40),
      bigWord: str(r.bigWord, 30),
    };
  }
  if (errors.length) return [...new Set(errors)].slice(0, 8);
  const db = getDb();
  db.prepare("INSERT INTO site_parts (part, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(part) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at")
    .run(part, JSON.stringify(data), new Date().toISOString());
  return [];
}

/** Back to the header or footer in the page files (older text changes to it are removed too). */
export function restorePart(part: Part) {
  const db = getDb();
  db.prepare("DELETE FROM site_parts WHERE part = ?").run(part);
  db.prepare("DELETE FROM texts WHERE page = ?").run(FILE[part][1]);
}
