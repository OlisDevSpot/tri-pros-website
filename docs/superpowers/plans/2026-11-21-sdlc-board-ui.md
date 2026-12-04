# SDLC Board UI Plan

> **Status**
> - Stage: build · tasks 1–6 done (the Map is live from GitHub) · tasks 7, 8 and 10 dropped 2026-12-03 (Orca is the cockpit) · tasks 9, 11, 12 and 13 left
> - Built on: `main` (the board source is `.claude/skills/sdlc-board/`) · Verified at: — · issue #316, a plan under the AI-native SDLC epic (#315)
> - Done: tasks 1–6; PR #339 and PR #341 merged 2026-11-25; the Map finds epics by issue type since 2026-12-01
> - Next: task 9, the epic overview, from its approved spec · task 13 is not shaped yet
> - Open: whether task 11 survives depends on the sync skill (#321), which the owner is deciding (2026-12-03) · which board jobs Orca really covers is tested in the epic pilot; what it can't do comes back here as a task
> - Blocked: this plan reads Project 3 Status, so it waits on the GitHub cleanup (#377)

**Spec:** `docs/superpowers/specs/2026-11-21-sdlc-board-ui-design.md`; the epic overview (task 9) has its own, `docs/superpowers/specs/2026-11-30-epic-overview-design.md`. Moved here from the body of #316 on 2026-12-03, with its tasks unchanged and task 13 added. The `Ruling BU<n>:` comments on #316 stay there.

## Tasks

` below (Ruling DC1 on #315). Only task 11 waits on the sync skill (#321); the rest ships first on the §8.4 fallbacks.
> - Rulings from 2026-11-23 on are `Ruling BU<n>:` comments below (BU = board UI; the number matches the decision here).
> - Open: none. How the overview reads a tracker (`get_file_contents` on the branch the epic issue links to; only the standard `## Requirements` and `## Rulings` shape is parsed) is settled in the epic overview spec. Blocked: task 11 only, on #321; task 9's verification also waits on the trade scenes tracker's move to the standard shape (#302).

## Tracker

This plan's tasks. Each line: status, what it waits on, where the work is. Tasks 1, 4, 5 and 12 were sub-issues before DC1; the open sub-issues were folded in here and closed as not planned.

- [x] **1. Back up the board; R0–R8 into #315's body; `requirements` collection deleted** · #323 (closed)
- [x] **2. Link lane rows to their issues** · done 2026-11-24: epic row `issue-315` for the AI-native SDLC; #305 blocked by #308 on GitHub (the row's hand-written blocker); #307 linked under epic #305 (#303 was already under #302). The 7 rows with no `issue`: 5 are shipped (no issue needed) and `foundation` and `scene-lab` get theirs from #336.
- [x] **3. Split bundled lanes (Data views, Filter rules)** · moved to #336 (2026-11-24), which owns the docs-to-issues migration; #309 is its first slice.
- [x] **4. Lane hook finds and creates rows by the issue number in the branch** · #326 (closed)
- [x] **5. One shared rule set in `lane-core.js`; per-tool fake connector in the harness** · PR #339 merged 2026-11-25 (#327)
- [x] **6. The Map from GitHub, and the first republish with GitHub** · PR #341 merged 2026-11-25 (stacked on PR #339; epic header per decision 37); republished from `main` with GitHub (decision 38); since 2026-12-01 the Map finds epics by issue type, not the `epic` label · was #328
   - Tab "Now" becomes "Map"; Decisions, Merge, Flow, Setup and Reference are unchanged.
   - Membership comes from `get_sub_issues` per epic row; kind from labels and parent; a row with no issue shows under Standalone, marked "no issue yet".
   - Map-level reads stay inside the watch budget in §7 (well under 64), refresh every 120 s, and each connector has its own notice; awaiting approval shows one button.
   - GitHub text renders as text only; links only https on github.com or vercel.app.
   - Harness at 1280, 820 and 390, light and dark, including GitHub denied: no overflow, no console errors, block contents asserted; the Map baseline replaces the Now baseline.
   - Republish on the owner's go with the full capability set (v7's `db` rules read back first, `user`, `mcp` with Vercel and GitHub); one live read checked on the real page.
- ~~**7. Status strip and the row chips**~~ · was #329 · **Dropped 2026-12-03 (owner, OR1 in the epic tracker): Orca covers it; what the Orca pilot shows it can't do comes back as a task.**
   - One repo-wide PR list joined on the head branch; `get` (for conflicts) and check runs only for open PRs; every Vercel deploy kept per branch.
   - Each predicate follows §6.1 and §3: "ready to merge" needs open, checks passing, no conflicts and a ready preview; "gone quiet" uses the lane's own activity and 4 days.
   - A count whose source has not answered shows "—", never 0.
   - Preview chip says "not pushed" for a lane past build with no PR.
   - Harness states for each filter assert which rows stay undimmed, at three sizes and both themes.
- ~~**8. Toolbar: search, kind switch, folds**~~ · was #330 · **Dropped 2026-12-03 (owner, OR1 in the epic tracker): Orca covers it; what the Orca pilot shows it can't do comes back as a task.**
   - A search hit opens its epic and highlights the text; a miss shows what search covers and offers Clear; folds are untouched.
   - Kind counts match the blocks.
   - Folds survive a reload and degrade to "reset each visit" when browser storage throws.
   - On the phone the kind switch fills the width and Collapse all hides.
   - Harness states for a hit, a miss, each kind and all folded, with assertions.
- [ ] **9. Epic overview: Journey, Timeline, Your move, Requirements, Decisions, Threads** · waits on 6, 1 · was #331
   - Spec: [`docs/superpowers/specs/2026-11-30-epic-overview-design.md`](https://github.com/OlisDevSpot/tri-pros-website/blob/main/docs/superpowers/specs/2026-11-30-epic-overview-design.md) (approved 2026-12-01); it wins over the bullets below. Its verification waits on the trade scenes tracker (#302) moving to the standard shape.
   - "This release" = an open plan whose PR merged into the epic branch, or whose lane is in flight; Next/Later by P0–P1 vs the rest.
   - Requirements: read from the epic's tracker file (ADR-0007); malformed rows shown as text, never dropped; "no requirements yet" with a link when absent.
   - Rules: read from the tracker's rulings table (ADR-0007), dates from each row; an overridden ruling shows its new text with the struck-through deprecated text folded; the file loads only while the overview is open, and a tracker that fails to load is named in one line.
   - Fixtures from real comments, including WF8's override.
   - Harness: each tab at three sizes and both themes.
- ~~**10. Lane page folded into the map**~~ · was #332 · **Dropped 2026-12-03 (owner, OR1 in the epic tracker): Orca covers it; what the Orca pilot shows it can't do comes back as a task.** The existing lane page stays, with its review flows (#365).
   - The blocker map uses `resolveDeps`, shows "blockers as of <date>" (amber when never copied), and draws no edge for epic membership.
   - Activity counts only the lane's own commits (the PR's when it has one, else the branch's less main's), plus deploys and check-ins.
   - Files per area load when the page opens (PR files when a PR exists).
   - The edit form no longer writes `pr` or `blockedBy`.
   - Flash only on board-db changes not made by this page; reduced motion gets an outline.
   - Harness: the Data views lane page at three sizes and both themes, blocker map scrolling inside its own box.
- [ ] **11. Live check against the sync skill's data; the owner's iPad and phone look closes #316** · waits on #321, 9 · was #333
   - With sync-written rows, the release map, areas, blocker map and overlaps row read from them and the fallback stand-ins are gone.
   - "blockers as of" and the snapshot age reflect the sync's dates.
   - The owner's iPad and phone look passes.
- [ ] **12. Docs: glossary, CLAUDE.md, agent docs, ship-board skill** · PR #338 closed unmerged, #334 closed; still open here
- [ ] **13. Lanes drawn from GitHub and git; copy to continue** · waits on #377 · from the flow untangle spec (`docs/superpowers/specs/2026-12-01-flow-untangle-design.md`, piece 4); not shaped yet
   - Lanes are drawn from issues, Project 3 Status, PRs and branches; the stored lane rows go, and the SessionStart hook (`.claude/hooks/lane-context.sh`) stops asking each session to write its row.
   - Decisions show as links to the lane's issue; the migration stubs and finished rows are deleted (backup: `~/claude-archive/2026-12-01-board-backup/`).
   - Every plan and every epic has a copy command that continues it in a new session ("resume issue #N").
   - The database keeps briefs and review flows, and nothing else that has a home elsewhere.
