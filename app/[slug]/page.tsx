import type { Metadata } from "next";
import { notFound } from "next/navigation";
import StaticPage from "@/components/StaticPage";
import { fillDocPage, isDocPage } from "@/lib/docs";
import { getPage, pageMetadata, routedSlugs } from "@/lib/pages";

/* Every imported page except the homepage and the 404 page: /hosting, /pricing, /faq, /terms-of-service … */
export const dynamicParams = false;

export function generateStaticParams() {
  return routedSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const page = getPage((await params).slug);
  return page ? pageMetadata(page) : {};
}

export default async function Page({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  if (!routedSlugs().includes(slug)) notFound();
  // the legal pages: title, intro, date and policy text written in the admin's rich text editor
  if (isDocPage(slug)) return <StaticPage slug={slug} transform={(html) => fillDocPage(html, slug)} />;
  return <StaticPage slug={slug} />;
}
