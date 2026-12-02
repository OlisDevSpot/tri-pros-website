---
name: ship-board
description: Use when updating or republishing the SDLC board, reading or writing its lanes and decisions, or applying the owner's answers
---

# ship-board

The SDLC board: one claude.ai artifact whose source lives here. Lane sessions write lane and decision docs to its db; the page draws them. The owner ruled the board a view, mostly read-only, that draws lanes from GitHub and git (2026-12-01); the board UI plan (#316) builds that, and until then these writes stand.

- Board: https://claude.ai/artifact/7D8kgccA7iy6f8ATWzLdqS
- Source: `/home/olis-solutions/olis-v3/nextjs/tri-pros-website/.claude/skills/ship-board/` (`page.html`, `lane-core.js`, `lane-view.js`)

## Schema

The code is the schema. Brief fields are checked by `validateBrief` and decision docs by `validateDecision` in `lane-core.js`; run `scripts/check-brief.mjs <file>` before writing either to the board. Never copy the field list into prose.

Clearing a field: the page writes `null` (its db's `update` merges and has no delete marker); Claude-side `ArtifactData` writes clear with `{"__delete__": true}`. Readers treat a null field as absent.

## Vocabulary

- **Lane**: one issue being worked on, on its own branch and worktree, doc id = lane id (`lanes/<id>`): `issue-<n>` for a lane started on an issue (the lane hook creates it); older lanes keep their slug id and carry `issue`.
- **Brief**: the lane's `brief` object, written by the sync skill (#321) once it ships; `/orient` no longer writes it (owner 2026-12-01), so a brief is as old as its `briefAt`. The lane page reads it.
- **Decision**: a question only the owner can answer (`kind: "decision"`), with options or free text.
- **Owner check**: something only the owner can verify (`kind: "check"`); open until `done`.
- **Review flow**: one user flow the owner walks on the lane's preview before merging (`kind: "flow"` in `decisions`, numbered `no`, steps named `F<no>.<step>`). It is drawn in the lane page's Review flows section, never in the Decisions tab, and answered Works / Not right / Skip; a Not right carries the owner's note and is work for the lane's agent, closed like any answer below. Preview links use the branch alias Vercel's bot posts on the lane's PR (the address GitHub shows; long branch names are hashed, so it is never built by hand), then `brief.preview`, then the newest deploy's own URL.
- **Watch out**: a risk to the lane, shown on its page.
- **N waiting on you**: open decisions and owner checks for a lane.

## How to apply answers

This is the one home of these rules; the lane hook points here.

1. **Which docs.** `decisions` docs whose `lane` matches the lane in hand, that have an `answer` or a `note`, and no `appliedOn` (absent or null). A doc with no `lane` is applied only when the owner asks, never by a lane run.
2. **Ruling target.** A row in the rulings table of the lane's tracker, the file its issue (the row's `issue`) links to (ADR-0007), in the owner's words, with the date. A ruling that changes an earlier one edits that row in place: the new text takes over under the same id, the old text stays, struck through and marked `Deprecated <date>`; no new id stacked on top (owner 2026-11-23). Rulings already posted as `Ruling <ID>:` issue comments stay until #336 moves them. No tracker: the doc alone. Never edit the spec.
3. **Which copy.** The file in the lane's worktree (`brief.worktree`); the main checkout when `brief.worktree` is missing or the folder is gone.
4. **Guard.** Write into another session's worktree only when `git -C <worktree> diff --quiet -- <file>` is clean, and only the rulings table and status block. Otherwise leave the file to the lane session and say so in `reply`.
5. **Close the loop.** Set `reply` (one or two plain sentences: what the agent will do, or the question it still has), `replyOn`, and `appliedOn`.

## How the Map finds epics

An epic is a GitHub issue of type `Epic` (`isEpicIssue` in `lane-core.js`); the `epic` label is gone. The connector's `list_issues` neither returns nor filters the type, so the page's `epics` list is one `search_issues` watch (`GH_EPICS` in `page.html`, query `type:Epic is:open`), kept to the issues whose `type` is `Epic`. Every epic block, plan placement and sub-issue watch hangs off that list.

The Map shows no epic blocks, with plan lanes under Standalone: that list came back empty or failed. Check in this order: the GitHub notice on the Map (a permission or connector message); `search_issues` in the artifact's stored `mcp` tools (the `files` listing shows the declaration); the query's answer in a session (`search_issues` with `type:Epic is:open` and `fields` including `type`); the epic itself (`gh issue list --type Epic`). If the search stops filtering by type, the fallback is one `issue_read` `get` per board row, which returns `issue_type`.

## Republish

Three calls, in this order, unless this session already published the board:

1. **Check for drift.** `Artifact` read with `paths: ["index.html", "lane-core.js", "lane-view.js"]` and compare each saved file with `git show HEAD:.claude/skills/ship-board/<file>` (`index.html` is `page.html` inside the publish skeleton). Compare with the last commit, never the working copy: your own edits are not drift. Port anything only the live copy has into the repo and commit it before going on.
2. **View the live version.** `Artifact` read with `url` only: no `path`, `paths` or `out_dir`. This is the one read a publish accepts as having viewed the page; the read in step 1 does not count.
3. **Publish once**, with the arguments below. A refusal that shows a diff also counts as the view: check its live-only lines against step 1, then publish again; the same content goes through.

`Artifact` publish with `file_path: page.html`, `url` the board URL, and `files: {"lane-core.js": "<abs path>", "lane-view.js": "<abs path>"}`. Omit `capabilities` by default so `{db, user, mcp}` carry forward; passing a partial set revokes the rest. The publish that adds a connector (GitHub beside Vercel) is the exception and passes the whole object: `db` with v7's current rules read back first and restated, `user`, and `mcp` with every server, Vercel included, each under the display name the publish result states.

## Rollback

Delete the docs the change created, `set` each lane and decision back from the newest backup, `~/claude-archive/2026-12-01-board-backup/` (`db/<collection>/<id>.json`; its README has the steps), then republish its `published-files/index.html` with the other two published files and the whole `capabilities.json` object. The 23 November backup is older than the scenarios, the review flows and the ship checkpoint content: restoring it would erase them.

## Tests

Never write to the board from a test; the harness runs the page on a mock store built from `test/fixtures/`.

- Unit: `node --test '.claude/skills/ship-board/test/*.test.mjs'` (quoted glob; a folder argument fails on Node 24)
- Tracker shape: `tracker.test.mjs` runs `parseTracker` and `checkEpicTracker` on markdown fixtures in `test/fixtures/trackers/`; the AI-native SDLC tracker there (`dev-cycle-2026-12-01.md`, its name on that date) is a dated snapshot, never the live tracker.
- Page: `node .claude/skills/ship-board/test/harness.mjs now decisions reference lane-data-views`; review flows and preview links: `lane-data-views lane-r19 lane-drain decisions map --script=test/flows.checks.mjs`; flags `--viewport=WxH`, `--scheme=light|dark`, `--brief=<laneId>=<file>`, `--order=lanes,decisions,collisions`, `--delay=<collection>=<ms>`, `--reject-next[=code]`, `--read-only`, `--script=<file.mjs>`. Each state prints one JSON line; screenshots go to `test/shots/`.
