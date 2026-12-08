# GitStory

Next.js 16 / React 19 / Tailwind 4 "Wrapped"-style GitHub story. Tests: `bun run test` (`TZ=UTC bun test`). CI entry point: `bun run ci` (typecheck, test, `next build`); run it before every push and merge. `bun run lint` (`eslint .`) is not in the gate: it has 39 errors at the base (mostly `no-explicit-any`), to be cleaned up separately. Never run `next lint`: Next 16 removed it.

Two specs are in flight under `docs/specs/`: the zero-stack port to Cloudflare and the riso visual refresh. Read the spec before touching the area it covers; do not start the visual refresh's slide work in the middle of the port's UI ticket.

## Agent skills

### Issue tracker

Local markdown under `docs/specs/` (GitHub Issues are off on the remote). See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary, kept as a `Status:` line in each ticket file. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the root. See `docs/agents/domain.md`.

## Skill routing
<!-- autopilot: one owner per job; run /autopilot setup to regenerate -->
Use only the owner listed for a job:
- User flows and the feature map → flows
- Decisions, glossary, ADRs → grill-with-docs
- UX plan review → /plan-design-review · design system → /design-consultation · visual options → /design-shotgun or prototype
- Architecture → codebase-design, then /plan-eng-review
- Incoming issues and bug reports → triage
- Spec and tickets → to-spec, then to-tickets
- Build → implement-spec (implement for one ticket), with tdd
- Code review → code-review · bugs → diagnosing-bugs · visual polish → /design-review
- Testing the running app → /qa-only (report) or /qa (find and fix); not part of /autopilot build
- Proof → the repo's verify-* skill and /pstack:blast-radius · security → /security-review
- Ship (open or update a PR from a branch) → /ship, Claude Code's built-in: opens the PR, reviews it, watches it until merged, never merges. gstack's VERSION/CHANGELOG pipeline is /gstack-ship.
- Deploy (merge and release to production) → /land-and-deploy, which runs the repo's deploy script, then /canary
- Inside /autopilot build, PRs come from implement-spec and merge through the merge gate. /ship is not called there.
- Long unattended run (plan → build from goals) → /autopilot launch, which starts /autopilot run; fable-prompt-engine holds the prompting guidance
- Human only: /office-hours, /autoplan, /pstack:arena
- Not used here: /review, /investigate, /spec, /build-check (gstack's old /verify)

## Lessons

- The riso visual direction reads as "fuzzy" if small text carries a ghost second plate, tints are soft or grain is heavy. Keep ink flat, edges hard, and text under about 40px on one plate (`docs/specs/visual-refresh.md`).
