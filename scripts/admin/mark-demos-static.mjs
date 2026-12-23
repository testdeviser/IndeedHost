// Marks animated demos and interactive widgets as fixed ([data-static]) so the page editor leaves them out.
// Safe to run again: elements already marked are skipped. Edits the page files in place, keeping their formatting.
import fs from "node:fs";
import path from "node:path";
import { load } from "cheerio";

const DIR = path.join(process.cwd(), "content/tw/pages");
const COMPARE = [".cmp-tools", ".cmp-float", ".cmp-hl"];
const HOSTING = [".hd-stage", ".toggle", ".mig-demo", ".spd-card", ".ss", ".pf-res", ".st-progress", ...COMPARE];
const DEMOS = {
  index: [".stage", ".search-wrap", ".od-right", ".toggle", ".bk-list", ".toast", ".wp-box", ".scan", ".scan-note", ".chat", ".gauge", ".dash",
    ".cmp-pick", "form.search", ".mig-demo", ".pr-stage", ".dm-bar", ".dm-suggest", ".st-progress", ".tm-modal", ...COMPARE],
  hosting: HOSTING,
  "wordpress-hosting": HOSTING,
  domains: [".dx-stage", ".ss", ".dx-bundle"],
  pricing: [".pr-tabs-bar", ".pr-bill", ".pr-cmp-bar", ...COMPARE],
  support: [".ns-stage"],
  "customer-stories": [".tm-modal"],
  blog: [".nb-empty"],
};

for (const [page, sels] of Object.entries(DEMOS)) {
  const file = path.join(DIR, `${page}.html`);
  let html = fs.readFileSync(file, "utf8");
  const $ = load(html, { xml: { xmlMode: false, decodeEntities: false } }, false);
  let n = 0;
  for (const sel of sels) {
    const found = $(sel).filter((_, el) => !$(el).closest("[data-static]").length);
    if (!$(sel).length) console.warn(`  ${page}: nothing matches ${sel}`);
    found.each((_, el) => {
      // mark the opening tag in the source text, so the rest of the file stays byte-for-byte the same
      // (the first such tag not marked yet: twins with the same classes are marked one after another)
      const open = new RegExp(`<${el.tagName}(\\s[^>]*?)?\\sclass="${(el.attribs.class || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`, "g");
      const at = [...html.matchAll(open)].find((m) => !m[0].includes("data-static"))?.index ?? -1;
      if (at < 0) throw new Error(`${page}: can't find ${sel}`);
      html = html.slice(0, at) + html.slice(at).replace(`<${el.tagName}`, `<${el.tagName} data-static`);
      $(el).attr("data-static", "");
      n++;
    });
  }
  fs.writeFileSync(file, html);
  console.log(`${page}: ${n} blocks marked`);
}
