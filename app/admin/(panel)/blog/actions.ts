"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { CATEGORIES, deletePost, getPost, renderMarkdown, savePost, slugify, slugTaken, type PostInput } from "@/lib/blog";

export type PostForm = Omit<PostInput, "status"> & { status: string };

const clip = (s: unknown, n: number) => String(s ?? "").trim().slice(0, n);
const imageOk = (u: string) => !u || /^(\/media\/|\/assets\/|https:\/\/)/.test(u);

/** Saves a post (new when id is 0). Returns its id, or what to fix. */
export async function savePostAction(id: number, f: PostForm): Promise<{ id?: number; slug?: string; error?: string }> {
  await requireUser();
  if (id && !getPost(id)) return { error: "This post no longer exists." };
  const p: PostInput = {
    title: clip(f.title, 160),
    slug: slugify(clip(f.slug, 100) || clip(f.title, 160)),
    excerpt: clip(f.excerpt, 400),
    category: CATEGORIES.some((c) => c.key === f.category) ? f.category : "hosting",
    tags: clip(f.tags, 300).split(",").map((t) => t.trim()).filter(Boolean).join(", "),
    author: clip(f.author, 80),
    author_photo: clip(f.author_photo, 500),
    cover: clip(f.cover, 500),
    cover_alt: clip(f.cover_alt, 200),
    body: String(f.body ?? "").slice(0, 200_000),
    status: f.status === "published" ? "published" : "draft",
    published_at: /^\d{4}-\d{2}-\d{2}$/.test(f.published_at) ? f.published_at : new Date().toISOString().slice(0, 10),
  };
  if (!p.title) return { error: "Please give the post a title." };
  if (slugTaken(p.slug, id)) return { error: `Another post already uses the address /blog/${p.slug}. Change the address.` };
  if (!imageOk(p.cover) || !imageOk(p.author_photo)) return { error: "Image addresses must start with https:// or be uploaded." };
  if (p.status === "published" && !p.excerpt) return { error: "Please write a short summary before publishing: it shows on the blog cards." };
  if (p.status === "published" && !p.cover) return { error: "Please add a cover image before publishing." };
  const newId = savePost(p, id || undefined);
  revalidatePath("/", "layout");
  return { id: newId, slug: p.slug };
}

/** Makes a draft copy of a post and opens it. */
export async function duplicatePostAction(id: number) {
  await requireUser();
  const p = getPost(Number(id));
  if (!p) return;
  let slug = `${p.slug}-copy`;
  for (let n = 2; slugTaken(slug); n++) slug = `${p.slug}-copy-${n}`;
  const copy = savePost({ ...p, title: `${p.title} (Copy)`, slug, status: "draft", published_at: new Date().toISOString().slice(0, 10) });
  revalidatePath("/admin", "layout");
  redirect(`/admin/blog/${copy}`);
}

export async function deletePostAction(id: number) {
  await requireUser();
  deletePost(Number(id));
  revalidatePath("/", "layout");
}

/** The post body as it will look on the website, for the editor's preview. */
export async function previewMarkdown(md: string): Promise<string> {
  await requireUser();
  return renderMarkdown(String(md).slice(0, 200_000));
}
