import type { Metadata } from "next";
import { ThankYouPage } from "@/components/pages/MiniPages";
import { getPage, pageMetadata } from "@/lib/pages";

export function generateMetadata(): Metadata {
  return pageMetadata(getPage("thank-you")!);
}

export default function Page() {
  return <ThankYouPage />;
}
