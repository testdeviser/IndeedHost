import type { Metadata } from "next";
import Link from "next/link";
import { Badge, card, PageHead } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { editCounts } from "@/lib/content";
import { adminName, editablePages } from "@/lib/pages";

export const metadata: Metadata = { title: "Pages" };

export default async function PagesList() {
  await requireUser();
  const counts = editCounts();
  const rows = [
    ...editablePages().map((p) => ({ slug: p.slug, name: adminName(p), route: p.route })),
  ];
  return (
    <>
      <PageHead title="Pages" sub="Pick a page to change its text and images. Changes show on the website as soon as you save.">
        <Badge tone="violet">{rows.length} Pages</Badge>
      </PageHead>
      <Link href="/admin/header-footer" className={`${card} flex items-center gap-3 md:gap-4 px-5 md:px-6 min-h-16 py-2 mb-4 hover:bg-a-soft`}>
        <span className="flex-1 min-w-0">
          <b className="block font-semibold">Header &amp; Footer</b>
          <small className="block text-[12.5px] text-muted">Logo, main menu and footer menu, shown on every page</small>
        </span>
        <span className="text-muted" aria-hidden="true">→</span>
      </Link>
      <div className={`${card} overflow-hidden`}>
        {rows.map((r, i) => {
          const c = counts.get(r.slug);
          return (
            <Link
              key={r.slug}
              href={`/admin/pages/${r.slug}`}
              className={`flex items-center gap-3 md:gap-4 px-5 md:px-6 h-16 hover:bg-a-soft ${i ? "border-t border-solid border-line border-x-0 border-b-0" : ""}`}
            >
              <span className="flex-none w-9 h-9 grid place-items-center rounded-[10px] bg-lilac text-[13px] font-semibold tabular-nums text-a-brand">{String(i + 1).padStart(2, "0")}</span>
              <span className="flex-1 min-w-0">
                <b className="block truncate font-semibold">{r.name}</b>
                {r.route && <small className="block text-[12.5px] text-muted">{r.route}</small>}
              </span>
              {c ? <Badge tone="violet">{c.n} {c.n === 1 ? "Change" : "Changes"}</Badge> : <span className="max-sm:hidden"><Badge>Original</Badge></span>}
              <span className="text-muted" aria-hidden="true">→</span>
            </Link>
          );
        })}
      </div>
    </>
  );
}
