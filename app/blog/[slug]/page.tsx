import type { Metadata } from "next";
import { notFound } from "next/navigation";
import StaticPage from "@/components/StaticPage";
import { fillPostPage, getPublishedPost, listPosts, sized } from "@/lib/blog";

/* One blog post, /blog/<slug>, in the design of the blog-post page. Posts published after the build are made on
   their first visit (dynamicParams), then kept until the admin changes something. */
export const dynamicParams = true;

/* Made again at most once an hour, so a post with a future date shows up by itself on its day. */
export const revalidate = 3600;

export function generateStaticParams() {
  return listPosts({ published: true }).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const post = getPublishedPost((await params).slug);
  if (!post) return {};
  return {
    title: `${post.title} | IndeedHost Blog`,
    description: post.excerpt,
    openGraph: post.cover ? { images: [sized(post.cover, 1200, 630)] } : undefined,
  };
}

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const post = getPublishedPost((await params).slug);
  if (!post) notFound();
  return <StaticPage slug="blog-post" transform={(html) => fillPostPage(html, post)} />;
}
