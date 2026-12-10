# 04: Type profile (data to letterforms) with a perceptibility check

**What to build:** A pure function from story data to width and weight for the variable font, using percentile mapping over a fixed reference set so ordinary users spread across the range. A throwaway lab page shows a dozen fixture profiles side by side. Ends in a verdict: the difference is visible, or drop the effect and keep one fixed width and weight (the rest of the system still stands). Adds the Anybody font.

**Blocked by:** None (can start immediately)

**Weight:** Standard. **Decisions:** None.

**Status:** resolved

- [x] A night-owl fixture and a morning-person fixture differ by at least a set minimum in width and weight (test)
- [x] Output always lies inside the font's axis range, including for empty or extreme data
- [x] The lab page shows twelve profiles and a human can tell them apart; verdict written down
- [x] The lab page is removed or marked as not shipped

## Answer

Keep data-driven letterforms. See the [twelve-profile browser specimen](../verification.md).
