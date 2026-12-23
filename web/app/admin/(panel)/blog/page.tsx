import type { Metadata } from "next";
import Link from "next/link";
import { Badge, btn, card, PageHead } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { categoryLabel, formatDate, listPosts } from "@/lib/blog";

export const metadata: Metadata = { title: "Blog" };

export default async function BlogList() {
  await requireUser();
  const posts = listPosts();
  const today = new Date().toISOString().slice(0, 10);
  return (
    <>
      <PageHead title="Blog" sub="Write and publish articles. Published posts appear on the Blog page, the homepage (latest three) and in “Keep Reading”.">
        <Link href="/admin/blog/new" className={btn.primary}>+ New Post</Link>
      </PageHead>
      <div className={`${card} overflow-hidden`}>
        <div className="hidden xl:grid grid-cols-[1fr_150px_130px_120px_90px] gap-4 px-6 h-11 items-center text-[12.5px] font-semibold uppercase tracking-[0.04em] text-muted bg-[#FCF8F6]">
          <span>Title</span><span>Category</span><span>Date</span><span>Status</span><span />
        </div>
        {posts.map((p) => {
          const scheduled = p.status === "published" && p.published_at > today;
          return (
            <div key={p.id} className="flex flex-wrap xl:grid xl:grid-cols-[1fr_150px_130px_120px_90px] gap-x-4 gap-y-2 px-5 md:px-6 min-h-16 py-3.5 xl:py-3 items-center border-t border-solid border-line border-x-0 border-b-0">
              <Link href={`/admin/blog/${p.id}`} className="min-w-0 max-xl:w-full font-semibold hover:text-violet">
                <span className="block truncate">{p.title}</span>
                <small className="block truncate font-normal text-[12.5px] text-muted">/blog/{p.slug}</small>
              </Link>
              <span className="text-[14px]">{categoryLabel(p.category)}</span>
              <span className="text-[14px] text-muted">{formatDate(p.published_at)}</span>
              <span>{scheduled ? <Badge tone="violet">Scheduled</Badge> : p.status === "published" ? <Badge tone="green">Published</Badge> : <Badge tone="amber">Draft</Badge>}</span>
              <span className="text-right max-xl:ml-auto">
                {p.status === "published" && !scheduled && <a href={`/blog/${p.slug}`} target="_blank" rel="noopener" className="text-[13px] font-semibold text-violet">View ↗</a>}
              </span>
            </div>
          );
        })}
        {posts.length === 0 && <p className="m-0 px-6 py-10 text-center text-muted">No posts yet.</p>}
      </div>
    </>
  );
}
