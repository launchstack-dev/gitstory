# 02: Spike: two-plate share-card export in Chromium and WebKit

**What to build:** A throwaway lab page that renders a share-card-sized sample in two plates, exports each plate separately, composites them with multiply on a canvas and downloads a PNG. Run it in Chromium and WebKit. Ends in a written verdict at the top of the page's notes: composite works, or fall back to a flat two-color card. Decides how ticket 09 is built.

**Blocked by:** None (can start immediately)

**Weight:** Lite (throwaway, not shipped). **Decisions:** None.

**Status:** resolved

- [x] The exported PNG shows the two inks and a third color where they overlap, in Chromium and in WebKit
- [x] Custom fonts appear in the PNG, not a fallback
- [x] The verdict (composite or flat fallback) is written down with the evidence
- [x] The lab page is removed or clearly marked as not part of the shipped app

## Answer

Keep both plates. Render and blend on canvas, then use that same canvas for the preview and PNG. See [verification](../verification.md).
