import type { Metadata } from "next";
import Link from "next/link";
import { PostList } from "@/components/admin/PostList";
import { btn, PageHead } from "@/components/admin/ui";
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
      <PostList
        posts={posts.map((p) => ({
          id: p.id, slug: p.slug, title: p.title, category: categoryLabel(p.category), date: formatDate(p.published_at),
          state: p.status !== "published" ? "Draft" : p.published_at > today ? "Scheduled" : "Published",
        }))}
      />
    </>
  );
}
