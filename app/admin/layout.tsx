import type { Metadata } from "next";
import { cookies } from "next/headers";
import { asTheme, THEME_COOKIE } from "@/lib/panel-prefs";

/* Everything under /admin: never in search results, never cached. */
export const metadata: Metadata = { title: { default: "Admin | IndeedHost", template: "%s | IndeedHost Admin" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/* data-theme (light or dark) picks the colors: see app/admin-theme.css */
export default async function AdminRoot({ children }: LayoutProps<"/admin">) {
  const theme = asTheme((await cookies()).get(THEME_COOKIE)?.value);
  return <div data-theme={theme} className="adm min-h-screen bg-a-page font-sans text-ink text-[15px]">{children}</div>;
}
