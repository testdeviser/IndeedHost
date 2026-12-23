import fs from "node:fs";
import path from "node:path";
import * as cheerio from "cheerio";
import type { AnyNode, Element } from "domhandler";
import { articleStyles, slugify } from "./blog";
import { getDb } from "./db";
import { LOAD, decode, encode, encodeAttr, tidy } from "./markup";

/* The legal pages (Terms, Privacy, Refund, Cookie) are simple documents, like a blog post: a title, a short intro,
   a "Last Updated" date and the policy text, written in the admin panel with a rich text editor.

   The page file (content/tw/pages/<slug>.html) holds the original text in data-doc-title, data-doc-intro,
   data-doc-date and data-doc-body. Changes are saved in the texts table under the keys _doc_title, _doc_intro,
   _doc_date and _doc_body; nothing saved means the page file's text ("write only what differs").

   The policy text is kept as plain HTML with no classes: headings (h2, h3), paragraphs, bold, italic, links,
   bullet and numbered lists, highlight boxes (blockquote), tables and the coloured table labels
   (span.lg-yes / lg-no / lg-free). cleanDocHtml() throws away everything else, so pasted text can't break the page.
   docBodyHtml() adds the site's article styles when the page is shown. */

export const DOC_PAGES = ["terms-of-service", "privacy-policy", "refund-policy", "cookie-policy"];
export const isDocPage = (slug: string) => DOC_PAGES.includes(slug);

export type Doc = { title: string; intro: string; date: string; body: string };
const KEYS: Record<keyof Doc, string> = { title: "_doc_title", intro: "_doc_intro", date: "_doc_date", body: "_doc_body" };
export const MAX_BODY = 300_000;

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** "2026-12-21" → "December 21, 2026" */
export function longDate(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}
export const validDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

/** The page file's own title, intro, date and text. */
export function docDefaults(slug: string): Doc {
  const file = fs.readFileSync(path.join(process.cwd(), "content", "tw", "pages", `${slug}.html`), "utf8");
  const $ = cheerio.load(file, LOAD, false);
  return {
    title: tidy(decode($("[data-doc-title]").html() ?? "")),
    intro: tidy(decode($("[data-doc-intro]").html() ?? "")),
    date: $("[data-doc-date]").attr("datetime") ?? "",
    body: cleanDocHtml($("[data-doc-body]").html() ?? ""),
  };
}

/** The document as the website shows it: the saved version of each part, else the page file's. */
export function getDoc(slug: string): Doc & { changed: boolean } {
  const doc = docDefaults(slug);
  const rows = getDb().prepare("SELECT key, value FROM texts WHERE page = ? AND key LIKE '\\_doc\\_%' ESCAPE '\\'").all(slug) as { key: string; value: string }[];
  for (const r of rows) {
    const k = (Object.keys(KEYS) as (keyof Doc)[]).find((x) => KEYS[x] === r.key);
    if (k) doc[k] = r.value;
  }
  return { ...doc, changed: rows.length > 0 };
}

/** Saves the parts that differ from the page file and forgets the rest. */
export function saveDoc(slug: string, doc: Doc) {
  const defaults = docDefaults(slug);
  const db = getDb();
  for (const k of Object.keys(KEYS) as (keyof Doc)[]) {
    if (doc[k] === defaults[k]) db.prepare("DELETE FROM texts WHERE page = ? AND key = ?").run(slug, KEYS[k]);
    else
      db.prepare(
        "INSERT INTO texts (page, key, value) VALUES (?, ?, ?) ON CONFLICT(page, key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')",
      ).run(slug, KEYS[k], doc[k]);
  }
}

/** Back to the page file's text. */
export function restoreDoc(slug: string) {
  getDb().prepare("DELETE FROM texts WHERE page = ? AND key LIKE '\\_doc\\_%' ESCAPE '\\'").run(slug);
}

/* ---------------------------------------------------------------- cleaning (allow-list) */

const BLOCKS = new Set(["h2", "h3", "p", "ul", "ol", "blockquote", "table"]);
const RENAME: Record<string, string> = { strong: "b", i: "em", h1: "h2", h4: "h3", h5: "h3", h6: "h3", tfoot: "tbody" };
const DROP = new Set(["script", "style", "svg", "iframe", "object", "embed", "noscript", "template", "head", "title", "meta", "link", "img", "video", "audio", "canvas", "form", "input", "button", "select", "textarea"]);
const LABELS = ["lg-yes", "lg-no", "lg-free"];
const safeHref = (u: string) => (/^(https?:\/\/|\/|#|mailto:|tel:)/i.test(u.trim()) ? u.trim() : "");

/** Turns any HTML (the editor's, or text pasted from Word or Google Docs) into the plain document HTML. */
export function cleanDocHtml(html: string): string {
  const $ = cheerio.load(String(html).slice(0, MAX_BODY * 2), null, false);
  // inline content of one element; inBlock = inside a paragraph-like element, where blocks become line breaks
  const inline = (nodes: AnyNode[]): string =>
    nodes
      .map((n) => {
        if (n.type === "text") return encode(n.data.replace(/\s+/g, " "));
        if (n.type !== "tag") return "";
        const el = n as Element;
        const tag = RENAME[el.tagName] ?? el.tagName;
        if (DROP.has(tag)) return "";
        const kids = inline(el.children);
        if (tag === "br") return "<br>";
        if (tag === "b" || tag === "em" || tag === "code") return kids.trim() ? `<${tag}>${kids}</${tag}>` : kids;
        if (tag === "a") {
          const href = safeHref($(el).attr("href") ?? "");
          return href && kids.trim() ? `<a href="${encodeAttr(href)}">${kids}</a>` : kids;
        }
        if (tag === "span") {
          const label = LABELS.find((c) => $(el).hasClass(c));
          if (label) return `<span class="${label}">${kids}</span>`;
          // Google Docs marks bold and italic with styles on spans
          const style = ($(el).attr("style") ?? "").replace(/\s/g, "");
          let out = kids;
          if (/font-weight:(bold|[6-9]00)/.test(style) && out.trim()) out = `<b>${out}</b>`;
          if (/font-style:italic/.test(style) && out.trim()) out = `<em>${out}</em>`;
          return out;
        }
        // a block inside inline content (e.g. a paragraph inside a list item): keep its text, on its own line
        if (["p", "div", "h1", "h2", "h3", "blockquote", "li", "tr"].includes(tag)) return kids.trim() ? `${kids}<br>` : "";
        return kids;
      })
      .join("");
  const trimBr = (s: string) => s.replace(/^(\s|<br>)+|(\s|<br>)+$/g, "").trim();

  const list = (el: Element, tag: string): string => {
    const items = el.children
      .filter((c): c is Element => c.type === "tag")
      .map((li) => {
        if (li.tagName === "ul" || li.tagName === "ol") return list(li, li.tagName); // a list right inside a list
        const nested = li.children.filter((c): c is Element => c.type === "tag" && (c.tagName === "ul" || c.tagName === "ol"));
        const text = trimBr(inline(li.children.filter((c) => !nested.includes(c as Element))));
        const sub = nested.map((n) => list(n, n.tagName)).join("");
        return text || sub ? `<li>${text}${sub}</li>` : "";
      })
      .join("");
    return items ? `<${tag}>${items}</${tag}>` : "";
  };
  const table = (el: Element): string => {
    const rows = $(el).find("tr").toArray() as Element[];
    const cells = (tr: Element) =>
      tr.children
        .filter((c): c is Element => c.type === "tag" && (c.tagName === "td" || c.tagName === "th"))
        .map((c) => `<${c.tagName}>${trimBr(inline(c.children))}</${c.tagName}>`)
        .join("");
    const head = rows.filter((r) => $(r).parent().is("thead") || (r === rows[0] && $(r).children("th").length && !$(r).children("td").length));
    const body = rows.filter((r) => !head.includes(r));
    if (!rows.length) return "";
    return `<table>${head.length ? `<thead>${head.map((r) => `<tr>${cells(r)}</tr>`).join("")}</thead>` : ""}<tbody>${body.map((r) => `<tr>${cells(r)}</tr>`).join("")}</tbody></table>`;
  };

  const out: string[] = [];
  let loose: AnyNode[] = []; // inline content between blocks becomes a paragraph
  const flush = () => {
    const p = trimBr(inline(loose));
    if (p) out.push(`<p>${p}</p>`);
    loose = [];
  };
  const ids = new Set<string>();
  const walk = (nodes: AnyNode[]) => {
    for (const n of nodes) {
      if (n.type !== "tag") {
        loose.push(n);
        continue;
      }
      const el = n as Element;
      const tag = RENAME[el.tagName] ?? el.tagName;
      if (DROP.has(tag)) continue;
      if (BLOCKS.has(tag)) {
        flush();
        if (tag === "ul" || tag === "ol") out.push(list(el, tag));
        else if (tag === "table") out.push(table(el));
        else {
          const text = trimBr(inline(el.children));
          if (!text) continue;
          let id = "";
          if (tag === "h2") {
            const want = ($(el).attr("id") ?? "").toLowerCase().replace(/[^a-z0-9-]/g, "");
            if (want && !ids.has(want)) {
              id = want;
              ids.add(want);
            }
          }
          out.push(`<${tag}${id ? ` id="${id}"` : ""}>${text}</${tag}>`);
        }
      } else if (["div", "section", "article", "main", "header", "footer", "aside", "nav", "figure", "body", "html", "center"].includes(tag)) {
        flush();
        walk(el.children); // a wrapper: look inside
      } else loose.push(el);
    }
  };
  walk($.root().get(0)!.children);
  flush();
  return out.join("\n");
}

/* ---------------------------------------------------------------- showing it on the site */

// the legal pages' own looks (tables, highlight boxes, links, labels); the rest is the blog article's
const LOOK = {
  tableWrap: "mt-2 mr-0 mb-7 ml-0 overflow-x-auto rounded-[18px] [border-width:1px] [border-style:solid] [border-color:#F0E6E2]",
  table: "w-full [border-collapse:collapse] text-[15px] leading-[1.55]",
  th: "py-3.5 px-4.5 [background:#FFF6F2] text-left text-[13px] tracking-[.06em] uppercase font-semibold text-muted",
  td: "py-3.5 px-4.5 [border-top-width:1px] [border-top-style:solid] [border-top-color:#F3ECEA] [vertical-align:top] first:font-semibold first:text-ink",
  note: "py-4.5 px-5.5 mt-0 mr-0 mb-6 ml-0 rounded-[16px] [background:#FFF6F2] [border-left-width:3px] [border-left-style:solid] [border-left-color:#F08A4B] text-[16px] leading-[1.7]",
  a: "text-violet font-medium [text-decoration:underline] [&]:[text-decoration-color:rgba(124,58,237,.3)] [text-underline-offset:3px] [transition:text-decoration-color_.2s] hover:[text-decoration-color:var(--violet)]",
  code: "py-0.5 px-[7px] rounded-[6px] [background:#F3ECFF] text-[15px] text-violet",
  "lg-yes": "lg-yes py-0.5 px-2.5 rounded-[999px] inline-block text-[13px] font-semibold whitespace-nowrap [background:#E8F7EE] text-[#16803C]",
  "lg-no": "lg-no py-0.5 px-2.5 rounded-[999px] inline-block text-[13px] font-semibold whitespace-nowrap [background:#FDECEC] text-[#C2343B]",
  "lg-free": "lg-free py-0.5 px-2.5 rounded-[999px] inline-block text-[13px] font-semibold whitespace-nowrap [background:#F3ECFF] text-violet",
};

/** The document HTML with the site's article styles, and an id on every main heading (for links to a section). */
export function docBodyHtml(clean: string): string {
  const { cls } = articleStyles();
  const $ = cheerio.load(clean, null, false);
  const first = "first:mt-0";
  const ids = new Set($("h2[id]").toArray().map((h) => $(h).attr("id")!));
  $("h2").each((_, h) => {
    if (!$(h).attr("id")) {
      const base = slugify($(h).text()) || "section";
      let id = base, n = 2;
      while (ids.has(id)) id = `${base}-${n++}`;
      ids.add(id);
      $(h).attr("id", id);
    }
    $(h).attr("class", `${first} ${cls.h2 ?? ""}`);
  });
  $("h3").attr("class", `${first} ${cls.h3 ?? ""}`);
  $("p").attr("class", `${first} ${cls.p ?? ""}`);
  $("ul").attr("class", `${first} ${cls.ul ?? ""}`);
  $("ol").attr("class", `${first} ${cls.ol ?? ""}`);
  $("li").attr("class", cls.li ?? "");
  $("b").attr("class", cls.b ?? "");
  $("a").attr("class", LOOK.a);
  $("a[href^='http']").each((_, a) => {
    if (!/indeedhost\.com/.test($(a).attr("href")!)) $(a).attr("target", "_blank").attr("rel", "noopener");
  });
  $("code").attr("class", LOOK.code);
  for (const k of LABELS) $(`span.${k}`).attr("class", LOOK[k as keyof typeof LOOK]);
  $("blockquote").each((_, q) => {
    q.tagName = "div";
    $(q).attr("class", `lg-note ${LOOK.note}`);
  });
  $("table").each((_, t) => {
    $(t).attr("class", LOOK.table);
    $(t).find("th").attr("class", LOOK.th);
    $(t).find("td").attr("class", LOOK.td);
    $(t).wrap(`<div class="${first} ${LOOK.tableWrap}"></div>`);
  });
  return $.html();
}

export function readMinutes(clean: string): number {
  const words = cheerio.load(clean, null, false).root().text().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

/** Puts the saved title, intro, date and text into the page. */
export function fillDocPage(html: string, slug: string): string {
  const doc = getDoc(slug);
  const $ = cheerio.load(html, LOAD, false);
  $("[data-doc-title]").text(doc.title);
  $(".np-crumb a[aria-current]").last().text(doc.title);
  $("[data-doc-intro]").text(doc.intro);
  if (validDate(doc.date)) $("[data-doc-date]").attr("datetime", doc.date).text(longDate(doc.date));
  $("[data-doc-read]").text(`${readMinutes(doc.body)} Min Read`);
  $("[data-doc-body]").html(`\n${docBodyHtml(doc.body)}\n  `);
  return $.html();
}
