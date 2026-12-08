# 09: Outro slide and share card export the whole cloth in two plates

**What to build:** The outro slide in the new look, and the PNG export producing the share card: the whole cloth plus headline stats, each plate rendered separately and composited with multiply on a canvas (or the flat two-color card, if ticket 02 said so). Fonts must appear in the PNG.

**Blocked by:** 02, 05, 06

**Weight:** Heavy-ish (browser quirks; real Safari needed). **Decisions:** ticket 02 verdict.

**Status:** ready-for-agent

- [ ] The exported PNG has non-empty dimensions and both ink colors present, in Chromium and WebKit (test)
- [ ] The PNG matches what is on screen, including the overlap color (or the flat fallback, per verdict)
- [ ] Custom fonts appear in the PNG
- [ ] The existing download and share behavior still works
- [ ] Manual check on real iOS Safari after deploy is listed in the PR as not done locally
