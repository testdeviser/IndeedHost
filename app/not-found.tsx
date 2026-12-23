import type { Metadata } from "next";
import { NotFoundPage } from "@/components/pages/MiniPages";
import { getPage, pageMetadata } from "@/lib/pages";

export const metadata: Metadata = pageMetadata(getPage("404")!);

/* Shown for any address that doesn't exist, with a real 404 status. */
export default function NotFound() {
  return <NotFoundPage />;
}
