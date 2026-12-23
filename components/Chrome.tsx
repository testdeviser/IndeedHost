import frame from "@/content/tw/frame.json";
import { SiteScript } from "@/components/SiteScript";
import { footFor, navFor } from "@/lib/chrome";
import { applySettings } from "@/lib/settings";

/* The shared header and footer, and the page frame for pages built as React components.
   The header and footer markup comes from content/tw/chrome with its Tailwind classes (see lib/chrome.ts). */

/** Splits "<tag class="…">inner</tag>" into the outer tag's classes and the inner HTML. */
function split(html: string) {
  const open = html.match(/^\s*<[a-z]+\b[^>]*>/)![0];
  const className = open.match(/\bclass="([^"]*)"/)?.[1] ?? "";
  return { className, inner: html.slice(open.length).replace(/<\/[a-z]+>\s*$/, "") };
}

export function SiteHeader({ route }: { route: string }) {
  const { className, inner } = split(applySettings(navFor(route)));
  return <header className={className} dangerouslySetInnerHTML={{ __html: inner }} />;
}

export function SiteFooter({ route }: { route: string }) {
  const { className, inner } = split(applySettings(footFor(route)));
  return <footer className={className} dangerouslySetInnerHTML={{ __html: inner }} />;
}

/**
 * The page frame: #ih-page carries the page classes that public/ih.js (site.js) reads, then the hero section
 * (with the header inside it), the page's content, and the footer.
 */
export function PageFrame({ route, pageClass, children }: { route: string; pageClass: string; children: React.ReactNode }) {
  return (
    <div id="ih-page" className={pageClass}>
      <section className={frame.hero} id="top">
        <SiteHeader route={route} />
        {children}
      </section>
      <SiteFooter route={route} />
      <SiteScript />
    </div>
  );
}
