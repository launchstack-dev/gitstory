# 05: The fabric behind every slide, with a camera per slide

**What to build:** The cloth mounted once behind all slides, drawn from the person's 365 days. A camera table gives each slide its zoom, pan and rotate, driving one parent group. The streak slide lights the real longest run of days. Slides with text over the cloth get a paper strip behind the text. Reduced-motion users get a still cloth. Built to the ticket 03 verdict (animate, or static image per slide).

**Blocked by:** 01, 03

**Weight:** Standard. **Decisions:** ticket 03 verdict.

**Status:** ready-for-agent

- [ ] Every slide id has a camera entry, including the conditional spend slide
- [ ] On the streak slide, the number of lit cells equals the streak length (test)
- [ ] Text over the cloth is readable on every slide, light and dark
- [ ] With reduced motion on, the cloth does not move
- [ ] Navigation, progress bars and timing are unchanged
