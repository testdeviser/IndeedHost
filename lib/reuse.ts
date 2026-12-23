import fs from "node:fs";
import * as cheerio from "cheerio";
import type { Element } from "domhandler";
import priceMap from "@/content/price-map.json";
import { fillHomeBlog } from "./blog";
import { applyEdits, managedAreas, markupFile, repeatContext, sectionTitle } from "./content";
import { applyLists } from "./lists";
import { LOAD } from "./markup";
import { adminName, editablePages, getPage } from "./pages";
import { applyPrices } from "./prices";
import { expandRepeats } from "./repeats";
import type { ReusablePage } from "./section-types";

/* Sections of one page shown on another one.

   A reused section is the section as it is on its own page now (its texts, cards, prices, FAQ, reviews and blog posts),
   in a wrapper that carries that page's classes, because some styles depend on them:
     <div class="page-hosting" data-reuse="hosting" data-key="faq">…</div>
   public/ih.js runs that page's script for the wrapper alone, so its tabs, sliders and forms work (see "Reused sections").
   Its texts get ids of their own, so they can be changed here without changing the original; a text that was not
   changed here keeps following the original. */

const load = (html: string) => cheerio.load(html, LOAD, false);
const keyOf = (s: Element) => s.attribs.id || (s.attribs.class ?? "").trim().split(/\s+/)[0];

/** Pages that offer their sections: not the legal pages and the blog post design, which are one long text. */
const SOURCES = new Set(["index", "hosting", "wordpress-hosting", "domains", "pricing", "support", "contact", "about", "customer-stories", "blog"]);
/** Left out: page banners, and lists that belong to their own page. */
const offered = (page: string, key: string) => SOURCES.has(page) && key !== "top" && !(page === "blog" && key === "posts");

/** A page with everything saved in the admin filled in, except its removed and added sections. */
function filled(page: string): string {
  const html = expandRepeats(fs.readFileSync(markupFile(page), "utf8"), page, repeatContext(page)).html;
  const done = applyPrices(applyLists(applyEdits(html, page), page), page);
  return page === "index" ? fillHomeBlog(done) : done;
}

/** One section of `page`, ready to be put into another page; `code` makes its ids different from the original's. */
export function reusedSection(page: string, key: string, code: string, into: string): string | undefined {
  const info = getPage(page);
  if (!info || !offered(page, key)) return;
  const $ = load(filled(page));
  const sec = $.root().children("section").toArray().find((s) => keyOf(s as Element) === key) as Element | undefined;
  if (!sec) return;
  const $sec = $(sec);

  // content that is edited on another screen (prices, FAQ, reviews, team, posts) can't be edited here either
  const managed = managedAreas(page);
  if (managed) $sec.find(managed).attr("data-static", "");
  const priced = (priceMap as Record<string, Record<string, string>>)[page] ?? {};
  $sec.find("[data-e]").each((_, el) => {
    const id = $(el).attr("data-e")!;
    if (priced[id.split("~")[0]]) $(el).attr("data-static", "");
    $(el).attr("data-e", `${id}~${code}`);
  });

  // links to other sections of its own page open that page, unless this page has such a section too
  const here = new Set(load(fs.readFileSync(markupFile(into), "utf8")).root().children("section").toArray().map((s) => (s as Element).attribs.id));
  $sec.find('a[href^="#"]').each((_, a) => {
    const id = $(a).attr("href")!.slice(1);
    if (id && id !== "top" && id !== key && !here.has(id) && !$sec.find(`[id="${id}"]`).length) $(a).attr("href", `${info.route}#${id}`);
  });

  // drawings the section uses (gauge colours) are kept at the start of its page
  const defs = $.root().children("svg").toArray().map((x) => $.html(x)).join("");
  return `<div class="${info.pageClass}" data-reuse="${page}" data-key="${key}">${defs}${$.html($sec)}</div>`;
}

/** Every section that can be reused, by page, for the page editor. */
export function reusablePages(): ReusablePage[] {
  return editablePages().filter((p) => SOURCES.has(p.slug)).map((p) => {
    const $ = load(applyEdits(fs.readFileSync(markupFile(p.slug), "utf8"), p.slug));
    $("br").replaceWith(" ");
    const sections = ($.root().children("section").toArray() as Element[])
      .map((s, i) => ({ key: keyOf(s), title: sectionTitle($, s, i + 1), at: `${p.route}${s.attribs.id ? `#${s.attribs.id}` : ""}` }))
      .filter((s) => offered(p.slug, s.key));
    return { page: p.slug, name: adminName(p), sections };
  });
}
