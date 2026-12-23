# Support page — v1 (before parts were removed, 18 Dec 2026)

Full copy of the Support page as first built, kept so these removed parts can come back:

1. **Quick Fixes** section (`#fixes`, `.sp-fix`) — 6 "fix it yourself" cards + safety note.
2. **Contact channel cards** (`.sp-chgrid`) — WhatsApp, Phone (with Request a Call Back form), Support Ticket, Free Expert Call.
3. **Which One Should I Pick? + Get Help Even Faster** row (`.sp-help2`).
4. **Server Status** section (`#status`, `.sp-status`) — 90-day uptime bars, maintenance card, status alerts form.

Files: `support.html/css/js` are the built page; `build_support.py` + `support_tpl.html` generate it
(content data — FIXES, CHANNELS, PICK, SERVICES — lives in the build script).
To restore a part, copy its markup from `support_tpl.html`, its data from `build_support.py`,
and its CSS/JS blocks (headed "4 · QUICK FIXES", "5 · TALK TO A REAL PERSON", "7 · SERVER STATUS").
Footer "Server Status" links pointed to `support.html#status` while the status section existed.
