import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import pages from "@/content/pages.json";
import { applyEdits, expandPage, seoEdits } from "./content";
import { applyLists } from "./lists";
import { applyPrices } from "./prices";

/** One page of the site, as imported from the static HTML by scripts/import_static.py. */
export type PageInfo = {
  slug: string;
  route: string;
  title: string;
  description: string;
  robots: string;
  /** The classes the static page had on <body>, e.g. "page-hosting page-pricing". They now go on #ih-page. */
  pageClass: string;
  /** Rebuilt as a React + Tailwind component (it has its own route file), so not served from imported HTML. */
  converted: boolean;
};

const ALL = pages as PageInfo[];

export function getPage(slug: string): PageInfo | undefined {
  return ALL.find((p) => p.slug === slug);
}

/** Slugs served by app/[slug]/page.tsx: every page except the homepage, the blog (app/blog), the 404 page and the
    pages built as React components. */
export function routedSlugs(): string[] {
  return ALL.filter((p) => !["index", "404", "blog", "blog-post"].includes(p.slug) && !p.converted).map((p) => p.slug);
}

/** The page's markup (content/tw/pages) with the admin's text changes, lists and current prices. */
export function pageMarkup(slug: string): string {
  const file = fs.readFileSync(path.join(process.cwd(), "content", "tw", "pages", `${slug}.html`), "utf8");
  return applyPrices(applyLists(applyEdits(expandPage(file, slug), slug), slug), slug);
}

/** The pages the admin can edit, in menu order (blog-post is the template every blog post uses). */
export function editablePages(): PageInfo[] {
  return ALL.filter((p) => p.slug !== "404" && !p.converted);
}

/** The page's name in the admin panel. */
export function adminName(page: PageInfo): string {
  const names: Record<string, string> = { index: "Homepage", "blog-post": "Blog Post (Design for Every Post)" };
  return names[page.slug] || page.title.split(/ [|—–] /)[0];
}

/** Title and description for search engines: the admin's version if it was changed, else the page file's. */
export function pageMetadata(page: PageInfo): Metadata {
  const seo = seoEdits(page.slug);
  const md: Metadata = { title: seo.title || page.title };
  const description = seo.description || page.description;
  if (description) md.description = description;
  if (page.robots.includes("noindex")) md.robots = { index: false, follow: true };
  return md;
}
