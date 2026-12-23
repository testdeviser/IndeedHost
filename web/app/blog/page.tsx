import type { Metadata } from "next";
import StaticPage from "@/components/StaticPage";
import { fillBlogPage } from "@/lib/blog";
import { getPage, pageMetadata } from "@/lib/pages";

/* The blog: every published post from the admin panel, in the blog page's own card design. */
export function generateMetadata(): Metadata {
  return pageMetadata(getPage("blog")!);
}

export default function BlogPage() {
  return <StaticPage slug="blog" transform={fillBlogPage} />;
}
