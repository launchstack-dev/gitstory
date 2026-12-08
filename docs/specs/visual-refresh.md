# Spec: Riso-print visual refresh

Status: seams approved by the owner (2026-12-07); tickets in `visual-refresh/tickets/`. Triage label when published: `ready-for-agent`.

## Problem Statement

The story looks like a 2023 "Wrapped" clone: glass cards, blur orbs, gradient headings, meteors and shiny text on every slide. It is competent but generic, and nothing about it belongs to the person whose year it is. Two people with different histories get the same look in different colors. The owner likes the full-screen slides, the big numbers and the editorial serif, and wants those kept, but the visual language replaced with something original.

## Solution

The story becomes a printed object made from the person's own data.

- **Two-ink print.** Each story is printed in two spot inks taken from the person's top two languages, on warm uncoated paper. Two translucent plates overlap, the second slightly misregistered, so the overlap shows a third color. Halftone and paper grain replace blur and glow.
- **The year as fabric.** The 365-day contribution grid is drawn once as a woven cloth behind all slides. Each slide moves a virtual camera over it (zoom, pan, rotate). The streak slide lights the real run of days. The final slide exports the whole cloth as the share card.
- **Dataset as typeface, ledger as layout.** Hero numbers are set in a variable font whose width and weight come from the person's data (a night owl gets narrow and heavy). Stat slides become ledger rows with 1px rules and dotted leaders, not cards. The serif italic stays for stamped totals.
- **Plotter motion.** Stepped, mechanical transitions replace springs.

Slide order, durations (10s), navigation, light/dark modes and the 9:16 mobile and desktop layouts do not change.

## User Stories

1. As a viewer, I want the story to look like a two-color print on paper, so that it feels designed and not templated.
2. As a viewer, I want the colors to come from my own top languages, so that the story is visibly mine.
3. As a viewer whose top two languages have near-identical colors, I want the second ink to be pushed to a distinct hue, so that the two plates stay readable.
4. As a viewer whose language colors are too light or too dull, I want the inks adjusted to stay vivid and legible on paper, so that no story comes out washed out.
5. As a viewer with no known languages, I want a default ink pair, so that the story never breaks.
6. As a viewer, I want the paper to be warm and slightly grained in light mode and dark warm stock in dark mode, so that both themes feel like the same object.
7. As a viewer, I want large numbers to show a slight second-plate offset where they overlap, so that the print effect is felt without hurting reading.
8. As a viewer, I want small text (under about 40px) set in one crisp plate with no ghost copy, so that nothing looks fuzzy.
9. As a viewer, I want halftone texture instead of blur and glow, so that edges stay sharp.
10. As a viewer, I want my 365 days of activity shown as one woven cloth behind the story, so that the year is always in view.
11. As a viewer, I want the cloth to move between slides (zoom, pan, rotate) as a camera, so that slide changes feel continuous.
12. As a viewer on the streak slide, I want my longest run of days lit on the cloth, so that I see the streak as a real stretch of the year.
13. As a viewer, I want text over the cloth to sit on a paper strip, so that it is always readable.
14. As a viewer, I want the stats slide as a ledger of rows with rules and dotted leaders, so that numbers are easy to scan.
15. As a viewer, I want hero numbers set in a typeface whose width and weight reflect my activity pattern, so that the type itself says something about me.
16. As a viewer, I want a short footnote on the typeface slide saying what the letterforms encode, so that the effect is understood and not mistaken for a glitch.
17. As a viewer, I want two people with different activity patterns to get visibly different letterforms, so that the effect is perceptible and not a rounding error.
18. As a viewer, I want transitions to step mechanically (plotter feel) and not spring, so that the motion matches the print theme.
19. As a viewer who prefers reduced motion, I want the cloth and transitions to hold still, so that the story is comfortable to watch.
20. As a viewer on an older phone, I want the story to stay smooth, so that the cloth does not cause jank.
21. As a person sharing, I want the final slide to export the whole cloth plus my headline stats as a PNG, so that the share card is the most distinctive image in the story.
22. As a person sharing from Safari, I want the exported PNG to match what I see on screen, including the two-ink overlap, so that the card is not flat or broken.
23. As a person sharing, I want the PNG export to keep working with fonts, so that the card is not set in a fallback font.
24. As a viewer with a spend story, I want the spend slide in the same print language, so that it does not look bolted on.
25. As a viewer, I want the existing keyboard, tap and progress-bar navigation unchanged, so that nothing I know breaks.
26. As the owner, I want every slide on the new system by the end, so that the story is not half old and half new.
27. As the owner, I want the old decorative components removed once unused, so that the code and bundle do not carry dead weight.

## Implementation Decisions

- **Ink pair derivation** is one pure function from story data to two colors. It reads the top two language colors and clamps them in OKLCH (lightness 0.55 to 0.75, chroma at least 0.12, hue gap at least 50 degrees), with a fixed default when there is nothing to read. Its output is set as two theme variables that every slide reads. Light and dark mode each get their own paper and ink-adjustment values.
- **Plates** are two stacked layers using multiply blending on light and screen on dark. Plate B is offset by a fixed small amount (starting at 3px on hero numerals, to be reviewed down to 1.5px). Text under about 40px renders on one plate only, in solid ink or text color, with no blend and no ghost copy. This rule comes from the first mockup, which looked fuzzy: small ghost plates, soft tints and heavy grain were the cause; flat ink and hard edges are the fix.
- **Fabric** is one SVG mounted once behind all slides, not per slide. It holds one cell per day of the year. A per-slide camera table (zoom, pan, rotate, which cells are lit) drives a single parent group, so only one element animates. Slides that put text over it provide a paper strip behind the text. The streak slide lights the real streak run from the data.
- **Typeface profile** is one pure function from story data to width and weight values for a variable font (Anybody, width and weight axes). Values come from percentile mapping across a fixed reference set, so ordinary users spread across the range and do not all land mid-axis. A one-line legend on the slide says what the letterforms encode.
- **Ledger layout** is a shared component: a row with label, dotted leader and value, separated by 1px rules. The stats slide is its first user, then the other slides that currently use cards. Serif italic remains for stamped totals.
- **Motion** is stepped, with no spring physics. Reduced-motion users get a static cloth and cross-fades.
- **Share export** keeps the current PNG-from-DOM approach for the card, but each plate is rendered separately and composited with multiply on a canvas, because foreign-object rendering with blend modes is unreliable in Safari. If the spike shows this is not good enough, fall back to a flat two-color render of the same card.
- **Legibility and contrast**: every generated ink pair must give at least 4.5:1 contrast for text against the paper in both themes, checked across a fixed set of about 20 real top-language pairs.
- **Removed**: the glass cards, blur orbs, dot patterns, retro grid, meteors, border beams, shiny and scramble text effects, once no slide uses them.
- **Fonts**: add Anybody. Keep Instrument Serif and Space Mono. Inter Tight is kept only where body text needs it.
- **Data model, routes, URLs, slide order and slide count do not change.** This is a presentation-only change.

## Testing Decisions

- A good test checks behavior a viewer can observe (the colors a story gets, the legend text, whether the exported PNG has both plates), not component structure.
- **Seam 1 (highest): story data in, theme out.** The pure functions for ink pair, type profile and camera/lit-cell selection are tested on real-shaped fixtures, including edge cases: no languages, one language, two near-identical colors, very light and very dark language colors, very short and very long streaks. This follows the style of `story.test.ts` and `githubService.test.ts`.
- **Contrast test** over the 20-pair fixture set, both themes, asserting 4.5:1 for text ink on paper. It fails the build if any pair drops below.
- **Perceptibility test** on the type profile: a night-owl fixture and a morning-person fixture must differ by a minimum width and weight gap.
- **Seam 2: the rendered story.** A browser test walks all slides at phone and desktop sizes in light and dark, asserting no horizontal overflow, text not clipped by the viewport, and the streak slide's lit cell count equal to the streak length. Screenshots are kept as review artifacts, not as pixel-diff gates (the cloth is data-driven and would churn).
- **Export test**: the PNG from the final slide is decoded and checked for non-empty dimensions and for both ink colors present. Run in Chromium and WebKit.
- **Not testable locally**: real Safari on iOS, and real phone frame rate. These need a manual check after deploy on a mid-range phone.
- Seams proposed: two (pure data-to-theme functions; rendered story). One new seam is the shared theme-variable contract between them.

## Out of Scope

- New slides, removed slides, or any change to what data is shown.
- Changes to data fetching, tokens, spend parsing, share-link behavior or OG images. (OG image styling is a follow-up once the port lands.)
- A user-facing theme picker or ink editor.
- A redesign of the home page and token-entry screen, beyond adopting the paper and ink variables. Separate ticket if wanted.
- Audio, haptics, new share targets.
- The Void/Cloudflare port itself, and the spend slide v2.

## Further Notes

- **Sequencing with the port plan.** The port spec swaps seven framework imports and says not to touch `src/` while another session is adding features. The refresh touches slide components, not those imports, so conflicts are small, but both change `StoryView` and `OutroSlide`. Recommended order: port ticket 2 (UI ported) first, then this refresh in the new repo, then spend slide v2, so spend v2 is built once in the new look. If the port stalls, this can run in this repo; the work has no framework dependency.
- **Spikes first, before any slide is converted** (cheapest way to learn if the direction holds): (1) the per-plate canvas export in Safari; (2) the fabric with two camera positions on a throwaway page, to check phone frame rate; (3) a type test page with a dozen fixture profiles, to check the letterform differences are visible.
- **Fallbacks if a spike fails:** export spike fails → flat two-color card. Typeface effect imperceptible → keep fixed width and weight and drop the legend; the rest of the system still stands. Fabric janky → freeze to a static image per slide.
- **Visual reference:** the mockup built in this session (intro, stats ledger, streak with fabric, share card; light and dark) is the target. It is a scratch file and not part of the repo.
- **Repo setup gap:** this repo has no `CLAUDE.md`, no `docs/agents/` and no issue-tracker config, so `/autopilot build` and the tracker publish step are not ready. This spec is written as a file under `docs/specs/`, matching the port spec. Run `/autopilot setup` before building from tickets.
- **Lessons recorded:** small ghost-plate text, soft tints and heavy grain read as fuzzy. Keep ink flat, edges hard, small type single-plate.
