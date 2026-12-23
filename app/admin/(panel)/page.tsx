import type { Metadata } from "next";
import Link from "next/link";
import { Badge, btn, card, PageHead } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { categoryLabel, formatDate, listPosts, sized } from "@/lib/blog";
import { editCounts } from "@/lib/content";
import { listMedia } from "@/lib/media";
import { getSettings, SETTINGS } from "@/lib/settings";

export const metadata: Metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const me = await requireUser();
  const posts = listPosts();
  const today = new Date().toISOString().slice(0, 10);
  const published = posts.filter((p) => p.status === "published").length;
  const edits = [...editCounts().values()].reduce((n, e) => n + e.n, 0);
  const settings = getSettings();
  const details = SETTINGS.filter((s) => !s.image); // the tab icon has a good default
  const missing = details.filter((s) => !settings[s.key]);
  const tiles = [
    { href: "/admin/pages", label: "Page Changes", value: edits, note: "texts and images changed" },
    { href: "/admin/blog", label: "Blog Posts", value: posts.length, note: `${published} published, ${posts.length - published} ${posts.length - published === 1 ? "draft" : "drafts"}` },
    { href: "/admin/media", label: "Images", value: listMedia().length, note: "uploaded" },
    { href: "/admin/settings", label: "Site Settings", value: `${details.length - missing.length}/${details.length}`, note: "filled in" },
  ];
  return (
    <>
      <PageHead title={`Hello, ${me.name.split(" ")[0]}`} sub="Change any text or image on the website, write blog posts, and keep your contact details up to date." />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-5 md:mb-8">
        {tiles.map((t) => (
          <Link key={t.href} href={t.href} className={`${card} p-4 md:p-5 hover:border-a-edge transition-colors`}>
            <span className="block text-[13px] font-semibold text-muted">{t.label}</span>
            <b className="block mt-2 font-display text-[34px] leading-none">{t.value}</b>
            <small className="block mt-2 text-[12.5px] text-muted">{t.note}</small>
          </Link>
        ))}
      </div>
      {/* side by side the two boxes are always the same height: the rows on the left share the space */}
      <div className="grid lg:grid-cols-2 gap-5">
        <section className={`${card} p-5 md:p-6 min-w-0 flex flex-col`}>
          <div className="flex items-center justify-between gap-3 min-h-8.5 mb-3">
            <h2 className="m-0 font-display text-[19px] font-bold">Still To Fill In</h2>
            {missing.length > 0 && <Badge tone="violet">{missing.length} Left</Badge>}
          </div>
          {missing.length ? (
            <ul className="m-0 p-0 list-none flex-1 flex flex-col">
              {missing.map((s) => (
                <li key={s.key} className="flex items-center justify-between gap-3 flex-1 min-h-12 max-h-18 border-0 border-t border-solid border-line">
                  <span>{s.label}</span>
                  <Link href="/admin/settings" className="text-[13.5px] font-semibold text-violet">Add →</Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 text-muted">All contact details and social links are filled in.</p>
          )}
        </section>
        <section className={`${card} p-5 md:p-6 min-w-0 flex flex-col`}>
          <div className="flex items-center justify-between gap-3 min-h-8.5 mb-3">
            <h2 className="m-0 font-display text-[19px] font-bold">Latest Posts</h2>
            <Link href="/admin/blog/new" className={btn.small}>+ Write a Post</Link>
          </div>
          {posts.length ? (
            <ul className="m-0 mb-1.5 p-0 list-none">
              {posts.slice(0, 5).map((p) => {
                const [state, dot] = p.status !== "published" ? ["Draft", "bg-[#F59E0B]"] : p.published_at > today ? ["Scheduled", "bg-violet"] : ["Published", "bg-[#22C55E]"];
                return (
                  <li key={p.id} className="border-0 border-t border-solid border-line py-1.5">
                    <Link href={`/admin/blog/${p.id}`} className="group flex items-center gap-3.5 -mx-2.5 px-2.5 py-1.5 rounded-[12px] hover:bg-a-soft">
                      <span className="w-16 h-12 flex-none grid place-items-center overflow-hidden rounded-[10px] bg-lilac text-a-brand font-display text-[17px] font-bold" aria-hidden="true">
                        {p.cover ? (
                          // eslint-disable-next-line @next/next/no-img-element -- any address, including uploads
                          <img src={sized(p.cover, 160, 120)} alt="" loading="lazy" className="block size-full object-cover" />
                        ) : p.title.charAt(0)}
                      </span>
                      <span className="flex-1 min-w-0">
                        <b className="block font-semibold text-[14.5px] leading-[1.35] text-ink group-hover:text-violet line-clamp-3">{p.title}</b>
                        <small className="mt-1 flex flex-wrap items-center gap-x-2.5 text-[12.5px] leading-[1.4] text-muted">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-ink"><i className={`size-1.5 rounded-full ${dot}`} aria-hidden="true" />{state}</span>
                          <span>{categoryLabel(p.category)} · {formatDate(p.published_at)}</span>
                        </small>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="m-0 text-muted">No posts yet. Write the first one.</p>
          )}
          {posts.length > 5 && (
            <Link href="/admin/blog" className="flex items-center justify-center h-11 mt-auto rounded-[12px] bg-lilac text-[13.5px] font-semibold text-a-brand hover:bg-a-lilac-hover">View All {posts.length} Posts&nbsp;→</Link>
          )}
        </section>
      </div>
    </>
  );
}
