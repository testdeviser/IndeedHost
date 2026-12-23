# Contact page — v1 (before boxes were removed, 18 Dec 2026)

Full copy of the Contact page as first built. Removed from the right column of the form section at the user's request:

1. **Email the Right Team** (`.ct-teams`) — 6 team emails (sales, support, billing, recovery, abuse, press) with Copy buttons. Data: `TEAMS` in `build_contact.py`.
2. **Business details** (`.ct-biz`) — registered name, GSTIN, hours.

To restore: copy the two blocks from `contact_tpl.html` back into `<aside class="ct-side">`, put `TEAMS` and the `@@TEAMS@@` fill back in the build script, and restore the `.ct-teams…` and `.ct-biz…` rules from `contact.css`.
