/* Gives every editable thing on the site pages a permanent id, data-e="e12", for the admin panel:
     - every element with text of its own (headings, paragraphs, buttons, list items, labels …)
     - every image (its picture and its description, alt)
     - every input with a placeholder
   The admin stores a change as (page, "e12:0") = new text, where 0 is which piece of the element's own text it is
   (an element like <h1>Find Your <span>Domain</span>.</h1> has two pieces of its own; the span has its own id).

   node scripts/admin/add-edit-ids.mjs

   Safe to run again (for example after adding a section by hand): elements that have an id keep it, new ones get
   the next free number. Never renumber or reuse ids: saved changes refer to them. */
import fs from "node:fs";
import path from "node:path";
import * as cheerio from "cheerio";

const WEB = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", "..");
const LOAD = { xml: { xmlMode: false, decodeEntities: false, lowerCaseAttributeNames: false, lowerCaseTags: false, recognizeSelfClosing: true } };
// [data-static] marks a block the admin must not offer for editing (e.g. decorative badges)
const SKIP_INSIDE = "svg, script, style, template, noscript, [data-static], [data-doc-body]";

const files = [
  ...fs.readdirSync(path.join(WEB, "content/tw/pages")).map((f) => `content/tw/pages/${f}`),
  "content/tw/chrome/nav.html",
  "content/tw/chrome/foot.html",
];

let total = 0;
for (const rel of files) {
  const file = path.join(WEB, rel);
  const src = fs.readFileSync(file, "utf8");
  const $ = cheerio.load(src, LOAD, false);
  let next = 1;
  $("[data-e]").each((_, el) => { next = Math.max(next, Number($(el).attr("data-e").slice(1)) + 1); });
  let added = 0;
  $("*").each((_, el) => {
    if (el.type !== "tag" || $(el).attr("data-e") || $(el).closest(SKIP_INSIDE).length) return;
    const ownText = el.children.some((c) => c.type === "text" && c.data.trim());
    const isImg = el.tagName === "img";
    const hasPlaceholder = $(el).attr("placeholder") !== undefined;
    if (!ownText && !isImg && !hasPlaceholder) return;
    $(el).attr("data-e", "e" + next++);
    added++;
  });
  if (added) fs.writeFileSync(file, $.html());
  total += added;
  console.log(`${rel.padEnd(36)} ${String(added).padStart(4)} new ids, ${String($("[data-e]").length).padStart(4)} in all`);
}
console.log(`done: ${total} new ids`);
