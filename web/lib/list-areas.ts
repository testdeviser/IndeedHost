/** Parts of pages that are edited as lists in "FAQ, Reviews & Team" (lib/lists.ts), so the page editor leaves them out. */
export const LIST_AREAS: Record<string, string> = {
  index: "#faqList, #stTrack",
  hosting: "#faqList, #stTrack",
  "wordpress-hosting": "#faqList, #stTrack",
  domains: "#faqList",
  pricing: "#faqList",
  faq: ".nf-item, .nf-cat em",
  support: ".ns-faq-list",
  "customer-stories": ".cs-grid, .cs-vgrid, .cs-tab em",
  about: ".ab-tgrid",
};
