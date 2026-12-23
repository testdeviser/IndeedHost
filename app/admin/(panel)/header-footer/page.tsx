import type { Metadata } from "next";
import { SitePartsEditor } from "@/components/admin/SitePartsEditor";
import { requireUser } from "@/lib/auth";
import { adminName, editablePages } from "@/lib/pages";
import { getPart, logoMark } from "@/lib/site-parts";

export const metadata: Metadata = { title: "Header & Footer" };

export default async function HeaderFooterPage() {
  await requireUser();
  const pages = editablePages()
    .filter((p) => p.slug !== "blog-post")
    .map((p) => ({ route: p.route, name: adminName(p) }));
  return <SitePartsEditor header={getPart("header")} footer={getPart("footer")} pages={pages} mark={logoMark()} />;
}
