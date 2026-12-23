import * as cheerio from "cheerio";
import { navFor } from "@/lib/chrome";

/** The site's own logo (from the header, so an uploaded logo shows here too), for the admin panel. */
export function Logo({ href = "/admin" }: { href?: string }) {
  const $ = cheerio.load(navFor("/admin"), null, false);
  const logo = $("a.logo").first();
  logo.find("[data-e]").addBack().removeAttr("data-e");
  return <a href={href} className={logo.attr("class")} aria-label="IndeedHost admin" dangerouslySetInnerHTML={{ __html: logo.html() || "IndeedHost" }} />;
}
