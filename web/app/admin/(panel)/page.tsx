import type { Metadata } from "next";
import Link from "next/link";
import { Badge, card, PageHead } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { listPosts } from "@/lib/blog";
import { editCounts } from "@/lib/content";
import { listMedia } from "@/lib/media";
import { getSettings, SETTINGS } from "@/lib/settings";

export const metadata: Metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const me = await requireUser();
  const posts = listPosts();
  const published = posts.filter((p) => p.status === "published").length;
  const edits = [...editCounts().values()].reduce((n, e) => n + e.n, 0);
  const settings = getSettings();
  const missing = SETTINGS.filter((s) => !settings[s.key]);
  const tiles = [
    { href: "/admin/pages", label: "Page Changes", value: edits, note: "texts and images changed" },
    { href: "/admin/blog", label: "Blog Posts", value: posts.length, note: `${published} published, ${posts.length - published} drafts` },
    { href: "/admin/media", label: "Images", value: listMedia().length, note: "uploaded" },
    { href: "/admin/settings", label: "Site Settings", value: `${SETTINGS.length - missing.length}/${SETTINGS.length}`, note: "filled in" },
  ];
  return (
    <>
      <PageHead title={`Hello, ${me.name.split(" ")[0]}`} sub="Change any text or image on the website, write blog posts, and keep your contact details up to date." />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-5 md:mb-8">
        {tiles.map((t) => (
          <Link key={t.href} href={t.href} className={`${card} p-4 md:p-5 hover:border-[#DCCFD0] transition-colors`}>
            <span className="block text-[13px] font-semibold text-muted">{t.label}</span>
            <b className="block mt-2 font-display text-[34px] leading-none">{t.value}</b>
            <small className="block mt-2 text-[12.5px] text-muted">{t.note}</small>
          </Link>
        ))}
      </div>
      <div className="grid md:grid-cols-2 gap-5">
        <section className={`${card} p-5 md:p-6 min-w-0`}>
          <h2 className="m-0 mb-4 font-display text-[19px] font-bold">Still To Fill In</h2>
          {missing.length ? (
            <ul className="m-0 p-0 list-none grid grid-cols-1 gap-2.5">
              {missing.map((s) => (
                <li key={s.key} className="flex items-center justify-between gap-3">
                  <span>{s.label}</span>
                  <Link href="/admin/settings" className="text-[13.5px] font-semibold text-violet">Add →</Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 text-muted">All contact details and social links are filled in.</p>
          )}
        </section>
        <section className={`${card} p-5 md:p-6 min-w-0`}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="m-0 font-display text-[19px] font-bold">Latest Posts</h2>
            <Link href="/admin/blog/new" className="text-[13.5px] font-semibold text-violet">Write a Post →</Link>
          </div>
          <ul className="m-0 p-0 list-none grid grid-cols-1 gap-2.5">
            {posts.slice(0, 5).map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3">
                <Link href={`/admin/blog/${p.id}`} className="min-w-0 truncate hover:text-violet">{p.title}</Link>
                <Badge tone={p.status === "published" ? "green" : "amber"}>{p.status === "published" ? "Published" : "Draft"}</Badge>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
