import fs from "node:fs";
import * as cheerio from "cheerio";
import type { AnyNode, Element, Text } from "domhandler";
import { applyEdits, markupFile } from "./content";
import { getDb } from "./db";
import { attr, decode, encode, fresh, LOAD, own, replaceSeries, safeUrl, setAttr, setOwn, tidy } from "./markup";

/* FAQ, reviews and team: lists the admin can add to, remove from and reorder ("FAQ, Reviews & Team").
   Each list is read from its page (the page file with the admin's text changes), so until it is saved the
   page shows exactly what it always did. A saved list is stored as JSON (lists table) and rebuilt into the page
   on every render: each item is a copy of the original element it came from (`_id` "o3" = the 4th original) or,
   for a new item, of the list's first element, with only the fields that differ written into it. */

export { safeUrl };

export type Item = Record<string, string> & { _id: string; _kind?: string };
export type Option = { value: string; label: string };
export type FieldType = "text" | "textarea" | "md" | "image" | "select" | "multi" | "stars" | "url" | "color";
export type ListField = {
  key: string;
  label: string;
  type: FieldType;
  help?: string;
  required?: boolean;
  kinds?: string[]; // only for these kinds of item (video stories)
  wide?: boolean;
};
export type ListMeta = {
  id: string;
  title: string;
  group: "FAQ" | "Reviews" | "Team";
  where: string;
  path: string; // where to see it on the site
  noun: string;
  plural?: string;
  kinds?: Option[];
  groupBy?: string; // the editor shows the items under this field's options (FAQ page categories)
  fields: ListField[];
};
type ListDef = ListMeta & {
  page: string;
  read($: cheerio.CheerioAPI): { items: Item[]; options: Record<string, Option[]> };
  write($: cheerio.CheerioAPI, items: Item[], options: Record<string, Option[]>): void;
};

/** The original element for an item ("o3" → the 4th one), or undefined for a new item. */
const original = <T>(list: T[], item: Item) => {
  const m = /^o(\d+)$/.exec(item._id);
  return m ? list[+m[1]] : undefined;
};

/* ---------------------------------------------------------------- answers: a little Markdown */

type Styles = { p?: string; ul?: string; li?: string; b?: string; a?: string };

/** Answer markup → text: paragraphs separated by a blank line, "- " lines for a list, **bold**, [link](address). */
function toMd($: cheerio.CheerioAPI, box: cheerio.Cheerio<AnyNode>): string {
  const inline = (el: AnyNode): string => {
    if (el.type === "text") return decode((el as Text).data);
    if (el.type !== "tag") return "";
    const e = el as Element, inner = e.children.map(inline).join("");
    if (e.name === "b" || e.name === "strong") return `**${inner}**`;
    if (e.name === "a") return `[${inner}](${decode(e.attribs.href ?? "")})`;
    if (e.name === "br") return "\n";
    return inner;
  };
  const blocks: string[] = [];
  box.children("p, ul").each((_, el) => {
    if (el.name === "ul") blocks.push($(el).children("li").map((__, li) => "- " + tidy(inline(li))).get().join("\n"));
    else blocks.push(inline(el).split("\n").map(tidy).join("\n"));
  });
  return blocks.join("\n\n");
}

function fromMd(md: string, s: Styles): string {
  const cls = (c?: string) => (c ? ` class="${c}"` : "");
  const inline = (text: string) =>
    encode(text)
      .replace(/\*\*(.+?)\*\*/g, (_, b) => `<b${cls(s.b)}>${b}</b>`)
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => (safeUrl(decode(u)) ? `<a href="${u.replace(/"/g, "&quot;")}"${cls(s.a)}>${t}</a>` : t))
      .replace(/\n/g, "<br>");
  return md
    .replace(/\r/g, "")
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b) => {
      const lines = b.split("\n").map((l) => l.trim());
      if (lines.every((l) => /^[-*] /.test(l))) return `<ul${cls(s.ul)}>${lines.map((l) => `<li${cls(s.li)}>${inline(l.slice(2).trim())}</li>`).join("")}</ul>`;
      return `<p${cls(s.p)}>${inline(lines.join("\n"))}</p>`;
    })
    .join("");
}

/** Replaces the answer paragraphs/lists in `box`, leaving anything after them (a link) in place. */
function setAnswer($: cheerio.CheerioAPI, box: cheerio.Cheerio<AnyNode>, md: string, styles: Styles) {
  if (toMd($, box) === md) return;
  box.children("p, ul").remove();
  box.prepend(fromMd(md, styles));
}

/** The look of answer paragraphs, lists and bold text, taken from the page (and the homepage FAQ for lists). */
function stylesFrom($: cheerio.CheerioAPI, box: string): Styles {
  const pick = (sel: string, $$ = $) => $$(`${box} ${sel}`).first().attr("class");
  let s: Styles = { p: pick("p"), ul: pick("ul"), li: pick("li"), b: pick("b"), a: pick("p a") };
  if (!s.ul || !s.b) {
    const home = cheerio.load(fs.readFileSync(markupFile("index"), "utf8"), LOAD, false);
    const h = (sel: string) => home(`template[data-fa] .fa-body ${sel}`).first().attr("class");
    s = { ...s, ul: s.ul ?? h("ul"), li: s.li ?? h("li"), b: s.b ?? h("b") };
  }
  return s;
}

/* ---------------------------------------------------------------- FAQ in a page section (question list + answer panel) */

function sectionFaq(id: string, page: string, title: string, where: string, path: string, searchWords: boolean): ListDef {
  const linkFields: ListField[] = [
    { key: "link", label: "Button Text", type: "text", help: "The link under the answer. Leave empty for no link." },
    { key: "href", label: "Button Link", type: "url", help: "A page (/pricing), a section of this page (#plans) or a full address." },
  ];
  return {
    id, page, title, where, path, group: "FAQ", noun: "Question",
    fields: [
      { key: "q", label: "Question", type: "text", required: true, wide: true },
      { key: "a", label: "Answer", type: "md", required: true, wide: true },
      { key: "cat", label: "Topic", type: "select", required: true },
      ...(searchWords ? [{ key: "k", label: "Search Words", type: "text" as const, help: "Extra words people might type in the FAQ search. Optional." }] : []),
      ...linkFields,
    ],
    read($) {
      const cat = $(".faq-cats .fc").not('[data-cat="all"]').map((_, c) => ({ value: $(c).attr("data-cat")!, label: own($(c)) })).get();
      const tpls = $("template[data-fa]").toArray();
      const items = $("#faqList > .fq").map((i, b): Item => {
        const t = $(tpls[i]), link = t.find(".fa-link");
        return {
          _id: `o${i}`,
          q: own($(b).find(".fq-t")),
          a: toMd($, t.find(".fa-body")),
          cat: $(b).attr("data-cat") ?? "",
          ...(searchWords ? { k: attr($(b), "data-k") } : {}),
          link: link.length ? own(link) : "",
          href: link.length ? attr(link, "href") : "",
        };
      }).get();
      return { items, options: { cat } };
    },
    write($, items, options) {
      const btns = $("#faqList > .fq").toArray(), tpls = $("template[data-fa]").toArray();
      const styles = stylesFrom($, "template[data-fa] .fa-body");
      const linkTpl = fresh($(tpls[0]).find(".fa-link").first().clone());
      const label = (v: string) => options.cat.find((o) => o.value === v)?.label ?? v;
      const newB: AnyNode[] = [], newT: AnyNode[] = [];
      items.forEach((it, i) => {
        const ob = original(btns, it), ot = original(tpls, it);
        const b = $(ob ?? btns[0]).clone(), t = $(ot ?? tpls[0]).clone();
        if (!ob) fresh(b);
        setAttr(b, "id", `fq-${i}`);
        setAttr(b, "data-cat", it.cat);
        if (searchWords) setAttr(b, "data-k", it.k ?? "");
        setOwn(b.find(".fq-n"), String(i + 1).padStart(2, "0"));
        setOwn(b.find(".fq-t"), it.q);
        setAttr(t, "data-fa", String(i));
        setOwn(t.find(".fa-tag"), label(it.cat));
        setOwn(t.find(".fa-q"), it.q);
        setAnswer($, t.find(".fa-body"), it.a, styles);
        let link = t.find(".fa-link");
        if (!it.link) link.remove();
        else {
          if (!link.length) t.append(link = linkTpl.clone());
          setOwn(link, it.link);
          setAttr(link, "href", it.href || "#");
        }
        newB.push(b.get(0)!);
        newT.push(t.get(0)!);
      });
      replaceSeries($, btns, newB);
      replaceSeries($, tpls, newT);
      // "Where Do I Find This?" links open a question by its number
      $("[data-faq-go]").each((_, a) => {
        const at = items.findIndex((it) => it._id === `o${$(a).attr("data-faq-go")}`);
        if (at >= 0) $(a).attr("data-faq-go", String(at));
        else $(a).removeAttr("data-faq-go");
      });
    },
  };
}

/* ---------------------------------------------------------------- the FAQ page (questions grouped by topic) */

const faqPage: ListDef = {
  id: "faq-page", page: "faq", title: "Help & FAQ Page", where: "All questions on the Help & FAQ page, by topic", path: "/faq",
  group: "FAQ", noun: "Question", groupBy: "cat",
  fields: [
    { key: "q", label: "Question", type: "text", required: true, wide: true },
    { key: "a", label: "Answer", type: "md", required: true, wide: true },
    { key: "cat", label: "Topic", type: "select", required: true },
    { key: "link", label: "Link Text", type: "text", help: "A link under the answer. Leave empty for no link." },
    { key: "href", label: "Link", type: "url" },
  ],
  read($) {
    const cat = $(".nf-group").map((_, g) => ({ value: $(g).attr("data-cat")!, label: own($(g).find(".nf-group-head h3")) })).get();
    const items = $(".nf-item").map((i, el): Item => {
      const link = $(el).find(".nf-a-in > a");
      return {
        _id: `o${i}`,
        q: own($(el).find(".nf-q-t")),
        a: toMd($, $(el).find(".nf-a-in")),
        cat: $(el).closest(".nf-group").attr("data-cat") ?? "",
        link: link.length ? own(link) : "",
        href: link.length ? attr(link, "href") : "",
      };
    }).get();
    return { items, options: { cat } };
  },
  write($, items) {
    const all = $(".nf-item").toArray();
    const styles = stylesFrom($, ".nf-a-in");
    const linkTpl = fresh($(".nf-a-in > a").first().clone());
    let k = 0;
    const counts: Record<string, number> = {};
    $(".nf-group").each((_, g) => {
      const cat = $(g).attr("data-cat")!;
      const mine = items.filter((it) => it.cat === cat);
      counts[cat] = mine.length;
      const news = mine.map((it) => {
        const o = original(all, it);
        const el = $(o ?? all[0]).clone();
        if (!o) fresh(el);
        k++;
        setAttr(el.find(".nf-q"), "id", `nfq${k}`);
        setAttr(el.find(".nf-q"), "aria-controls", `nfa${k}`);
        setAttr(el.find(".nf-a"), "id", `nfa${k}`);
        setAttr(el.find(".nf-a"), "aria-labelledby", `nfq${k}`);
        setOwn(el.find(".nf-q-t"), it.q);
        const box = el.find(".nf-a-in");
        setAnswer($, box, it.a, styles);
        let link = box.children("a");
        if (!it.link) link.remove();
        else {
          if (!link.length) box.append(link = linkTpl.clone());
          setOwn(link, it.link);
          setAttr(link, "href", it.href || "#");
        }
        return el.get(0)!;
      });
      replaceSeries($, $(g).find(".nf-item").toArray(), news);
    });
    $(".nf-cat").each((_, c) => {
      const cat = $(c).attr("data-cat")!;
      setOwn($(c).find("em"), String(cat === "all" ? items.length : counts[cat] ?? 0));
    });
  },
};

/* ---------------------------------------------------------------- the Support page FAQ (open/close list) */

const supportFaq: ListDef = {
  id: "faq-support", page: "support", title: "Support Page FAQ", where: "“Questions About Getting Help” on the Support page", path: "/support#faq",
  group: "FAQ", noun: "Question",
  fields: [
    { key: "q", label: "Question", type: "text", required: true, wide: true },
    { key: "a", label: "Answer", type: "md", required: true, wide: true },
  ],
  read($) {
    const items = $(".ns-faq-list > details").map((i, el): Item => ({ _id: `o${i}`, q: own($(el).children("summary")), a: toMd($, $(el).find(".ns-fa")) })).get();
    return { items, options: {} };
  },
  write($, items) {
    const all = $(".ns-faq-list > details").toArray();
    const styles = stylesFrom($, ".ns-fa");
    const firstOpen = $(all[0]).attr("open") !== undefined;
    const news = items.map((it, i) => {
      const o = original(all, it);
      const el = $(o ?? all[1] ?? all[0]).clone();
      if (!o) fresh(el);
      // the first question starts open
      const open = i === 0 && firstOpen;
      if (open && el.attr("open") === undefined) el.attr("open", "").addClass("is-open");
      if (!open && el.attr("open") !== undefined) el.removeAttr("open");
      if (!open && el.hasClass("is-open")) el.removeClass("is-open");
      setOwn(el.children("summary"), it.q);
      setAnswer($, el.find(".ns-fa"), it.a, styles);
      return el.get(0)!;
    });
    replaceSeries($, all, news);
  },
};

/* ---------------------------------------------------------------- reviews */

const STARS = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

/** The review source badges (Google, Trustpilot, X, video), taken from the pages so the icons match. */
function sourceBadges(): Map<string, string> {
  const map = new Map<string, string>();
  for (const page of ["index", "customer-stories"]) {
    const $ = cheerio.load(fs.readFileSync(markupFile(page), "utf8"), LOAD, false);
    $(".tm-src").each((_, s) => {
      const t = attr($(s), "title");
      if (t && !map.has(t)) map.set(t, $.html(s));
    });
  }
  return map;
}

type ReviewOpts = {
  id: string; page: string; title: string; where: string; path: string;
  sel: string; // the review cards
  kinds?: boolean; // text reviews and video stories mixed (homepage)
  plan?: boolean; // a plan label instead of a date (hosting pages)
  topics?: boolean; // topic tags and filter tabs (Customer Stories)
  videoText?: boolean; // video stories with a quote (Customer Stories)
};

function reviews(o: ReviewOpts): ListDef {
  const video = (it: Item) => (o.videoText ? true : it._kind === "video");
  const every: ListField[] = [
    { key: "name", label: "Name", type: "text", required: true },
    { key: "role", label: "Role or Business", type: "text" },
    { key: "photo", label: "Photo", type: "image", kinds: ["text"] },
    { key: "picture", label: "Video Picture", type: "image", kinds: ["video"], required: true, help: "A tall photo; the play button sits on top of it." },
    { key: "headline", label: "Headline", type: "text", kinds: ["text"], wide: true, help: "The short bold line at the top of the review." },
    { key: "quote", label: "Review", type: "textarea", kinds: ["text"], required: true, wide: true },
    ...(o.videoText ? [{ key: "vq", label: "Quote", type: "textarea" as const, kinds: ["video"], wide: true }] : []),
    ...(o.topics ? [{ key: "topics", label: "Topics", type: "multi" as const, kinds: ["text"], required: true, help: "Shown as tags, and used by the filter tabs." }] : []),
    { key: "stars", label: "Stars", type: "stars" },
    o.plan ? { key: "plan", label: "Plan", type: "text", kinds: ["text"], help: "For example: Business Plan." } : { key: "date", label: "Date", type: "text", help: "For example: 12 Nov 2026." },
    ...(o.plan ? [] : [{ key: "source", label: "Posted On", type: "select" as const }]),
  ];
  // a list of one kind only shows that kind's fields
  const only = o.videoText ? "video" : "text";
  const fields = o.kinds ? every : every.filter((f) => !f.kinds || f.kinds.includes(only)).map((f) => ({ ...f, kinds: undefined }));
  return {
    id: o.id, page: o.page, title: o.title, where: o.where, path: o.path, group: "Reviews", noun: o.videoText ? "Video Story" : "Review",
    kinds: o.kinds ? [{ value: "text", label: "Review" }, { value: "video", label: "Video Story" }] : undefined,
    fields,
    read($) {
      const items = $(o.sel).map((i, el): Item => {
        const c = $(el), isVideo = c.hasClass("tm-video");
        const it: Item = {
          _id: `o${i}`,
          ...(o.kinds ? { _kind: isVideo ? "video" : "text" } : {}),
          name: own(c.find(".tm-head b").first()),
          role: own(c.find(".tm-head small").first()),
          stars: String((c.find(".tm-stars").text().match(/★/g) ?? []).length),
        };
        if (isVideo) it.picture = attr(c.find(".tm-art"), "src");
        else {
          it.photo = attr(c.find(".tm-av"), "src");
          it.headline = own(c.find(".tm-quote > b"));
          it.quote = own(c.find(".tm-quote"));
        }
        if (o.videoText) it.vq = own(c.children("p").first());
        if (o.topics && !isVideo) it.topics = attr(c, "data-cats");
        if (o.plan) it.plan = own(c.find(".tm-plan"));
        else {
          it.date = own(c.find("time"));
          it.source = attr(c.find(".tm-src"), "title");
        }
        return it;
      }).get();
      const options: Record<string, Option[]> = {};
      if (!o.plan) options.source = [...sourceBadges().keys()].map((t) => ({ value: t, label: t })).concat({ value: "", label: "None" });
      if (o.topics) options.topics = $(".cs-tab").not('[data-cat="all"]').map((_, t) => ({ value: $(t).attr("data-cat")!, label: own($(t).find("span")) })).get();
      return { items, options };
    },
    write($, items, options) {
      const all = $(o.sel).toArray();
      const first = (kind: "text" | "video") => all.find((el) => $(el).hasClass("tm-video") === (kind === "video")) ?? all[0];
      const badges = o.plan ? new Map<string, string>() : sourceBadges();
      const tagTpl = fresh($(".cs-tags > span").first().clone());
      const news = items.map((it) => {
        const isVideo = video(it);
        const orig = original(all, it);
        const ok = orig && $(orig).hasClass("tm-video") === isVideo;
        const c = $(ok ? orig : first(isVideo ? "video" : "text")).clone();
        if (!ok) fresh(c);
        setOwn(c.find(".tm-head b").first(), it.name);
        setOwn(c.find(".tm-head small").first(), it.role ?? "");
        const n = Math.min(5, Math.max(1, +it.stars || 5));
        if ((c.find(".tm-stars").text().match(/★/g) ?? []).length !== n || !ok) {
          setOwn(c.find(".tm-stars"), STARS(n));
          setAttr(c.find(".tm-stars"), "aria-label", `${n} out of 5 stars`);
        }
        if (isVideo) {
          const art = c.find(".tm-art"), play = c.find(".tm-play");
          if (attr(art, "src") !== it.picture) {
            setAttr(art, "src", it.picture);
            if (play.attr("data-poster") !== undefined) setAttr(play, "data-poster", it.picture);
          }
          const firstName = it.name.split(" ")[0];
          if (!ok || own($(orig!).find(".tm-head b").first()) !== it.name) setAttr(play, "aria-label", `Play ${firstName}'s video story`);
          if (play.attr("data-name") !== undefined) setAttr(play, "data-name", it.name);
          if (play.attr("data-role") !== undefined) setAttr(play, "data-role", it.role ?? "");
          if (o.videoText) setOwn(c.children("p").first(), it.vq ?? "");
        } else {
          setAttr(c.find(".tm-av"), "src", it.photo);
          setOwn(c.find(".tm-quote > b"), it.headline ?? "");
          setOwn(c.find(".tm-quote"), it.quote);
        }
        if (o.plan) setOwn(c.find(".tm-plan"), it.plan ?? "");
        else {
          setOwn(c.find("time"), it.date ?? "");
          const src = c.find(".tm-src");
          if (attr(src, "title") !== (it.source ?? "")) {
            const badge = badges.get(it.source ?? "");
            if (!badge) src.remove();
            else if (src.length) src.replaceWith(badge);
            else c.find(".tm-head").append(badge);
          }
        }
        if (o.topics && !isVideo) {
          const keys = (it.topics ?? "").split(" ").filter(Boolean);
          if (attr(c, "data-cats") !== keys.join(" ")) {
            setAttr(c, "data-cats", keys.join(" "));
            const box = c.find(".cs-tags").empty();
            for (const k of keys) box.append(tagTpl.clone().text(encode(options.topics.find((t) => t.value === k)?.label ?? k)));
          }
        }
        return c.get(0)!;
      });
      replaceSeries($, all, news);
      if (o.topics) {
        $(".cs-tab").each((_, t) => {
          const cat = $(t).attr("data-cat")!;
          const n = cat === "all" ? items.length : items.filter((it) => (it.topics ?? "").split(" ").includes(cat)).length;
          setOwn($(t).find("em"), String(n));
        });
      }
    },
  };
}

/* ---------------------------------------------------------------- team */

const TILES = ["#D9C8FF", "#FFD3B8", "#FFC9DC", "#FFE1A6", "#CCD8FF", "#EACFFB"];
const SOCIAL = [["linkedin", "LinkedIn"], ["x", "X"], ["instagram", "Instagram"]] as const;

const team: ListDef = {
  id: "team", page: "about", title: "Team", where: "“The People Behind IndeedHost” on the About page", path: "/about#team",
  group: "Team", noun: "Person",
  fields: [
    { key: "name", label: "Name", type: "text", required: true },
    { key: "role", label: "Job Title", type: "text", required: true },
    { key: "photo", label: "Photo", type: "image", required: true },
    { key: "linkedin", label: "LinkedIn Address", type: "url", help: "Leave empty to hide the icon." },
    { key: "x", label: "X Address", type: "url" },
    { key: "instagram", label: "Instagram Address", type: "url" },
  ],
  read($) {
    const items = $(".ab-tgrid > .ab-person").map((i, el): Item => {
      const p = $(el);
      const it: Item = {
        _id: `o${i}`,
        name: own(p.children("b")),
        role: own(p.children("span")),
        photo: attr(p.find(".ab-ph img"), "src"),
      };
      for (const [k, label] of SOCIAL) it[k] = attr(p.find(`.ab-soc a[aria-label$=" on ${label}"]`), "href");
      return it;
    }).get();
    return { items, options: {} };
  },
  write($, items) {
    const all = $(".ab-tgrid > .ab-person").toArray();
    const news = items.map((it, i) => {
      const o = original(all, it);
      const p = $(o ?? all[0]).clone();
      if (!o) fresh(p);
      const before = { name: own(p.children("b")), role: own(p.children("span")) };
      setOwn(p.children("b"), it.name);
      setOwn(p.children("span"), it.role);
      const img = p.find(".ab-ph img");
      setAttr(img, "src", it.photo);
      if (!o || before.name !== it.name || before.role !== it.role) setAttr(img, "alt", `${it.name}, ${it.role}`);
      // the photo background colour is not edited: people keep theirs, new people get the next colour in the row
      if (!o) setAttr(p.find(".ab-ph"), "style", `--tile:${TILES[i % TILES.length]}`);
      for (const [k, label] of SOCIAL) {
        const a = p.find(`.ab-soc a[aria-label$=" on ${label}"]`);
        if (!it[k]) a.remove();
        else {
          setAttr(a, "href", it[k]);
          if (!o || before.name !== it.name) setAttr(a, "aria-label", `${it.name} on ${label}`);
        }
      }
      if (!p.find(".ab-soc a").length) p.find(".ab-soc").remove();
      return p.get(0)!;
    });
    replaceSeries($, all, news);
  },
};

/* ---------------------------------------------------------------- the lists */

const LISTS: ListDef[] = [
  faqPage,
  sectionFaq("faq-home", "index", "Homepage FAQ", "The FAQ section on the homepage", "/#faq", true),
  sectionFaq("faq-hosting", "hosting", "Web Hosting Page FAQ", "The FAQ section on the Web Hosting page", "/hosting#faq", true),
  sectionFaq("faq-wordpress", "wordpress-hosting", "WordPress Hosting Page FAQ", "The FAQ section on the WordPress Hosting page", "/wordpress-hosting#faq", true),
  sectionFaq("faq-domains", "domains", "Domains Page FAQ", "The FAQ section on the Domains page", "/domains#faq", false),
  sectionFaq("faq-pricing", "pricing", "Pricing Page FAQ", "The FAQ section on the Pricing page", "/pricing#faq", false),
  supportFaq,
  reviews({ id: "reviews-wall", page: "customer-stories", title: "Customer Stories: All Reviews", where: "The review wall with topic tabs on the Customer Stories page", path: "/customer-stories#reviews", sel: ".cs-grid > .tm", topics: true }),
  reviews({ id: "reviews-videos", page: "customer-stories", title: "Customer Stories: Video Stories", where: "The video stories at the top of the Customer Stories page", path: "/customer-stories", sel: ".cs-vgrid > .tm", videoText: true }),
  reviews({ id: "reviews-home", page: "index", title: "Homepage Reviews", where: "The sliding customer stories on the homepage", path: "/#stories", sel: "#stTrack > .tm", kinds: true }),
  reviews({ id: "reviews-hosting", page: "hosting", title: "Web Hosting Page Reviews", where: "The sliding reviews on the Web Hosting page", path: "/hosting#stories", sel: "#stTrack > .tm", plan: true }),
  reviews({ id: "reviews-wordpress", page: "wordpress-hosting", title: "WordPress Hosting Page Reviews", where: "The sliding reviews on the WordPress Hosting page", path: "/wordpress-hosting#stories", sel: "#stTrack > .tm", plan: true }),
  team,
];

/* ---------------------------------------------------------------- storage and use */

const def = (id: string) => LISTS.find((l) => l.id === id);
const plural = (noun: string) => (noun === "Person" ? "People" : noun.replace(/y$/, "ie") + "s");
const meta = ({ id, title, group, where, path, noun, kinds, groupBy, fields }: ListDef): ListMeta => ({ id, title, group, where, path, noun, plural: plural(noun), kinds, groupBy, fields });

function source(d: ListDef) {
  const html = applyEdits(fs.readFileSync(markupFile(d.page), "utf8"), d.page);
  return cheerio.load(html, LOAD, false);
}
function saved(id: string): { items: Item[]; updated_at: string } | undefined {
  const row = getDb().prepare("SELECT items, updated_at FROM lists WHERE id = ?").get(id) as { items: string; updated_at: string } | undefined;
  return row ? { items: JSON.parse(row.items), updated_at: row.updated_at } : undefined;
}

/** Every list, with how many items it has and when it was last changed (admin overview). */
export function listOverview(): (ListMeta & { count: number; changed?: string })[] {
  return LISTS.map((d) => {
    const s = saved(d.id);
    return { ...meta(d), count: s ? s.items.length : d.read(source(d)).items.length, changed: s?.updated_at };
  });
}

/** One list for the editor: its fields, choices and current items. */
export function getList(id: string) {
  const d = def(id);
  if (!d) return undefined;
  const { items, options } = d.read(source(d));
  const s = saved(id);
  return { meta: meta(d), options, items: s ? s.items : items, original: items, changed: s?.updated_at };
}

/** Checks and saves a list. Returns the problems to fix, if any. */
export function saveList(id: string, input: unknown): string[] {
  const d = def(id);
  if (!d || !Array.isArray(input)) return ["This list doesn't exist."];
  const { items: originals, options } = d.read(source(d));
  const errors: string[] = [];
  const seen = new Set<string>();
  if (input.length > 100) errors.push("A list can have at most 100 items.");
  if (!input.length) errors.push(`Keep at least one ${d.noun.toLowerCase()}: the page needs one to show this part.`);
  const items: Item[] = input.slice(0, 100).map((raw, i) => {
    const r = (raw ?? {}) as Record<string, unknown>;
    const it: Item = { _id: String(r._id ?? "") };
    if (!/^(o\d+|n[\w-]+)$/.test(it._id) || seen.has(it._id) || (/^o/.test(it._id) && !original(originals, it))) it._id = `n${i}-${Date.now()}`;
    seen.add(it._id);
    if (d.kinds) it._kind = d.kinds.some((k) => k.value === r._kind) ? String(r._kind) : d.kinds[0].value;
    const where = `${d.noun} ${i + 1}`;
    for (const f of d.fields) {
      if (f.kinds && !f.kinds.includes(it._kind ?? "")) continue;
      const v = typeof r[f.key] === "string" ? (r[f.key] as string).replace(/\r/g, "").trim() : "";
      const max = f.type === "md" || f.type === "textarea" ? 4000 : 400;
      if (f.required && !v) errors.push(`${where}: “${f.label}” is empty.`);
      if (v.length > max) errors.push(`${where}: “${f.label}” is too long.`);
      if (f.type === "url" && v && !safeUrl(v)) errors.push(`${where}: “${f.label}” should start with https://, / or #.`);
      if (f.type === "image" && v && !/^(https:\/\/|\/)/.test(v)) errors.push(`${where}: “${f.label}” should be an uploaded picture or an https:// address.`);
      if (f.type === "select" && options[f.key] && !options[f.key].some((o) => o.value === v)) errors.push(`${where}: pick a “${f.label}”.`);
      if (f.type === "multi" && v.split(" ").some((k) => !options[f.key]?.some((o) => o.value === k))) errors.push(`${where}: pick the “${f.label}” again.`);
      if (f.type === "stars" && !/^[1-5]$/.test(v || "5")) errors.push(`${where}: stars go from 1 to 5.`);
      if (f.type === "color" && v && !TILES.includes(v)) errors.push(`${where}: pick one of the colours.`);
      it[f.key] = f.type === "stars" ? v || "5" : v;
    }
    return it;
  });
  if (errors.length) return [...new Set(errors)].slice(0, 8);
  getDb()
    .prepare("INSERT INTO lists (id, items, updated_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET items = excluded.items, updated_at = excluded.updated_at")
    .run(id, JSON.stringify(items), new Date().toISOString());
  return [];
}

/** Back to the list as it is in the page. */
export function restoreList(id: string) {
  getDb().prepare("DELETE FROM lists WHERE id = ?").run(id);
}

/** Rebuilds the page's saved lists into its markup (pages with no saved list are returned as they are). */
export function applyLists(html: string, page: string): string {
  const mine = LISTS.filter((d) => d.page === page).map((d) => [d, saved(d.id)] as const).filter(([, s]) => s);
  if (!mine.length) return html;
  const $ = cheerio.load(html, LOAD, false);
  for (const [d, s] of mine) {
    const { options } = d.read($);
    d.write($, s!.items, options);
  }
  return $.html();
}
