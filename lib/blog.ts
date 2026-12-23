import fs from "node:fs";
import path from "node:path";
import * as cheerio from "cheerio";
import type { Element } from "domhandler";
import { Marked, type Tokens } from "marked";
import type { DatabaseSync } from "node:sqlite";
import { getDb, whenOpened } from "./db";

/* The blog: posts live in the database and are written in the admin panel (Markdown).
   The blog page, the homepage's latest posts and the "Keep Reading" cards are filled from it, using the card markup
   already in those pages as the template; every post has its own page, /blog/<slug>, built from the
   blog-post page (content/tw/pages/blog-post.html) as its template. */

export const CATEGORIES = [
  { key: "hosting", label: "Hosting" },
  { key: "wordpress", label: "WordPress" },
  { key: "domains", label: "Domains" },
  { key: "email", label: "Business Email" },
  { key: "security", label: "Security" },
  { key: "business", label: "Grow Online" },
] as const;
export const categoryLabel = (key: string) => CATEGORIES.find((c) => c.key === key)?.label ?? key;

export type Post = {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  tags: string;
  author: string;
  author_photo: string;
  cover: string;
  cover_alt: string;
  body: string;
  status: "draft" | "published";
  published_at: string; // YYYY-MM-DD
  updated_at: string;
};

const LOAD = { xml: { xmlMode: false, decodeEntities: false, lowerCaseAttributeNames: false, lowerCaseTags: false, recognizeSelfClosing: true } };
const template = (slug: string) => fs.readFileSync(path.join(process.cwd(), "content", "tw", "pages", `${slug}.html`), "utf8");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function slugify(s: string): string {
  return s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "post";
}
export function readMinutes(body: string): number {
  return Math.max(1, Math.round(body.split(/\s+/).filter(Boolean).length / 200));
}
export function formatDate(ymd: string): string {
  const d = new Date(ymd + "T00:00:00Z");
  return isNaN(+d) ? ymd : d.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric", timeZone: "UTC" });
}
/** Unsplash pictures are resized by their address; uploaded ones are used as they are. */
export function sized(url: string, w: number, h: number): string {
  if (!/^https:\/\/images\.unsplash\.com\//.test(url)) return url;
  const u = new URL(url);
  u.searchParams.set("w", String(w));
  u.searchParams.set("h", String(h));
  u.searchParams.set("fit", "crop");
  return u.toString();
}
const safeUrl = (u: string) => (/^(https?:\/\/|\/|#|mailto:|tel:)/i.test(u.trim()) ? u.trim() : "#");

/* ---------------------------------------------------------------- queries */
// SQLite rows have no prototype; copy them into plain objects so they can be handed to the admin's client components
const plain = (row: unknown) => (row ? ({ ...(row as Post) }) : undefined);

export function listPosts(opts: { published?: boolean } = {}): Post[] {
  const where = opts.published ? "WHERE status = 'published' AND published_at <= date('now')" : "";
  return getDb().prepare(`SELECT * FROM posts ${where} ORDER BY published_at DESC, id DESC`).all().map((r) => plain(r)!);
}
export function getPost(id: number): Post | undefined {
  return plain(getDb().prepare("SELECT * FROM posts WHERE id = ?").get(id));
}
export function getPublishedPost(slug: string): Post | undefined {
  return plain(getDb().prepare("SELECT * FROM posts WHERE slug = ? AND status = 'published' AND published_at <= date('now')").get(slug));
}
export function slugTaken(slug: string, exceptId?: number): boolean {
  return !!getDb().prepare("SELECT 1 FROM posts WHERE slug = ? AND id != ?").get(slug, exceptId ?? 0);
}

export type PostInput = Omit<Post, "id" | "updated_at">;
export function savePost(p: PostInput, id?: number): number {
  const db = getDb();
  const cols = ["slug", "title", "excerpt", "category", "tags", "author", "author_photo", "cover", "cover_alt", "body", "status", "published_at"] as const;
  const vals = cols.map((c) => p[c]);
  if (id) {
    db.prepare(`UPDATE posts SET ${cols.map((c) => `${c} = ?`).join(", ")}, updated_at = datetime('now') WHERE id = ?`).run(...vals, id);
    return id;
  }
  return Number(db.prepare(`INSERT INTO posts (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`).run(...vals).lastInsertRowid);
}
export function deletePost(id: number) {
  getDb().prepare("DELETE FROM posts WHERE id = ?").run(id);
}

/* ---------------------------------------------------------------- Markdown → the article's own styles */

type ArticleStyles = { cls: Record<string, string>; cta: string };
let stylesCache: ArticleStyles | undefined;

/** The Tailwind classes each kind of element has in the sample article, so a new post looks exactly the same. */
export function articleStyles(): ArticleStyles {
  if (stylesCache) return stylesCache;
  const $ = cheerio.load(template("blog-post"), LOAD, false);
  const art = $(".np-article");
  const cls: Record<string, string> = {};
  const take = (key: string, sel: string) => {
    const el = art.find(sel).last(); // the last one: the first child also carries the "first:" spacing fix
    if (el.length) cls[key] = (el.attr("class") || "").replace(/(^|\s)first:\S+/g, "").trim();
  };
  take("h2", "> h2");
  take("h3", "> h3");
  take("p", "> p:not(.np-lead)");
  take("lead", "> p.np-lead");
  take("ul", "> ul");
  take("ol", "> ol");
  take("li", "li");
  take("b", "li b, p b");
  take("figure", "> figure");
  take("img", "> figure img");
  take("figcaption", "> figure figcaption");
  const cta = art.find("> .np-cta").first();
  stylesCache = { cls, cta: cta.length ? $.html(cta) : "" };
  return stylesCache;
}

/** Renders a post's Markdown. Supported: ## and ### headings, paragraphs, **bold**, *italic*, [links](…),
    - and 1. lists, > a highlighted lead paragraph, ![description](picture "caption") pictures, and a call-to-action
    box: [[cta: Title | Text | Button Text | /link]]. Raw HTML is shown as text. */
export function renderMarkdown(md: string): string {
  const { cls, cta } = articleStyles();
  const first = "first:mt-0"; // the article's first element has no top margin
  const ids = new Set<string>();
  const uniqueId = (text: string) => {
    let id = slugify(text), n = 2;
    while (ids.has(id)) id = `${slugify(text)}-${n++}`;
    ids.add(id);
    return id;
  };
  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth, text }: Tokens.Heading) {
        const inner = this.parser.parseInline(tokens);
        const tag = depth <= 2 ? "h2" : "h3";
        const id = tag === "h2" ? ` id="${uniqueId(text)}"` : "";
        return `<${tag}${id} class="${first} ${cls[tag] ?? ""}">${inner}</${tag}>\n`;
      },
      paragraph({ tokens, text }: Tokens.Paragraph) {
        const box = text.trim().match(/^\[\[cta:([\s\S]*)\]\]$/i);
        if (box && cta) {
          const [title = "", body = "", label = "Get Started", href = "/pricing"] = box[1].split("|").map((s) => s.trim());
          const $ = cheerio.load(cta, LOAD, false);
          $("h4").text(title);
          $("p").first().text(body);
          const a = $("a").first().attr("href", safeUrl(href));
          const textNode = a.get(0)?.children.find((c) => c.type === "text" && c.data.trim());
          if (textNode && textNode.type === "text") textNode.data = esc(label) + " ";
          $("[data-e]").removeAttr("data-e");
          return $.html().replace(/class="/, `class="${first} `) + "\n";
        }
        if (tokens.length === 1 && tokens[0].type === "image") {
          const im = tokens[0] as Tokens.Image;
          const cap = im.title ? `<figcaption class="${cls.figcaption ?? ""}">${esc(im.title)}</figcaption>` : "";
          return `<figure class="${first} ${cls.figure ?? ""}"><img src="${esc(safeUrl(im.href))}" alt="${esc(im.text)}" loading="lazy" class="${cls.img ?? ""}">${cap}</figure>\n`;
        }
        return `<p class="${first} ${cls.p ?? ""}">${this.parser.parseInline(tokens)}</p>\n`;
      },
      blockquote({ tokens }: Tokens.Blockquote) {
        const inline = tokens.flatMap((t) => ("tokens" in t && t.tokens ? t.tokens : []));
        return `<p class="${first} ${cls.lead ?? "np-lead"}">${this.parser.parseInline(inline)}</p>\n`;
      },
      list(token: Tokens.List) {
        const tag = token.ordered ? "ol" : "ul";
        const items = token.items.map((it) => `<li class="${cls.li ?? ""}">${this.parser.parse(it.tokens).replace(/^<p[^>]*>|<\/p>\n?$/g, "")}</li>`);
        return `<${tag} class="${first} ${cls[tag] ?? ""}">${items.join("")}</${tag}>\n`;
      },
      strong({ tokens }: Tokens.Strong) {
        return `<b class="${cls.b ?? ""}">${this.parser.parseInline(tokens)}</b>`;
      },
      link({ href, tokens }: Tokens.Link) {
        const out = /^https?:\/\//.test(href) && !/indeedhost\.com/.test(href) ? ' target="_blank" rel="noopener"' : "";
        return `<a href="${esc(safeUrl(href))}" class="text-violet font-semibold underline underline-offset-2"${out}>${this.parser.parseInline(tokens)}</a>`;
      },
      image({ href, text }: Tokens.Image) {
        return `<img src="${esc(safeUrl(href))}" alt="${esc(text)}" loading="lazy" class="${cls.img ?? ""}">`;
      },
      html({ text }: Tokens.HTML | Tokens.Tag) {
        return esc(text);
      },
      hr() {
        return "";
      },
    },
  });
  return marked.parse(md, { async: false }) as string;
}

/* ---------------------------------------------------------------- filling the pages */

function fillCard($: cheerio.CheerioAPI, card: cheerio.Cheerio<Element>, p: Post) {
  card.attr("href", `/blog/${p.slug}`);
  card.attr("data-cat", p.category);
  card.attr("data-text", esc(`${p.title} ${p.excerpt} ${categoryLabel(p.category)}`.toLowerCase()));
  card.find("img").first().attr("src", esc(sized(p.cover, 720, 480))).attr("alt", esc(p.cover_alt));
  card.children("span").eq(1).text(categoryLabel(p.category));
  card.find("h3").first().text(p.title);
  card.find("p").first().text(p.excerpt);
  card.find("time").first().attr("datetime", p.published_at).text(formatDate(p.published_at));
  card.find("[data-e]").addBack().removeAttr("data-e");
}

/** Replaces the cards inside `gridSel` with the given posts, built from the first card. */
function fillGrid($: cheerio.CheerioAPI, gridSel: string, posts: Post[]) {
  $(gridSel).each((_, grid) => {
    const cards = $(grid).children(".bl-card");
    if (!cards.length) return;
    const tpl = $.html(cards.first());
    cards.remove();
    for (const p of posts) {
      const card = $(tpl).first() as cheerio.Cheerio<Element>;
      fillCard($, card, p);
      $(grid).append(card).append("\n");
    }
  });
}

/** The blog page: every published post, and the right count on each category tab. */
export function fillBlogPage(html: string): string {
  const posts = listPosts({ published: true });
  const $ = cheerio.load(html, LOAD, false);
  fillGrid($, ".nb-grid", posts);
  $(".nb-tab[data-cat]").each((_, t) => {
    const cat = $(t).attr("data-cat")!;
    $(t).find("em").text(String(cat === "all" ? posts.length : posts.filter((p) => p.category === cat).length));
  });
  return $.html();
}

/** The homepage: the latest three posts. */
export function fillHomeBlog(html: string): string {
  const $ = cheerio.load(html, LOAD, false);
  fillGrid($, ".bl-grid", listPosts({ published: true }).slice(0, $(".bl-grid > .bl-card").length || 3));
  return $.html();
}

/** One post's page, from the blog-post template. */
export function fillPostPage(html: string, p: Post): string {
  const $ = cheerio.load(html, LOAD, false);
  const crumb = $(".np-crumb a").last();
  crumb.attr("href", `/blog?cat=${p.category}`).text(categoryLabel(p.category));
  $(".np-title").first().text(p.title);
  const author = $(".np-author");
  if (p.author_photo) author.find("img").first().attr("src", esc(sized(p.author_photo, 120, 120)));
  else author.find("img").first().remove();
  author.find("b").first().text(p.author || "IndeedHost Team");
  const small = author.find("small").first();
  small.find("time").first().attr("datetime", p.published_at).text(formatDate(p.published_at));
  const minutes = small.get(0)?.children.filter((c) => c.type === "text" && c.data.trim()).pop();
  if (minutes && minutes.type === "text") minutes.data = `${readMinutes(p.body)} Min Read`;
  const cover = $(".np-cover img").first();
  if (p.cover) cover.attr("src", esc(sized(p.cover, 1200, 800))).attr("alt", esc(p.cover_alt));
  else $(".np-cover").remove();
  $(".np-article").html(renderMarkdown(p.body));
  // tags: the category first, then the post's own tags
  const tags = $(".np-tags");
  const links = tags.children("a");
  const tpl = links.first().clone().removeAttr("data-e");
  links.remove();
  const tagList = [{ text: categoryLabel(p.category), href: `/blog?cat=${p.category}` }, ...p.tags.split(",").map((t) => t.trim()).filter(Boolean).map((t) => ({ text: t, href: "/blog" }))];
  for (const t of tagList) tags.append(tpl.clone().attr("href", t.href).text(t.text));
  // keep reading: the latest other posts
  const others = listPosts({ published: true }).filter((o) => o.id !== p.id);
  fillGrid($, ".np-more .bl-grid", others.slice(0, 3));
  return $.html();
}

/* ---------------------------------------------------------------- first start: the sample posts */

/** Turns the sample article (HTML) into Markdown, so the starting posts can be edited like any other. */
function articleToMarkdown(art: cheerio.Cheerio<Element>, $: cheerio.CheerioAPI): string {
  const inline = (el: Element): string =>
    el.children
      .map((c) => {
        if (c.type === "text") return cheerio.load(`<i>${c.data}</i>`, null, false)("i").text();
        if (c.type !== "tag") return "";
        if (c.tagName === "b" || c.tagName === "strong") return `**${inline(c)}**`;
        if (c.tagName === "em" || c.tagName === "i") return `*${inline(c)}*`;
        if (c.tagName === "a") return `[${inline(c)}](${$(c).attr("href")})`;
        return inline(c);
      })
      .join("")
      .replace(/\s+/g, " ")
      .trim();
  const out: string[] = [];
  art.children().each((_, node) => {
    const el = node as Element;
    const $el = $(el);
    if (el.tagName === "h2") out.push(`## ${inline(el)}`);
    else if (el.tagName === "h3") out.push(`### ${inline(el)}`);
    else if (el.tagName === "p" && $el.hasClass("np-lead")) out.push(`> ${inline(el)}`);
    else if (el.tagName === "p") out.push(inline(el));
    else if (el.tagName === "ul" || el.tagName === "ol")
      out.push($el.children("li").toArray().map((li, i) => `${el.tagName === "ol" ? `${i + 1}.` : "-"} ${inline(li as Element)}`).join("\n"));
    else if (el.tagName === "figure") {
      const img = $el.find("img").first();
      const cap = $el.find("figcaption").text().replace(/\s+/g, " ").trim().replace(/"/g, "'");
      out.push(`![${img.attr("alt") || ""}](${(img.attr("src") || "").replace(/&amp;/g, "&")}${cap ? ` "${cap}"` : ""})`);
    } else if ($el.hasClass("np-cta")) {
      const a = $el.find("a").first();
      out.push(`[[cta: ${$el.find("h4").text().trim()} | ${$el.find("p").first().text().replace(/\s+/g, " ").trim()} | ${a.text().replace(/\s+/g, " ").trim()} | ${a.attr("href")}]]`);
    }
  });
  return out.join("\n\n") + "\n";
}

function seedPosts(db: DatabaseSync) {
  if (db.prepare("SELECT value FROM meta WHERE key = 'posts_seeded'").get()) return;
  if ((db.prepare("SELECT count(*) AS n FROM posts").get() as { n: number }).n) return;
  const post$ = cheerio.load(template("blog-post"), LOAD, false);
  const body = articleToMarkdown(post$(".np-article") as cheerio.Cheerio<Element>, post$);
  const author = post$(".np-author b").first().text().trim();
  const authorPhoto = (post$(".np-author img").first().attr("src") || "").replace(/&amp;/g, "&");
  const tags = post$(".np-tags a").slice(1).toArray().map((a) => post$(a).text().trim()).join(", ");
  const $ = cheerio.load(template("blog"), LOAD, false);
  const ins = db.prepare(
    `INSERT OR IGNORE INTO posts (slug, title, excerpt, category, tags, author, author_photo, cover, cover_alt, body, status, published_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?)`,
  );
  db.exec("BEGIN IMMEDIATE");
  try {
    if (db.prepare("SELECT value FROM meta WHERE key = 'posts_seeded'").get()) return void db.exec("ROLLBACK");
    $(".nb-grid .bl-card").each((i, c) => {
      const card = $(c);
      const title = card.find("h3").text().trim();
      ins.run(
        slugify(title), title, card.find("p").first().text().replace(/\s+/g, " ").trim(), card.attr("data-cat") || "hosting",
        i === 0 ? tags : "", author, authorPhoto,
        sized((card.find("img").attr("src") || "").replace(/&amp;/g, "&"), 1200, 800), "",
        body, card.find("time").attr("datetime") || new Date().toISOString().slice(0, 10),
      );
    });
    db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('posts_seeded', datetime('now'))").run();
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
whenOpened(seedPosts);
