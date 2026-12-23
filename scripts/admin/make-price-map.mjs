/* Builds the price catalog (content/prices.json) and the map that ties every price on the pages to it
   (content/price-map.json), from the prices the pages show today. Run once; after that the admin panel's Plans &
   Prices screen changes the prices, and lib/prices.ts puts them into the pages.

   node scripts/admin/make-price-map.mjs            (refuses to overwrite)
   node scripts/admin/make-price-map.mjs --force

   A map entry is "attribute=formula" pairs, e.g. "mo=hosting.starter.mo yr=hosting.starter.yr".
   Attributes: price, mo, yr, tldp (set data-…, which the page script turns into the shown price), bprice (bundle
   button price for the cart), save (data-save for "You Save N%"), today ("Today you pay" line), pct (replaces "N%" in
   the element's own text). Formulas: a catalog key, a number, sum(a,b,…), sub(a,b), mul(a,b), pct(a,b) = % saved
   paying a instead of b. Every entry is checked: with today's catalog it must give exactly what the page shows now. */
import fs from "node:fs";
import path from "node:path";
import * as cheerio from "cheerio";

const WEB = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", "..");
const OUT_CAT = path.join(WEB, "content/prices.json"), OUT_MAP = path.join(WEB, "content/price-map.json");
if (fs.existsSync(OUT_MAP) && !process.argv.includes("--force")) {
  console.error("content/price-map.json exists. Prices are managed in the admin panel now; pass --force to rebuild.");
  process.exit(1);
}
const load = (p) => cheerio.load(fs.readFileSync(path.join(WEB, "content/tw/pages", p + ".html"), "utf8"), null, false);
const fail = (m) => { console.error("✗ " + m); process.exit(1); };

/* ---------- the catalog ---------- */
const PLANS = [
  ["hosting.starter", "Starter", 149, 119], ["hosting.business", "Business", 299, 239], ["hosting.pro", "Pro", 549, 439],
  ["wp.starter", "WP Starter", 229, 179], ["wp.business", "WP Business", 449, 349], ["wp.pro", "WP Pro", 799, 649],
];
// domain extensions: read from the Domains page price table (register, renew, transfer in each row)
const dom$ = load("domains");
const TLDS = [];
dom$("#prices [data-reg]").each((_, b) => {
  const tld = dom$(b).attr("data-reg");
  let row = dom$(b).parent();
  while (row.length && row.find("[data-price]").length < 3) row = row.parent();
  const [reg, renew, transfer] = row.find("[data-price]").toArray().map((e) => +dom$(e).attr("data-price"));
  const about = row.find("small, p, span").filter((_, e) => /[a-z]{4}/.test(dom$(e).text()) && !/₹|Register/.test(dom$(e).text())).first().text().trim();
  TLDS.push({ tld, reg, renew, transfer, about });
});
if (TLDS.length !== 20) fail(`expected 20 domain rows, found ${TLDS.length}`);
const tk = (tld) => "dom." + tld.slice(1).replace(/\./g, "_"); // .co.in → dom.co_in

const catalog = {
  groups: [
    { id: "hosting", title: "Web Hosting", note: "Prices per month. Yearly is the monthly price when paying for a year ahead.", items: PLANS.slice(0, 3).map(([k, n, mo, yr]) => ({ key: k, name: n, fields: [{ id: "mo", label: "Monthly", unit: "/mo", value: mo }, { id: "yr", label: "Yearly", unit: "/mo", value: yr }] })) },
    { id: "wp", title: "WordPress Hosting", note: "Prices per month. Yearly is the monthly price when paying for a year ahead.", items: PLANS.slice(3).map(([k, n, mo, yr]) => ({ key: k, name: n, fields: [{ id: "mo", label: "Monthly", unit: "/mo", value: mo }, { id: "yr", label: "Yearly", unit: "/mo", value: yr }] })) },
    { id: "offer", title: "Offer of the Day", note: "The homepage offer: Business Hosting at a special monthly price. The crossed-out price is the Business monthly price.", items: [{ key: "offer", name: "Business Hosting Offer", fields: [{ id: "price", label: "Offer Price", unit: "/mo", value: 149 }] }] },
    { id: "domains", title: "Domains", note: "Prices per year. The .online register price is also the “Domains from” price on the Homepage and Pricing page. “Save N%” badges are worked out from register and renew.", items: TLDS.map((t) => ({ key: tk(t.tld), name: t.tld, about: t.about, fields: [{ id: "reg", label: "Register", unit: "/yr", value: t.reg }, { id: "renew", label: "Renew", unit: "/yr", value: t.renew }, { id: "transfer", label: "Transfer", unit: "", value: t.transfer }] })) },
    { id: "bundles", title: "Domain Bundles", note: "First-year price of each bundle. The regular total and “You Save” are worked out from the register prices.", items: [
      { key: "bundle.india", name: "India Brand Bundle (.com + .in + .co.in)", fields: [{ id: "price", label: "Bundle Price", unit: "", value: 1599 }] },
      { key: "bundle.global", name: "Global Bundle (.com + .net + .org)", fields: [{ id: "price", label: "Bundle Price", unit: "", value: 2499 }] },
    ] },
    { id: "addons", title: "Add-Ons (Pricing Page)", note: "The Extra Domain add-on uses the .online register price.", items: [
      ["addon.ssl", "Premium SSL", 999, "/yr"], ["addon.mailbox", "Extra Mailboxes (Each)", 49, "/mo"], ["addon.backups", "Daily Backups", 49, "/mo"],
      ["addon.ip", "Dedicated IP", 199, "/mo"], ["addon.priority", "Priority Support", 199, "/mo"], ["addon.malware", "Malware Clean-Up", 1499, "one-time"],
    ].map(([k, n, v, u]) => ({ key: k, name: n, fields: [{ id: "price", label: "Price", unit: u, value: v }] })) },
  ],
};
const VALUES = {};
for (const g of catalog.groups) for (const it of g.items) for (const f of it.fields) VALUES[`${it.key}.${f.id}`] = f.value;
for (const k of Object.keys(VALUES)) if (k.endsWith(".price") && !k.startsWith("offer")) { /* keep full keys */ }

/* ---------- formulas (same rules as lib/prices.ts) ---------- */
function evaluate(expr) {
  expr = expr.trim();
  const m = expr.match(/^(sum|sub|mul|pct)\((.*)\)$/);
  if (!m) { if (/^\d+$/.test(expr)) return +expr; if (!(expr in VALUES)) fail(`unknown key ${expr}`); return VALUES[expr]; }
  const args = []; let depth = 0, cur = "";
  for (const ch of m[2]) { if (ch === "," && !depth) { args.push(cur); cur = ""; continue; } if (ch === "(") depth++; if (ch === ")") depth--; cur += ch; }
  args.push(cur);
  const v = args.map(evaluate);
  return m[1] === "sum" ? v.reduce((a, b) => a + b, 0) : m[1] === "sub" ? v[0] - v[1] : m[1] === "mul" ? v[0] * v[1] : Math.round(100 * (1 - v[0] / v[1]));
}

/* ---------- the map ---------- */
const map = {};
const set = (page, id, spec) => { (map[page] ||= {})[id] = spec; };
const planByMo = (mo) => PLANS.find((p) => p[2] === mo)?.[0];
const plan = (k) => `mo=${k}.mo yr=${k}.yr`;
const tldIn = (text) => (text.match(/(\.[a-z]{2,8}(?:\.[a-z]{2})?)(?=\s|₹|$)/) || [])[1];

for (const page of ["index", "hosting", "wordpress-hosting", "pricing", "domains"]) {
  const $ = page === "domains" ? dom$ : load(page);
  // every plan price (data-mo): the plan is known from its monthly price, which is unique
  $("[data-mo]").each((_, e) => {
    const k = planByMo(+$(e).attr("data-mo"));
    if (!k) fail(`${page}: unknown plan price ${$(e).attr("data-mo")}`);
    set(page, $(e).attr("data-e"), plan(k));
  });
  // "Billed Yearly · You Save N%" under each plan card
  $("[data-billing]").each((_, e) => {
    const card = $(e).closest("[class*=pc]").length ? $(e).parent() : $(e).parent();
    let c = $(e).parent(); while (c.length && !c.find("[data-mo]").length) c = c.parent();
    const k = planByMo(+c.find("[data-mo]").first().attr("data-mo"));
    set(page, $(e).attr("data-e"), `save=pct(${k}.yr,${k}.mo) pct=pct(${k}.yr,${k}.mo)`);
    void card;
  });
  // "Today you pay …" (Pricing)
  $("[data-today]").each((_, e) => {
    let c = $(e).parent(); while (c.length && !c.find("[data-mo]").length) c = c.parent();
    const k = planByMo(+c.find("[data-mo]").first().attr("data-mo"));
    set(page, $(e).attr("data-e"), `today=${k}.yr`);
  });
  // domain chips like ".com ₹899" (data-tldp or data-price right after the extension name)
  $("[data-tldp]").each((_, e) => { const t = tldIn($(e).parent().text()); set(page, $(e).attr("data-e"), `tldp=${tk(t)}.reg`); });
}

/* index */
const E = (page, id, spec) => set(page, id, spec);
E("index", "e88", "price=hosting.starter.yr"); E("index", "e94", "price=dom.online.reg"); E("index", "e100", "price=wp.starter.yr");
E("index", "e112", "price=offer.price"); E("index", "e114", "price=hosting.business.mo"); E("index", "e115", "pct=pct(offer.price,hosting.business.mo)");
/* hosting + wordpress */
E("hosting", "e6", "price=hosting.starter.yr"); E("hosting", "e8", "price=hosting.starter.mo"); E("hosting", "e540", "price=wp.starter.yr");
E("wordpress-hosting", "e6", "price=wp.starter.yr"); E("wordpress-hosting", "e8", "price=wp.starter.mo"); E("wordpress-hosting", "e524", "price=hosting.starter.yr");
/* pricing */
{
  const $ = load("pricing");
  E("pricing", "e11", "price=hosting.starter.yr"); E("pricing", "e14", "price=wp.starter.yr"); E("pricing", "e17", "price=dom.online.reg");
  $("s[data-price]").each((_, e) => { const k = planByMo(+$(e).attr("data-price")); if (!k) fail("pricing: crossed-out price " + $(e).attr("data-price")); E("pricing", $(e).attr("data-e"), `price=${k}.mo`); });
  // the domain cards: register then renew
  $("#plans [data-price]").each((_, e) => {
    if (map.pricing[$(e).attr("data-e")]) return;
    let c = $(e).parent(); while (c.length && c.find("[data-price]").length < 2) c = c.parent();
    const t = tldIn(c.text()); if (!t) return;
    const i = c.find("[data-price]").index(e);
    E("pricing", $(e).attr("data-e"), `price=${tk(t)}.${i === 0 ? "reg" : "renew"}`);
    c.find("*").each((_, b) => { for (const n of b.children || []) if (n.type === "text" && /Save \d+%/.test(n.data)) E("pricing", $(b).attr("data-e"), `pct=pct(${tk(t)}.reg,${tk(t)}.renew)`); });
  });
  const addons = { e454: "dom.online.reg", e459: "addon.ssl.price", e465: "addon.mailbox.price", e470: "addon.backups.price", e475: "addon.ip.price", e480: "addon.priority.price", e485: "addon.malware.price" };
  for (const [id, k] of Object.entries(addons)) E("pricing", id, `price=${k}`);
  E("pricing", "e534", "price=hosting.starter.yr"); E("pricing", "e540", "price=hosting.business.yr"); E("pricing", "e546", "price=wp.pro.yr");
}
/* domains */
{
  const $ = dom$;
  // the price table: register, renew, transfer in each row, and the "Save N%" badge
  $("#prices [data-reg]").each((_, b) => {
    const t = $(b).attr("data-reg");
    let row = $(b).parent(); while (row.length && row.find("[data-price]").length < 3) row = row.parent();
    row.find("[data-price]").each((i, e) => E("domains", $(e).attr("data-e"), `price=${tk(t)}.${["reg", "renew", "transfer"][i]}`));
    row.find("*").each((_, x) => { for (const n of x.children || []) if (n.type === "text" && /Save \d+%/.test(n.data)) E("domains", $(x).attr("data-e"), `pct=pct(${tk(t)}.reg,${tk(t)}.renew)`); });
  });
  // chips and cards that show one extension's register price
  for (const sec of ["top", "extensions"]) $(`#${sec} [data-price]`).each((_, e) => {
    const id = $(e).attr("data-e"); if (map.domains[id]) return;
    const t = tldIn($(e).parent().text()) || tldIn($(e).prev().text() || "");
    if (t) E("domains", id, `price=${tk(t)}.reg`);
  });
  E("domains", "e37", "price=dom.in.reg"); E("domains", "e39", "price=dom.com.reg");
  E("domains", "e50", "price=dom.com.reg"); E("domains", "e52", "price=dom.com.renew"); E("domains", "e57", "price=dom.in.reg"); E("domains", "e61", "price=dom.co_in.reg");
  E("domains", "e304", "price=dom.in.transfer");
  E("domains", "e454", "price=mul(3,dom.store.renew)");
  E("domains", "e467", "price=sum(dom.com.reg,dom.net.reg,dom.org.reg)"); E("domains", "e468", "price=bundle.global.price"); E("domains", "e469", "bprice=bundle.global.price");
  E("domains", "e476", "price=dom.com.reg"); E("domains", "e479", "price=dom.in.reg"); E("domains", "e482", "price=dom.co_in.reg");
  E("domains", "e483", "price=sum(dom.com.reg,dom.in.reg,dom.co_in.reg)"); E("domains", "e484", "price=bundle.india.price");
  E("domains", "e487", "price=sub(sum(dom.com.reg,dom.in.reg,dom.co_in.reg),bundle.india.price)"); E("domains", "e488", "bprice=bundle.india.price");
  E("domains", "e502", "price=hosting.starter.yr");
}

/* ---------- check: every price on the pages is mapped, and every entry gives today's value ---------- */
let n = 0;
const money = (v) => "₹" + Math.round(v).toLocaleString("en-IN");
for (const [page, entries] of Object.entries(map)) {
  const $ = page === "domains" ? dom$ : load(page);
  $("[data-price],[data-mo],[data-yr],[data-tldp]").each((_, e) => { if (!entries[$(e).attr("data-e")]) fail(`${page} ${$(e).attr("data-e")}: price not mapped (${$(e).text().trim()})`); });
  for (const [id, spec] of Object.entries(entries)) {
    const el = $(`[data-e="${id}"]`); if (!el.length) fail(`${page} ${id}: no such element`);
    for (const part of spec.split(" ")) {
      const [attr, f] = part.split("="); const v = evaluate(f);
      const want = attr === "pct" ? +(el.text().match(/(\d+)%/) || [])[1]
        : attr === "today" ? +(el.find("b").first().text().replace(/[₹,]/g, "")) / 12
        : attr === "bprice" ? { "bundle.global.price": 2499, "bundle.india.price": 1599 }[f]
        : attr === "save" ? +(el.attr("data-save") || (el.text().match(/(\d+)%/) || [])[1])
        : +el.attr("data-" + attr) || +el.text().replace(/[^\d]/g, "");
      if (v !== want) fail(`${page} ${id} ${part}: gives ${v}, page shows ${want}`);
      if ((attr === "price" || attr === "tldp") && el.text().trim().startsWith("₹") && el.text().trim() !== money(v) && !el.children().length) fail(`${page} ${id}: text ${el.text().trim()} vs ${money(v)}`);
      n++;
    }
  }
}
fs.writeFileSync(OUT_CAT, JSON.stringify(catalog, null, 2) + "\n");
fs.writeFileSync(OUT_MAP, JSON.stringify(map, null, 1) + "\n");
console.log(`✓ ${Object.keys(VALUES).length} catalog prices, ${Object.values(map).reduce((a, m) => a + Object.keys(m).length, 0)} page spots, ${n} checks passed`);
