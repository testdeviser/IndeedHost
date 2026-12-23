import Script from "next/script";

/** GSAP + ScrollTrigger + the site script (tabs, sliders, search, animations), in one file: public/ih.js.
    Every site page renders this once; the admin pages don't. menu.js opens and closes the menu on tablets and phones. */
export function SiteScript() {
  return (
    <>
      <Script src="/ih.js" strategy="afterInteractive" />
      <Script src="/menu.js" strategy="afterInteractive" />
    </>
  );
}
