import type { Metadata } from "next";
import StaticPage from "@/components/StaticPage";
import { fillBlogPage } from "@/lib/blog";
import { getPage, pageMetadata } from "@/lib/pages";

/* Made again at most once an hour, so a post with a future date shows up by itself on its day. */
export const revalidate = 3600;

/* The blog: every published post from the admin panel, in the blog page's own card design. */
export function generateMetadata(): Metadata {
  return pageMetadata(getPage("blog")!);
}

export default function BlogPage() {
  return <StaticPage slug="blog" transform={fillBlogPage} />;
}
