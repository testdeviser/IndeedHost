import type { Metadata } from "next";

/* Everything under /admin: never in search results, never cached. */
export const metadata: Metadata = { title: { default: "Admin | IndeedHost", template: "%s | IndeedHost Admin" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function AdminRoot({ children }: LayoutProps<"/admin">) {
  return <div className="min-h-screen bg-[#FBF7F5] font-sans text-ink text-[15px]">{children}</div>;
}
