# Old Support page (backup, replaced 2026-12-21)

The Support page as it was before the redesign (search hero, help topics, popular guides,
live chat card, support promise, FAQ with answer panel, CTA).

- support.html — the full page
- support-section.css — its part of site.css (scoped to :where(.page-support))
- support-section.js — its part of site.js (the `if (IH_PAGE === 'support')` block)
- build_support.py + support_tpl.html — the build script and template that generated it

To restore: put support.html back, and swap these two parts back into site.css and site.js.
