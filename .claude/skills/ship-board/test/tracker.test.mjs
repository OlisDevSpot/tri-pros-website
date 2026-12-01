import test from "node:test"; import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "../lane-core.js"; const C = globalThis.LaneCore;

test("statusWord is the first word, lower-cased, without emphasis", () => {
  assert.equal(C.statusWord("agreed"), "agreed");
  assert.equal(C.statusWord(" **Open** (asked 2026-12-01)"), "open");
  assert.equal(C.statusWord("_Proposed_, by Claude"), "proposed");
  assert.equal(C.statusWord("~~open~~ agreed"), "agreed");
  assert.equal(C.statusWord(""), "");
});

const fixture = (name) => readFileSync(new URL("./fixtures/trackers/" + name, import.meta.url), "utf8");
const VALID = fixture("valid-epic.md");

test("parseTracker reads the requirement groups, their intros and rows", () => {
  const { requirements, rulings } = C.parseTracker(VALID);
  assert.equal(requirements.found, true);
  assert.deepEqual(requirements.groups.map((g) => [g.title, g.intro, g.rows.map((r) => r.id)]), [
    ["Scope", "The shed and its path, nothing in the house.", ["R1", "R2"]],
    ["Rules", "", ["R3"]],
    ["How the work runs", "", ["R4"]],
  ]);
  const r2 = requirements.groups[0].rows[1];
  assert.equal(r2.text, "A gravel path from the back door.");
  assert.equal(r2.status, "proposed");
  assert.deepEqual(r2.cells, { ID: "R2", Requirement: "A gravel path from the back door.", Status: "proposed", Decided: "Claude, 2026-11-02" });
  assert.deepEqual(rulings, { found: false, rows: [] });
});

const withRows = (...rows) => ["# T", "## Context", "## Requirements", "### Rules", "| ID | Requirement | Status | Decided |", "|---|---|---|---|", ...rows, "## Log"].join("\n");
const rowsOf = (md) => C.parseTracker(md).requirements.groups.flatMap((g) => g.rows);

test("an escaped pipe is cell text, never a column break", () => {
  const [r] = rowsOf(withRows("| R158 | **Omni Modify: Before \\| After by system as the baseline** | agreed | owner, 2026-11-01 |"));
  assert.equal(r.text, "**Omni Modify: Before | After by system as the baseline**");
  assert.equal(r.status, "agreed");
  assert.equal(r.cells.Decided, "owner, 2026-11-01");
});

test("a malformed row is kept as text, never dropped", () => {
  const rows = rowsOf(withRows("| R1 | Doors open outward. | agreed | owner, 2026-11-01 |", "| R2 | A path, its status lost |", "| R3 | Cedar. | agreed | owner, 2026-11-03 |"));
  assert.deepEqual(rows.map((r) => r.id), ["R1", "R2", "R3"]);
  assert.equal(rows[1].malformed, true);
  assert.equal(rows[1].text, "| R2 | A path, its status lost |");
  assert.equal(rows[1].status, null);
});

test("an override in place keeps the struck text as earlier", () => {
  const [r] = rowsOf(withRows("| R5 | Squash plan PRs; merge-commit checkpoints. ~~Squash-merge only.~~ Deprecated 2026-11-26 (SC2) | agreed | owner, 2026-11-17; changed 2026-11-26 |"));
  assert.equal(r.text, "Squash plan PRs; merge-commit checkpoints. Deprecated 2026-11-26 (SC2)");
  assert.deepEqual(r.earlier, ["Squash-merge only."]);
});

test("parseTracker still reads a plan tracker's rulings", () => {
  const md = ["# Plan", "## Rulings", "", "| ID | Ruling | Date |", "|---|---|---|",
    "| ET1 | Keep the rows that bind. ~~Keep every row.~~ | 2026-12-01 |", "| ET2 | broken row |", "",
    "A trailing note.", "## Global Constraints", "| ID | Ruling | Date |", "|---|---|---|", "| X1 | Not a ruling. | 2026-12-01 |"].join("\n");
  const { requirements, rulings } = C.parseTracker(md);
  assert.deepEqual(requirements, { found: false, groups: [] });
  assert.equal(rulings.found, true);
  assert.deepEqual(rulings.rows, [
    { id: "ET1", text: "Keep the rows that bind.", date: "2026-12-01", earlier: ["Keep every row."], malformed: false },
    { id: "ET2", text: "| ET2 | broken row |", date: null, earlier: [], malformed: true },
  ]);
});

test("parseTracker ignores headings inside a code fence", () => {
  const md = ["# T", "## Context", "```", "## Requirements", "| ID | Requirement |", "```", "## Log"].join("\n");
  assert.equal(C.parseTracker(md).requirements.found, false);
});

test("checkEpicTracker finds nothing in a tracker of the standard shape", () => {
  assert.deepEqual(C.checkEpicTracker(VALID), []);
});

// Each case breaks one rule of the valid fixture and expects that rule's problem, and only that one.
const broken = (from, to) => { assert.ok(VALID.includes(from), from); return C.checkEpicTracker(VALID.replace(from, to)); };
test("shape: the title, then only Context, Requirements and Log, in that order", () => {
  assert.deepEqual(broken("# Garden shed: Epic Tracker\n", ""), ["The file does not open with a # title."]);
  assert.deepEqual(broken("## Log", "## Rulings\n\n| ID | Ruling | Date |\n|---|---|---|\n| D1 | Cedar. | 2026-11-03 |\n\n## Log"),
    ["## Rulings is not allowed in an epic tracker: each ruling is a requirement row, overridden in place."]);
  assert.deepEqual(broken("## Log", "## Order\n\n## Log"), ["## Order is not one of the sections: Context, Requirements, Log."]);
  assert.deepEqual(broken("## Context\n\nA shed the owner can build in a weekend. The design lives in `docs/specs/shed.md`.\n\n", ""), ["## Context is missing."]);
  const swapped = VALID.replace("## Log", "## Context\n\nMoved.\n\n## Log").replace("## Context\n\nA shed", "A shed");
  assert.deepEqual(C.checkEpicTracker(swapped), ["The sections are in the wrong order: Requirements, Context, Log; the order is Context, Requirements, Log."]);
  assert.deepEqual(broken("> **Status**", "### Status\n> **Status**"), ["### Status sits before the first section; only a # title, an intro and the status block go there."]);
});
test("groups: only the five names, in their order, none empty", () => {
  assert.deepEqual(broken("### Rules", "### Safety"), ["### Safety under Requirements is not one of the groups: Scope, Rules, Constraints, Decisions, How the work runs."]);
  assert.deepEqual(broken("## Log", "### How the work runs\n\n| ID | Requirement | Status | Decided |\n|---|---|---|---|\n| R5 | Weekends only. | agreed | owner, 2026-11-04 |\n\n## Log"),
    ["### How the work runs appears twice under Requirements."]);
  const moved = VALID.replace("### Scope", "### Decisions");
  assert.deepEqual(C.checkEpicTracker(moved), ["### Rules comes after ### Decisions; the order is Scope, Rules, Constraints, Decisions, How the work runs."]);
  assert.deepEqual(broken("### How the work runs", "### Constraints\n\nNothing yet.\n\n### How the work runs"), ["### Constraints has no rows; leave an empty group out."]);
  assert.deepEqual(broken("### Scope", "Loose words before the groups.\n\n### Scope"), ["Requirements has text before its first group; every requirement sits in a ### group."]);
});
test("columns: every requirements table is ID, Requirement, Status, Decided", () => {
  assert.deepEqual(broken("| ID | Requirement | Status | Decided |\n|---|---|---|---|\n| R3", "| ID | Requirement | Status | Source | Decided |\n|---|---|---|---|---|\n| R3"),
    ["The table under ### Rules has the columns ID, Requirement, Status, Source, Decided; the standard is ID, Requirement, Status, Decided.",
      "R3 under ### Rules has 4 cells, its table has 5 columns: \"| R3 | Doors open outward. | agreed | owner, 2026-11-01 |\"."]);
  assert.deepEqual(broken("| R3 | Doors open outward. | agreed | owner, 2026-11-01 |", "| R3 | Doors open outward. | agreed |"),
    ["R3 under ### Rules has 3 cells, its table has 4 columns: \"| R3 | Doors open outward. | agreed |\"."]);
});
test("status words: agreed, open or proposed", () => {
  assert.deepEqual(broken("| agreed | owner, 2026-11-01 |\n\n### How", "| trial | owner, 2026-11-01 |\n\n### How"), ["R3 has the status \"trial\"; use agreed, open or proposed."]);
  assert.deepEqual(broken("| R4 | Which timber? Pine or cedar, asked 2026-11-03. | open |", "| R4 | Which timber? Pine or cedar, asked 2026-11-03. |  |"), ["R4 has no status; use agreed, open or proposed."]);
});
test("IDs are unique across the file", () => {
  assert.deepEqual(broken("| R3 |", "| R1 |"), ["R1 is used 2 times."]);
});
test("log: every line is a dated list item", () => {
  assert.deepEqual(broken("- **2026-11-03** The roof plan sliced.", "- **2026-11-03** The roof plan sliced.\n  wrapped onto a second line\n- 2026-11-04 No bold date."),
    ["Line 40 under ## Log does not start \"- **YYYY-MM-DD**\": \"  wrapped onto a second line\".",
      "Line 41 under ## Log does not start \"- **YYYY-MM-DD**\": \"- 2026-11-04 No bold date.\"."]);
});

// A dated snapshot, never the live file: the live tracker changes daily and will move to the standard shape.
const DEV_CYCLE = fixture("dev-cycle-2026-12-01.md");
test("parseTracker reads the dev cycle tracker whole", () => {
  const { requirements, rulings } = C.parseTracker(DEV_CYCLE);
  assert.deepEqual(requirements.groups.map((g) => g.rows.length), [4, 3, 4, 4, 3, 3, 3, 9]);
  assert.equal(requirements.groups.flatMap((g) => g.rows).filter((r) => r.malformed).length, 0);
  assert.match(requirements.groups[7].intro, /^You run the parallel ship flow from the iPad/);
  const r11 = requirements.groups[0].rows[0];
  assert.equal(r11.status, "trial");
  assert.deepEqual(r11.earlier, ["The epic branch has no checkout and keeps its draft checkpoint PR into main open."]);
  assert.equal(rulings.rows.length, 22);
  assert.deepEqual([rulings.rows[0].id, rulings.rows[21].id, rulings.rows[21].date], ["EP1", "SC16", "2026-11-26, amended 2026-12-01"]);
});
test("checkEpicTracker lists what the dev cycle tracker must change", () => {
  const OLD = "ID, Requirement, Status, Lean cut, Source, Agreed on, Updated";
  const group = (name, columns = OLD) => [
    "### " + name + " under Requirements is not one of the groups: Scope, Rules, Constraints, Decisions, How the work runs.",
    "The table under ### " + name + " has the columns " + columns + "; the standard is ID, Requirement, Status, Decided.",
  ];
  assert.deepEqual(C.checkEpicTracker(DEV_CYCLE), [
    "## Rulings is not allowed in an epic tracker: each ruling is a requirement row, overridden in place.",
    "Requirements has text before its first group; every requirement sits in a ### group.",
    ...group("R1 Lanes stay out of each other's way"),
    "1.1 has the status \"trial\"; use agreed, open or proposed.",
    ...group("R2 Seeing a lane's progress"),
    ...group("R3 Review"),
    ...group("R4 One place for status"),
    ...group("R5 Shipping"),
    ...group("R6 Safety and environment"),
    ...group("R7 Measured, and it gets better"),
    ...group("R8 Working from anywhere", "ID, Requirement, Status, Source, Builds on, Agreed on, Updated"),
  ]);
});

test("review fixes: a fence closes only on its own marker, and statusWord is the first word", () => {
  const md = ["# T", "## Context", "````", "```", "## Requirements", "```", "````", "## Log"].join("\n");
  assert.equal(C.parseTracker(md).requirements.found, false);
  assert.equal(C.parseTracker(["# T", "```", "~~~", "## Requirements", "```"].join("\n")).requirements.found, false);
  assert.equal(C.statusWord("2026-12-01 agreed"), "2026-12-01");
  assert.equal(C.statusWord("N/A"), "n/a");
  assert.equal(C.statusWord("agreed, trial until March"), "agreed");
});
test("review fixes: a row without a leading pipe stays in its table", () => {
  const rows = rowsOf(withRows("| R1 | Doors open outward. | agreed | owner, 2026-11-01 |", "R2 | A path. | agreed | owner, 2026-11-02 |"));
  assert.deepEqual(rows.map((r) => [r.id, r.status, r.malformed]), [["R1", "agreed", false], ["R2", "agreed", false]]);
});
test("review fixes: a group holds an intro and its table, and the preamble holds no table", () => {
  assert.deepEqual(broken("## Log", "A note after the table.\n\n#### A sub-heading\n\n## Log"),
    ["### How the work runs has text after its table: \"A note after the table.\"; a group holds an intro paragraph and its table.",
      "### How the work runs has text after its table: \"#### A sub-heading\"; a group holds an intro paragraph and its table."]);
  assert.deepEqual(broken("> **Status**", "| a | b |\n|---|---|\n| 1 | 2 |\n\n> **Status**"), ["A table sits before the first section; only a # title, an intro and the status block go there."]);
});

// Epic trackers already moved to the standard stay in it: an edit that breaks the shape fails here.
const STANDARD_EPIC_TRACKERS = ["docs/plans/2026-10-16-trade-scenes-epic.md"];
for (const path of STANDARD_EPIC_TRACKERS) {
  test(`${path} is in the standard epic tracker shape`, () => {
    const md = readFileSync(new URL("../../../../" + path, import.meta.url), "utf8");
    assert.deepEqual(C.checkEpicTracker(md), []);
    assert.ok(C.parseTracker(md).requirements.groups.length > 0);
  });
}
