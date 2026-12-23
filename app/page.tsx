import type { Metadata } from "next";
import StaticPage from "@/components/StaticPage";
import { fillHomeBlog } from "@/lib/blog";
import { getPage, pageMetadata } from "@/lib/pages";

/* Made again at most once an hour, so a post with a future date shows up by itself on its day. */
export const revalidate = 3600;

export function generateMetadata(): Metadata {
  return pageMetadata(getPage("index")!);
}

export default function Home() {
  return <StaticPage slug="index" transform={fillHomeBlog} />;
}
