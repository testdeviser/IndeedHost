import { SiteScript } from "@/components/SiteScript";
import { footFor, navFor } from "@/lib/chrome";
import { getPage, pageMarkup } from "@/lib/pages";
import { fixLinks } from "@/lib/sections";
import { applySettings } from "@/lib/settings";

/**
 * Renders one site page from its markup with Tailwind classes (content/tw/pages), with the changes saved in the
 * admin panel (page text, header, footer, site settings).
 * The page's old <body> classes go on #ih-page: public/ih.js (site.js) reads them to run that page's script,
 * and some Tailwind classes depend on them (e.g. [.page-pricing_&]:…).
 * Links are plain <a> tags, so every click loads a full page and the page script starts fresh.
 * `transform` lets a route change the markup first (the blog fills in its posts).
 */
export default function StaticPage({ slug, transform }: { slug: string; transform?: (html: string) => string }) {
  const page = getPage(slug);
  if (!page) throw new Error(`Unknown page: ${slug}`);
  let html = pageMarkup(slug, transform);
  html = applySettings(html.replace("<!--IH:NAV-->", navFor(page.route)).replace("<!--IH:FOOT-->", footFor(page.route)));
  html = fixLinks(html, slug);
  return (
    <>
      <div id="ih-page" className={page.pageClass || undefined} dangerouslySetInnerHTML={{ __html: html }} />
      <SiteScript />
    </>
  );
}
