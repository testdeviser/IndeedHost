# Old Contact page (backup, replaced 2026-12-21)

The Contact page before the redesign: hero with a support expert's photo and a "Chat Now" card,
the contact form with "Prefer to Talk Now?" channels, and the offices with a map and pins.

- contact.html — the full page
- contact-section.css — its part of site.css (scoped to :where(.page-contact))
- contact-section.js — its part of site.js (the `if (IH_PAGE === 'contact')` block)
- build_contact.py + contact_tpl.html — the build script and template that generated it

To restore: put contact.html back, and swap these two parts back into site.css and site.js.
