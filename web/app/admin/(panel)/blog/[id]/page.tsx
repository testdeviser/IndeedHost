import fs from "node:fs";
import path from "node:path";
import * as cheerio from "cheerio";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostEditor } from "@/components/admin/PostEditor";
import { requireUser } from "@/lib/auth";
import { CATEGORIES, getPost, renderMarkdown } from "@/lib/blog";

export const metadata: Metadata = { title: "Edit Post" };

/** The article's own classes, so the preview looks like the website. */
function articleClass() {
  const $ = cheerio.load(fs.readFileSync(path.join(process.cwd(), "content/tw/pages/blog-post.html"), "utf8"), null, false);
  return $(".np-article").attr("class") || "np-article";
}

export default async function EditPost({ params }: PageProps<"/admin/blog/[id]">) {
  const me = await requireUser();
  const { id } = await params;
  const post = id === "new" ? undefined : getPost(Number(id));
  if (id !== "new" && !post) notFound();
  const initial = post ?? {
    id: 0, slug: "", title: "", excerpt: "", category: "hosting", tags: "", author: me.name, author_photo: "", cover: "", cover_alt: "",
    body: "## First Heading\n\nWrite your article here.\n", status: "draft" as const, published_at: new Date().toISOString().slice(0, 10), updated_at: "",
  };
  return <PostEditor post={initial} categories={CATEGORIES.map((c) => ({ ...c }))} articleClass={articleClass()} initialPreview={renderMarkdown(initial.body)} />;
}
