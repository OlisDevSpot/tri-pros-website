# Epic Tracker Standard Plan

> **Status**
> - Stage: shipped · accepted by the owner and closed 2026-12-03 (#375) · tasks 1–6 done 2026-12-01 · task 7 is dropped as a task: an epic tracker moves to the standard when its epic is next worked (`docs/agents/issue-tracker.md`, Rulings) · the owner's review of the AI-native SDLC tracker was the 2026-12-03 distillation (81 rows to 28)
> - Built on: `main` (WF16), plus one commit on `feat/302-trade-scenes` (`404a88ae1`) · Verified at: `main@0e1f46794` 2026-12-01 (90 sdlc-board unit tests pass; `build.mjs` checks pass; the tracker byte-identical on both branches)
> - Done: rulings ET1–ET12 and the glossary (`8c64e9649`); docs amended (`47c18ac9e`); task 1 parser and shape check (`458b0d092`); task 2 sort, accepted by the owner as it stood ("Proceed", 2026-12-01; `7550dd197`); task 3 every spec-bound row confirmed in its spec (no spec edit needed), issues #380 and #381 (plans under #302), #382–#414 (Feature Requests), #415 (chore), then folded on the owner's word to 10 open (seven themed Feature Requests #383, #384, #385, #387, #390, #392, #401; five already built and closed as completed; #406 and #410 not planned; 19 closed as duplicates of their theme); task 4 `build.mjs` wrote the tracker, 760 lines to 107; task 5 landed on `main` (`0e1f46794`) and the epic branch (`404a88ae1`), #302's tracker link on `main` and its Done when lines citing #380 and #381, a ship-board test keeping the tracker in shape
> - Next: the owner reviews the AI-native SDLC tracker by exception (task 6 landed `f7c95f441`: 84 rows to 79 requirement rows in five groups; EP4, SC4, SC15, FU2 and FU10 retired behind `ce6245f16`) · task 7, the other epic trackers, each before its overview is first used
> - Open: none
> - Blocked: none

> **For agentic workers:** build task 1 with `/implement` and `mattpocock-skills:tdd`; review with `mattpocock-skills:code-review`. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** every epic tracker takes one shape: the epic's north star, holding what binds its plans and what has happened, with nothing about how a plan is built and no future work. The board's epic overview (#316, task 9) reads it live. The trade scenes tracker (epic #302) moves first. Its register of 331 requirement rows, 142 log rows and 23 tally rows is pruned to the epic-wide requirements; everything else goes to the plans' specs, issues or git history, and nothing is lost on the way.

**The shape** (ET3–ET8; terms in `GLOSSARY.md`):

```
# <Epic name>: Epic Tracker
Tracker for issue #N (ADR-0007). One sentence: the body is the contract, this file the north star.

> **Status**   Stage · Built on · Verified at · page · Done · Next · Open · Blocked

## Context        what the epic is for and how it should feel; the specs that hold the design;
                  the pointer to any retired register
## Requirements   ### Scope · ### Rules · ### Constraints · ### Decisions · ### How the work runs
                  (a group with no rows is left out), each a table:
                  | ID | Requirement | Status | Decided |     status: agreed · open · proposed
## Log            - **YYYY-MM-DD** one event: a release, a merge into the epic branch, a spec approved,
                  a plan sliced, a requirement added or retired
```

## Rulings

| ID | Ruling | Date |
|---|---|---|
| ET1 | A row stays as a requirement when a fresh session building a later plan could break it without noticing, and the owner would call that a bug, not a different design. A build instruction ("add a zoom", "Modify opens with the cursor in its search") does not: it belongs to its plan until built, and to the code after. Narrowed by ET7. | 2026-12-01 |
| ET2 | Rows that fail the test are deleted. The tracker's Context keeps one line pointing at the commit that holds the full register (`git show <sha>:<path>`), so every old citation still resolves. IDs are never reused; new rows start after the highest. Unbuilt work that no spec holds becomes a `Feature Request` issue, one per idea, quoting its rows. | 2026-12-01 |
| ET3 | An epic tracker has a status block, `## Context`, `## Requirements` and a log. No order table and no list of plans: the sub-issues and blocked-by links are the order (EP2), and the status block's Next line is the only navigation. No copy of Done when: it lives on the issue. No separate cross-plan section: a contract between plans is a requirement. | 2026-12-01 |
| ET4 | The log keeps the name `## Log` and holds the epic's events only: releases, merges into the epic branch, specs approved, plans sliced, reshapes. Build detail, tuning and commit ranges belong in the plan's tracker and in git. The full old log retires behind the same commit pointer. | 2026-12-01 |
| ET5 | In an epic tracker, requirements and rulings are the same thing: there is no `## Rulings`. Every owner decision that binds the epic is a requirement row, overridden in place (new text on top, the old struck through). An order ruling that has been carried out is a log event. | 2026-12-01 |
| ET6 | ET5 covers epic trackers only, for now. Plan trackers keep their rulings tables; the overview's Decisions tab reads plans' rulings only. | 2026-12-01 |
| ET7 | A requirement is epic-wide: it binds two or more of the epic's plans, or the whole epic. A rule for one plan lives in that plan's spec or tracker. Requirements sit under five fixed `###` groups, the same in every epic: Scope, Rules, Constraints, Decisions, How the work runs. A group with no rows is left out. | 2026-12-01 |
| ET8 | Three status words: agreed, open (an owner question not yet answered, stated in the row) and proposed (Claude's reading, awaiting the owner). A trial is agreed with "Trial until <when>" in its text. Fixed columns `| ID | Requirement | Status | Decided |`; Decided holds who and when ("owner, 2026-10-16; changed 2026-11-30"). A requirement that no longer binds is deleted, with a log event. | 2026-12-01 |
| ET9 | Claude sorts every entry to one destination and shows it on the study page, with each kept row's old text beside its trimmed text. Trimming only removes words; a rule that can't be trimmed without rewording is flagged. The owner reads the kept requirements in full and reviews the rest by exception, in chat. Nothing is deleted before its destination exists. | 2026-12-01 |
| ET10 | Future work leaves the tracker. Work the epic's Done when names becomes a plan sub-issue, `needs-info` until shaped. Anything else becomes a `Feature Request` issue that is not a sub-issue, whose body says `Refs #<epic>` and quotes its rows, one per idea. Tally rows the owner strikes retire. Schema cleanup is a `chore`. Nothing opens on GitHub until the owner has reviewed the list. | 2026-12-01 |
| ET11 | The epic's tracker lives on `main` (owner, same day, `5e3fbcce2`). The reshape lands in one sitting as two pushes: the docs push on `main`, then one commit on `feat/302-trade-scenes` that makes its copy byte-identical, built with a temporary index and `git commit-tree` (no checkout). From then on the tracker is edited only on `main`. The retired-register pointer names `9fe2d1e32`; #302's tracker link points at `main`. | 2026-12-01 |
| ET12 | This work is a plan issue under the AI-native SDLC epic (#315), not under #302: it sets the standard, and trade scenes is the pilot. The parser comes first and is the guard. Converting the AI-native SDLC tracker and the other epic trackers are tasks in this tracker, with no issues of their own. | 2026-12-01 |

## Global Constraints

- **Vehicle (WF16):** everything is docs or skill code: commit on `main` by explicit path, push, then `bash scripts/catch-up-worktrees.sh` and report the worktrees it refuses. The one exception is task 5's commit on `feat/302-trade-scenes`, built without a checkout.
- Never stash, checkout, reset, rebase or force-push. Never start a dev server, never `pnpm build`, no DB writes.
- **Outward writes wait for the owner:** issues open only after the owner reviews task 2's list; issue bodies are re-read live before any edit (#302's especially).
- **Source of the register:** `git show 9fe2d1e32:docs/plans/2026-10-16-trade-scenes-epic.md`. Not `main`'s copy (the 25 Nov rescue, 31 lines behind), and not `.worktrees/trade-scenes` (old uncommitted edits, already rescued).
- **Words:** a kept requirement is the owner's text with words removed, never paraphrased. Issues, PRs and requirements are named in words with the code as a handle.
- Comments say why, never what. No new `DOCS.md`. Format rules live in `checkEpicTracker`, not in a convention doc.
- The one-off files (`mapping.json`, the generator) sit in `docs/superpowers/plans/2026-12-01-epic-tracker-standard/` and are deleted with this tracker.

## Review Focus

1. **R158 holds an escaped pipe** (`Before \| After`). The parser reads `\|` as text, never as a column break. Test in task 1.
2. **Nothing lost.** The accounting check fails unless each of R1–R331, T1–T23, the 142 log rows, §2 Order's open rows, §2a's bullets and §3a's items has exactly one destination, and each kept requirement appears exactly once in the output. Task 4.
3. **Trims only remove words.** For every kept row, the trimmed text's words are an in-order subsequence of the source text's words; a row that fails is flagged for the owner, not silently reworded. Task 4.
4. **The spec copies of the HVAC real-world models design differ** between `main` and the epic branch (33 lines, 2026-12-01). Settle which copy is live before adding a one-plan row to it. Task 3.
5. **Identical bytes after task 5:** `git diff origin/main origin/feat/302-trade-scenes -- docs/plans/2026-10-16-trade-scenes-epic.md` prints nothing.
6. **Issue #366 (TS4 plan 1, Property facts on file) cites R237–R265 and R280 in its body.** Every one of those IDs is either kept or resolvable through the pointer; the body is not rewritten.

---

### Task 1: Parser and shape check

**Files:** `.claude/skills/sdlc-board/lane-core.js`, `.claude/skills/sdlc-board/test/lane-core.test.mjs` (or a new `tracker.test.mjs`), fixtures under `test/fixtures/`.

- [x] `parseTracker(markdown)` as the overview spec §4 defines it: reads only `## Requirements` and `## Rulings`, each up to the next `## `; tables found by header; groups from `###` headings with their intro paragraph; `\|` kept as text; a malformed row kept as text, never dropped. It still reads `## Rulings`, because plan trackers keep them (ET6).
- [x] `statusWord(cell)`: the first word, lower-cased.
- [x] `checkEpicTracker(markdown)` → a list of problems, empty when the tracker is in the standard shape:
  - the sections are Context, Requirements and Log, with no `## Rulings` and no other `##`;
  - `###` groups only from the five names, in their order;
  - every table header is exactly `| ID | Requirement | Status | Decided |`;
  - every status word is agreed, open or proposed;
  - IDs are unique;
  - every log line starts `- **YYYY-MM-DD**`.
- [x] Tests: a minimal valid tracker; one fixture per rule broken; the escaped pipe; the AI-native SDLC tracker (#315) as it stands, asserting the problems it has today (`## Rulings`, its group names, its extra columns), so task 6 turns that test green.
- [x] Check: `node --test '.claude/skills/sdlc-board/test/*.test.mjs'` passes.

### Task 2: Sort the trade scenes register

**Files:** `docs/superpowers/plans/2026-12-01-epic-tracker-standard/mapping.json`; the study page (republish the same artifact).

- [x] Every entry gets one destination: a requirement in a named group (with its trimmed text); a named spec (one plan); a named issue to open (plan sub-issue, `Feature Request` or `chore`); a log event (with its one line); or retired. Entries:
  - R1–R331;
  - T1–T23 and the declined tally row;
  - the 142 log rows, kept as events or retired;
  - §2 Order's rows that are not done;
  - §2a's 23 bullets;
  - §3a's six items.
- [x] Draft the Context paragraph (what the epic is for and how it should feel) from #302's lead paragraph and the register's purpose rows, in the owner's words where they exist; it is reviewed with the kept requirements.
- [x] Republish the study page: filters by destination; kept requirements in full with old text beside trimmed text; borderline rows flagged; the issues to open listed with their source rows; the tally with a strike-out column for the owner.
- [x] Owner review: the kept requirements in full, the rest by exception in chat. Each answer goes into `mapping.json` the same sitting.

### Task 3: Homes for what leaves

- [x] For each row bound for a spec: confirm the spec holds it (by ID or by content). A missing one is added to the spec, by explicit path, on the branch or branches where that spec lives (Review Focus 4).
- [x] Open the two plan sub-issues under #302 named in its Done when: the lot on the prod page, and the scene opening from a meeting (TS4 design 2). Both `needs-info`, `enhancement`, `area:sales-flow`, `--parent 302`; the owner sets their priority.
- [x] Open each reviewed `Feature Request` (type `Feature Request`, not a sub-issue, body `Refs #302` plus its quoted rows) and the frozen-columns `chore` (T23).
- [x] Record every issue number in `mapping.json`.

### Task 4: Write the reshaped tracker

**Files:** `docs/superpowers/plans/2026-12-01-epic-tracker-standard/build.mjs` (one-off), output `docs/plans/2026-10-16-trade-scenes-epic.md`.

- [x] The generator reads the source at `9fe2d1e32` and `mapping.json`, and writes the tracker in the shape above.
  - **Status block:** rewritten for the new shape; Next is the next move across #302's plans.
  - **Context:** the reviewed paragraph; links to the foundation, home scene and current specs; the pointer "Requirements and log entries retired in the 2026-12-01 reshape (#375) are in the full register at `9fe2d1e32`: `git show 9fe2d1e32:docs/plans/2026-10-16-trade-scenes-epic.md`".
  - **Requirements:** the kept rows in the five groups, sorted by ID inside each.
  - **Log:** the kept events, oldest first, ending with "2026-12-01 Reshaped to the epic tracker standard (#375)".
- [x] Checks, all of which must pass:
  - `checkEpicTracker` on the output returns nothing;
  - the accounting check (Review Focus 2);
  - the trim check (Review Focus 3);
  - the file is under 1 MB.

### Task 5: Land it

- [x] Re-read #302's body live; repoint its Tracker link to `blob/main/docs/plans/2026-10-16-trade-scenes-epic.md`; change nothing else.
- [x] Docs push on `main`: the tracker (replacing the 25 Nov rescue copy) by explicit path; push; `bash scripts/catch-up-worktrees.sh`.
- [x] Epic branch: from `origin/feat/302-trade-scenes`, a temporary index (`GIT_INDEX_FILE`), `git read-tree`, `git update-index --cacheinfo` with the blob just pushed to `main`, `git write-tree`, `git commit-tree -p origin/feat/302-trade-scenes`, `git push origin <sha>:refs/heads/feat/302-trade-scenes`. No checkout. Then Review Focus 5.
- [x] Add the reshaped tracker as the second parser fixture in task 1's tests.
- [x] Update the #302 lane row on the board (next step), the overview spec's status block, and this tracker's status block.

### Task 6: AI-native SDLC tracker to the standard

- [x] The same sort for `docs/plans/2026-11-29-ai-native-sdlc-epic.md`: R0–R8 and the EP and SC rulings into the five groups, keeping their IDs; the Lean cut, Source and Agreed on / Updated columns retire behind a pointer; the log keeps events only. The owner reviews the kept rows. Task 1's AI-native SDLC test turns green.
- [x] Re-read the file live first: other sessions write to it daily.

### Task 7: The other epic trackers

- [ ] Before each epic's overview is first used, its tracker gets the same sort: meeting flow, analytics, CASL permissions, records, and any other `docs/plans/*-epic.md`. One owner review each; no issues of their own (ET12).
