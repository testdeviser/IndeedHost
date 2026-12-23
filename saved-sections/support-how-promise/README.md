# Support page — How It Works + Our Promise (removed 2026-12-21)

- **How It Works** (peach): "From “Help!” to Fixed." — 4 numbered step cards with icons and tags.
- **Our Promise** (dark): "Help That Actually Helps." — 4 promises, Lucas Martin quote card with 12,000+ customers and English & Hindi.

Files: sections.html (markup), styles.css, script.js (reveals).
To restore: put sections.html back between `#cover` and `#faq` in support.html (and in
support_v3_body.html for the build), add the styles to the Support part of site.css scoped with
`:where(.page-support)`, add the reveal lines back to the Support part of site.js, and set the FAQ
background back to white (#fff) so the sections keep alternating.
