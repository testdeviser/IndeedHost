# Saved section: Free expert call (v1, dark card)

Saved on 2026-12-17, just before the section was redesigned, so the owner can reuse it later.

Dark rounded card: on the left a heading ("Not sure where to start? Talk to a real expert."),
four topic chips (Choosing a plan, WordPress setup, Business email, Domains & DNS) that swap a
2-column list of what the call covers; on the right a white lead form (name, phone/WhatsApp,
optional website) with validation and an animated "Request received!" success state.

## To put it back
1. **section.html**: paste into index.html (it sat between Hosting features and Customer stories).
   Remove the current `#expert` section first: both use the id `expert` and the id `mgForm`.
2. **styles.css**: paste into styles.css. It uses the page tokens (--dark, --bg, --grad,
   --green, --display, --sec-y), `.eyebrow`, `.btn-grad`, `.btn-line`, and the `pulse` keyframes,
   which styles.css already defines.
3. **script.js**: paste inside the main IIFE in main.js (needs $, $$, RM, GSAP + ScrollTrigger),
   replacing the current "7 · FREE EXPERT CALL" block.
