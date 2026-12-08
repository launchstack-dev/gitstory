# 11: Remove dead decorative code and add the story-walk browser test

**What to build:** Delete the decorative components no slide uses any more (retro grid, meteors, border beam, dot pattern, shiny and scramble text, glow effects) and check the bundle shrank or held. Add a browser test (a runner is not set up in this repo yet, so choose the lightest one) that walks every slide at phone and desktop sizes, light and dark, asserting no horizontal overflow and no text clipped by the viewport, and keeping screenshots as review artifacts, not pixel gates.

**Blocked by:** 07, 08, 09, 10

**Weight:** Standard. **Decisions:** None.

**Status:** ready-for-agent

- [ ] No unused decorative component or dependency remains (checked by search, not by hand)
- [ ] The browser test passes for all 13 slides (spend included with spend data) at phone and desktop sizes in light and dark
- [ ] Screenshots from the run are saved for review and are not compared pixel by pixel
- [ ] Bundle size before and after is reported in the PR
- [ ] Test output and any servers started are cleaned up
