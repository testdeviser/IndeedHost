import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Internal links stay plain <a> for now: public/ih.js (the original site script) runs once per page load,
      // so every page change must be a full load. Switch to <Link> once a page's script is a React component.
      "@next/next/no-html-link-for-pages": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Made by scripts/import_static.py: minified GSAP + the original site script
    "public/ih.js",
    // older versions of pages and sections, not part of the site
    "saved-sections/**",
  ]),
]);

export default eslintConfig;
