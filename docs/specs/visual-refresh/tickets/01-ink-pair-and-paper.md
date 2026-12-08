# 01: Ink pair, paper stock and theme variables (intro slide in the new look)

**What to build:** A pure function from story data to two spot inks (top two languages, clamped for lightness, chroma and hue gap, with a fixed default when there is nothing to read), set as two theme variables with separate light and dark paper stocks. The intro slide is the first to use them: two-plate print, second plate offset, halftone in place of blur and glow, paper grain. Small text on the slide stays on one plate. This is the tracer bullet for the theme contract between seam 1 and seam 2.

**Blocked by:** None (can start immediately)

**Weight:** Standard. **Decisions:** None.

**Status:** ready-for-agent

- [ ] Fixtures cover: no languages, one language, two near-identical colors, very light, very dark, very dull
- [ ] Every ink pair in a fixed set of about 20 real top-language pairs gives at least 4.5:1 text contrast on paper, in both themes (test fails the build otherwise)
- [ ] Two people with different top languages get visibly different intro slides
- [ ] No text under about 40px has a ghost copy, and edges are hard (no blur, no glow)
- [ ] Existing tests still pass; slides other than intro are unchanged and still render
