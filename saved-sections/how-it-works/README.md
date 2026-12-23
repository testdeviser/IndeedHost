# Saved section: "Live in 60 seconds" (How it works)

Removed from the homepage on 2026-12-17 at the owner's request, kept here to reuse later.

A dark, pinned section: as the visitor scrolls, a big gradient clock counts 0 to 60 seconds
and five steps light up along a timeline (payment confirmed, domain registered, hosting
created, SSL and email on, you're live).

## To put it back
1. **section.html**: paste into index.html where you want it (it was between the Domains
   section and the Hosting features section).
2. **styles.css**: paste into styles.css (uses the --dark, --grad, --orange, --display
   and --sec-y tokens that the page already defines).
3. **script.js**: paste inside the main IIFE in main.js, after the helper functions
   ($, $$, RM, reduceMotion) are defined. It needs GSAP + ScrollTrigger.
4. Point the "How it Works" menu link back to `#how` (it currently goes to `#promises`).

The page already re-measures ScrollTrigger positions when its height changes, so the pinned
panel lines up wherever you place it.
