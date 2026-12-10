# Issue tracker: Local Markdown

GitHub Issues are turned off on this repo's remote, so specs and tickets live as markdown files under `docs/specs/`. This is the layout the existing specs already use.

## Conventions

- One feature per spec: the spec is `docs/specs/<feature-slug>.md`
- Tickets are one file each at `docs/specs/<feature-slug>/tickets/<NN>-<slug>.md`, numbered from `01` in dependency order, never a single combined file
- Triage state is a `Status:` line near the top of each ticket (see `triage-labels.md` for the role strings)
- Blocking edges are a `Blocked by:` line near the top, listing ticket numbers, or "None (can start immediately)"
- Comments and conversation history append to the bottom of the file under a `## Comments` heading
- Raw incoming issues (bug reports, requests) go in `docs/specs/inbox/<NN>-<slug>.md` with `Status: needs-triage`

## When a skill says "publish to the issue tracker"

Create the file under `docs/specs/` as above (creating the directory if needed).

## When a skill says "fetch the relevant ticket"

Read the file at the referenced path. The user will normally pass the path or the ticket number directly.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a file with one **child** file per ticket.

- **Map**: `docs/specs/<effort>/map.md` (the Notes / Decisions-so-far / Fog body).
- **Child ticket**: `docs/specs/<effort>/tickets/NN-<slug>.md`, numbered from `01`, with the question in the body. A `Type:` line records the ticket type (`research`/`prototype`/`grilling`/`task`); a `Status:` line records `claimed`/`resolved`.
- **Blocking**: a `Blocked by: NN, NN` line near the top. A ticket is unblocked when every file it lists is `resolved`.
- **Frontier**: scan `docs/specs/<effort>/tickets/` for files that are open, unblocked, and unclaimed; first by number wins.
- **Claim**: set `Status: claimed` and save before any work.
- **Resolve**: append the answer under an `## Answer` heading, set `Status: resolved`, then append a context pointer (gist + link) to the map's Decisions-so-far in `map.md`.

## Notes

- Several tickets may be `ready-for-agent` at once. Order comes only from `Blocked by:`.
- If the work moves to a repo with GitHub Issues on (the planned `orloworks` port), switch this file to the GitHub template and re-file open tickets.
