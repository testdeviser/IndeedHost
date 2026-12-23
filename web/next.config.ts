import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Tailwind runs on app/styles.tw.css (which also pulls in the leftover plain CSS, app/tw-legacy.css)
  turbopack: {
    rules: {
      "*.tw.css": { loaders: ["@tailwindcss/turbopack"] },
    },
  },
  // Old static addresses keep working: /hosting.html → /hosting, /index.html → /
  async redirects() {
    return [
      // the old single sample article: every post now has its own page under /blog
      { source: "/blog-post", destination: "/blog", permanent: false },
      { source: "/blog-post.html", destination: "/blog", permanent: false },
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/:slug([a-z0-9-]+)\\.html", destination: "/:slug", permanent: true },
    ];
  },
};

export default nextConfig;
