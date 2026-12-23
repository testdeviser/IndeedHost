import type { Metadata, Viewport } from "next";
import { getSettings } from "@/lib/settings";
import "./styles.tw.css";

/* Real device width: the smaller layouts are in app/responsive.css (site) and in the admin's own classes. */
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

/** The icon in the browser tab: the one from Site Settings, or the IndeedHost lightning. */
export function generateMetadata(): Metadata {
  const icon = getSettings().icon || "/icon.svg";
  return { icons: { icon, ...(icon.endsWith(".svg") ? {} : { apple: icon }) } };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- the site's two fonts, same as the static pages */}
        <link
          href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500;600;700&family=Inter:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      {/* the site script (public/ih.js) is added by the site pages themselves (SiteScript), so it never runs in the admin */}
      <body>{children}</body>
    </html>
  );
}
