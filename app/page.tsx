import type { Metadata } from "next";
import StaticPage from "@/components/StaticPage";
import { fillHomeBlog } from "@/lib/blog";
import { getPage, pageMetadata } from "@/lib/pages";

export function generateMetadata(): Metadata {
  return pageMetadata(getPage("index")!);
}

export default function Home() {
  return <StaticPage slug="index" transform={fillHomeBlog} />;
}
