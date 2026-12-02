import test from "node:test"; import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import "../lane-core.js"; const C = globalThis.LaneCore;

const refs = (message) => C.closingReferences({ message });

test("closingReferences reads every keyword form, in any case, with or without a colon", () => {
  const words = ["close", "closes", "closed", "fix", "fixes", "fixed", "resolve", "resolves", "resolved"];
  words.forEach((w, i) => {
    const n = 100 + i;
    assert.deepEqual(refs(w + " #" + n), [n], w);
    assert.deepEqual(refs(w.toUpperCase() + " #" + n), [n], w.toUpperCase());
    assert.deepEqual(refs(w[0].toUpperCase() + w.slice(1) + ": #" + n), [n], w + " with a colon");
  });
});

test("closingReferences reads #N and this repo's owner/repo#N, and no other repo's", () => {
  assert.deepEqual(refs("Fixes OlisDevSpot/tri-pros-website#302"), [302]);
  assert.deepEqual(refs("fixes olisdevspot/Tri-Pros-Website#302"), [302]);
  assert.deepEqual(refs("Fixes vercel/next.js#302"), []);
  assert.deepEqual(refs("Fixes someone/tri-pros-website#302"), []);
});

test("closingReferences reads a whole commit message, one keyword per issue", () => {
  const squash = "feat(data-views): table density (#412)\n\n* wip\n\n* fix(table): the header sticks\n\ncloses #358\n\n* chore: tidy, Resolves: #359, #360";
  assert.deepEqual(refs(squash), [358, 359]);
  assert.deepEqual(refs("Closes #308, closes #356, closes #357\nRefs #354"), [308, 356, 357]);
  assert.deepEqual(refs("closes #5 and again closes #5"), [5]);
});

test("closingReferences skips keywords and numbers inside words, and Refs", () => {
  assert.deepEqual(refs("prefixes #12"), []);
  assert.deepEqual(refs("hotfix #12"), []);
  assert.deepEqual(refs("unresolved #12"), []);
  assert.deepEqual(refs("fixes #12th item"), []);
  assert.deepEqual(refs("fixes #12abc"), []);
  assert.deepEqual(refs("fixes#12"), []);
  assert.deepEqual(refs("fixes the bug in #12"), []);
  assert.deepEqual(refs("Refs #354, refs #302, Ref: #9"), []);
  assert.deepEqual(refs("fix(dev-flow): review fixes for the gate (#376)"), []);
  assert.deepEqual(refs(""), []);
  assert.throws(() => C.closingReferences({}), /message must be text/);
});

test("the epic-scan warning line names the epic and its source, and never parses as a closing reference", () => {
  const byCommit = C.epicScanWarning({ epic: 302, commit: "0e1f46794513fa9f8d33484f8b60aee9777c2f13" });
  const byLink = C.epicScanWarning({ epic: 302, link: true });
  assert.equal(byCommit, "Warning: epic #302 is open and this merge would close it (commit 0e1f46794 names it after a closing keyword).");
  assert.equal(byLink, "Warning: epic #302 is open and this merge would close it (this PR's sidebar links it as an issue to close).");
  for (const line of [C.EPIC_SCAN_WARNING, byCommit, byLink, byCommit.toUpperCase(), "Merge with: Merge commit\n" + byCommit + "\n" + byLink]) assert.deepEqual(refs(line), [], line);
  // The same body with its Closes line still closes the plans and only the plans.
  assert.deepEqual(refs(byCommit + "\n\nCloses #308, closes #356\nRefs #302"), [308, 356]);
  assert.throws(() => C.epicScanWarning({ epic: 302 }), /needs commit \(a sha\) or link: true/);
  assert.throws(() => C.epicScanWarning({ epic: 302, commit: "closes #302" }), /needs commit/);
  assert.throws(() => C.epicScanWarning({ commit: "0e1f467" }), /epic must be an issue number/);
});

const SHA = { a: "0e1f46794513fa9f8d33484f8b60aee9777c2f13", b: "46f596efd5f0c1d7e3f0a9d3a1b2c3d4e5f60718", c: "733076b238552d6c601e6439ab54001a871bf1b5" };

test("epicScan warns when a commit message or a sidebar link would close an open epic", () => {
  const r = C.epicScan({
    epics: [302, 354],
    commits: [
      { sha: SHA.a, message: "feat(scene): gutters\n\n* wip\n\n* fixes #302" },
      { sha: SHA.b, message: "feat(scene): chips (#371)\n\nRefs #302, closes #370" },
      { sha: SHA.c, message: "chore: tidy\n\nResolves OlisDevSpot/tri-pros-website#302" },
    ],
    linked: [370, 354],
  });
  assert.deepEqual(r.hits, [{ epic: 302, commit: SHA.a }, { epic: 302, commit: SHA.c }, { epic: 354, link: true }]);
  assert.deepEqual(r.warnings, [C.epicScanWarning({ epic: 302, commit: SHA.a }), C.epicScanWarning({ epic: 354, link: true })]);
});

test("epicScan is clean when only plans are closed, and its own warning in a commit is not a hit", () => {
  const body = "Merge with: Merge commit\n" + C.epicScanWarning({ epic: 354, commit: SHA.a }) + "\n\nCloses #308, closes #356, closes #357\nRefs #354";
  assert.deepEqual(C.epicScan({ epics: [354, 302], commits: [{ sha: SHA.a, message: body }, { sha: SHA.b, message: "fix(table): header (#412)\n\nRefs #358" }], linked: [308, 356, 357] }), { hits: [], warnings: [] });
  assert.deepEqual(C.epicScan({ epics: [], commits: [{ sha: SHA.a, message: "closes #354" }], linked: [354] }), { hits: [], warnings: [] });
});

test("epicScan warns once per epic for commits and once for a link, and refuses input it cannot judge", () => {
  const r = C.epicScan({ epics: [354], commits: [{ sha: SHA.a, message: "closes #354" }, { sha: SHA.b, message: "Fixed #354" }], linked: [354] });
  assert.equal(r.hits.length, 3);
  assert.deepEqual(r.warnings, [C.epicScanWarning({ epic: 354, commit: SHA.a }), C.epicScanWarning({ epic: 354, link: true })]);
  assert.throws(() => C.epicScan({ epics: [354], commits: [{ message: "x" }], linked: [] }), /a commit needs its sha/);
  assert.throws(() => C.epicScan({ epics: [354], commits: [{ sha: SHA.a }], linked: [] }), /commit 0e1f46794's message must be text/);
  assert.throws(() => C.epicScan({ epics: [354], commits: [] }), /linked must be a list/);
});

const EPIC = 354, BRANCH = "feat/data-views";
const open = (number) => ({ number, state: "open" });
const planPr = (number, issue, mergedAt, over) => ({ number, base: BRANCH, head: "feat/" + issue + "-a-plan", state: mergedAt ? "closed" : "open", mergedAt, body: "Merge with: Squash\nSchema change: no\n\nRefs #" + issue, ...over });
const checkpoint = (number, mergedAt, body) => ({ number, base: "main", head: BRANCH, state: mergedAt ? "closed" : "open", mergedAt, body: body || "" });
const plans = (input) => C.checkpointPlans({ epic: EPIC, epicBranch: BRANCH, ...input });

test("checkpointPlans: a plan merged into the epic branch after the last checkpoint ships, one merged before it does not", () => {
  const r = plans({
    subIssues: [358, 359, 360].map(open),
    prs: [
      planPr(410, 358, "2026-12-02T10:00:00Z"),
      checkpoint(411, "2026-12-03T09:00:00Z", "Closes #358\nRefs #354"),
      planPr(412, 359, "2026-12-04T10:00:00Z"),
      planPr(413, 360, "2026-12-05T10:00:00Z"),
    ],
  });
  assert.equal(r.lastCheckpoint, 411);
  assert.equal(r.openCheckpoint, null);
  assert.deepEqual(r.plans, [{ issue: 359, pr: 412, named: false }, { issue: 360, pr: 413, named: false }]);
  assert.deepEqual(r.closedByHand, []);
});

test("checkpointPlans: with no checkpoint yet, every plan merged into the epic branch ships", () => {
  const r = plans({ subIssues: [358, 359].map(open), prs: [planPr(410, 358, "2026-12-02T10:00:00Z"), planPr(412, 359, "2026-12-04T10:00:00Z")] });
  assert.equal(r.lastCheckpoint, null);
  assert.deepEqual(r.plans.map((p) => p.issue), [358, 359]);
});

// Data views on 2026-12-01: plans were committed straight onto feat/data-views, so no plan PR exists and the open
// checkpoint's own Closes line is the only record of what it ships.
test("checkpointPlans: plans named only in the open checkpoint's Closes line ship (the data views shape)", () => {
  const r = plans({
    subIssues: [308, 356, 357, 358, 359, 360, 361, 362, 363].map(open),
    prs: [checkpoint(297, null, "Merge with: Merge commit\nSchema change: no\n\n## Summary\nEvery records table composes one DataView.\n\nCloses #308, closes #356, closes #357\nRefs #354")],
  });
  assert.equal(r.openCheckpoint, 297);
  assert.equal(r.lastCheckpoint, null);
  assert.deepEqual(r.plans, [{ issue: 308, pr: null, named: true }, { issue: 356, pr: null, named: true }, { issue: 357, pr: null, named: true }]);
  assert.deepEqual(C.closesLine({ epic: EPIC, plans: r.plans.map((p) => p.issue) }), { closes: "Closes #308, closes #356, closes #357", refs: "Refs #354" });
});

test("checkpointPlans: a plan with only an open PR is left out", () => {
  const r = plans({ subIssues: [358, 359].map(open), prs: [planPr(410, 358, "2026-12-02T10:00:00Z"), planPr(412, 359, null)] });
  assert.deepEqual(r.plans.map((p) => p.issue), [358]);
});

test("checkpointPlans: a plan closed by hand is reported and left out of the plans", () => {
  const r = plans({
    subIssues: [open(358), { number: 359, state: "CLOSED" }, { number: 360, state: "closed" }],
    prs: [planPr(410, 358, "2026-12-02T10:00:00Z"), planPr(412, 359, "2026-12-04T10:00:00Z"), checkpoint(414, null, "Closes #358, closes #360\nRefs #354")],
  });
  assert.deepEqual(r.plans, [{ issue: 358, pr: 410, named: true }]);
  assert.deepEqual(r.closedByHand, [359, 360]);
  assert.equal(C.closesLine({ epic: EPIC, plans: r.plans.map((p) => p.issue) }).closes, "Closes #358");
});

test("checkpointPlans: one plan PR may carry several plans; other epics' PRs and non-plans are not counted", () => {
  const r = plans({
    subIssues: [358, 359, 360].map(open),
    prs: [
      planPr(410, 358, "2026-12-02T10:00:00Z", { body: "Refs #358, refs #359\nRefs #354, and see #360" }),
      { number: 420, base: "feat/302-trade-scenes", head: "feat/360-hvac", state: "closed", mergedAt: "2026-12-02T11:00:00Z", body: "Refs #360" },
      { number: 421, base: "main", head: "fix/360-a-hotfix", state: "closed", mergedAt: "2026-12-02T12:00:00Z", body: "Closes #360" },
      planPr(422, 360, null, { state: "closed" }),
      checkpoint(430, null, "Closes #358, closes #359, closes #999\nRefs #354"),
    ],
  });
  assert.deepEqual(r.plans, [{ issue: 358, pr: 410, named: true }, { issue: 359, pr: 410, named: true }]);
  assert.deepEqual(r.namedNotPlans, [999]);
});

test("checkpointPlans refuses input it cannot judge", () => {
  assert.throws(() => plans({ subIssues: [], prs: [{ number: 1, base: BRANCH, head: "feat/358-x", mergedAt: "yesterday" }] }), /PR #1 has a mergedAt that is not a time/);
  assert.throws(() => plans({ subIssues: [{ state: "open" }], prs: [] }), /a sub-issue's number must be an issue number/);
  assert.throws(() => plans({ prs: [] }), /subIssues must be a list/);
  assert.throws(() => C.checkpointPlans({ epic: EPIC, subIssues: [], prs: [] }), /epicBranch must be a branch name/);
});

test("closesLine: one keyword per issue, in number order, and the epic only as Refs", () => {
  const line = C.closesLine({ epic: 354, plans: [357, 308, 356, 308] });
  assert.deepEqual(line, { closes: "Closes #308, closes #356, closes #357", refs: "Refs #354" });
  assert.deepEqual(refs(line.closes + "\n" + line.refs), [308, 356, 357]);
  assert.deepEqual(C.closesLine({ epic: 354, plans: [] }), { closes: null, refs: "Refs #354" });
  assert.throws(() => C.closesLine({ epic: 354, plans: [308, 354] }), /the epic #354 is among the plans/);
  assert.throws(() => C.closesLine({ epic: 354, plans: ["308"] }), /a plan must be an issue number/);
});

test("schemaChangeLine: the issue's Touches Schema field writes the line", () => {
  assert.deepEqual(C.schemaChangeLine({ issues: [{ number: 374, touchesSchema: "No" }] }), { line: "Schema change: no", mismatch: null });
  assert.deepEqual(C.schemaChangeLine({ issues: [{ number: 379, touchesSchema: "Yes" }] }), { line: "Schema change: yes", mismatch: null });
});

test("schemaChangeLine: a checkpoint is yes when any of its plans is Yes", () => {
  const no = { number: 308, touchesSchema: "No" };
  assert.equal(C.schemaChangeLine({ issues: [no, { number: 356, touchesSchema: "Yes" }, { number: 357, touchesSchema: "No" }] }).line, "Schema change: yes");
  assert.equal(C.schemaChangeLine({ issues: [no, { number: 356, touchesSchema: "No" }] }).line, "Schema change: no");
});

test("schemaChangeLine: an empty field is a mismatch, never No", () => {
  for (const empty of [null, undefined, "", "no", "Maybe"]) {
    const r = C.schemaChangeLine({ issues: [{ number: 308, touchesSchema: "No" }, { number: 356, touchesSchema: empty }] });
    assert.deepEqual(r, { line: null, mismatch: "Touches Schema is not set to Yes or No on #356." }, JSON.stringify(empty));
  }
  // One plan's Yes does not excuse another plan's empty field.
  assert.equal(C.schemaChangeLine({ issues: [{ number: 308, touchesSchema: "Yes" }, { number: 356 }, { number: 357 }] }).mismatch, "Touches Schema is not set to Yes or No on #356, #357.");
  assert.deepEqual(C.schemaChangeLine({ issues: [] }), { line: null, mismatch: "No issue to read Touches Schema from." });
});

test("schemaDiffMismatch compares the line with the changed schema and migration paths", () => {
  const app = ["src/features/data-view/ui/table.tsx", "docs/plans/x.md", "src/shared/db/index.ts", "src/shared/db/seeds/dev.ts"];
  const schema = "src/shared/db/schema/customers.ts", migration = "src/shared/db/migrations/0042_add_col.sql";
  assert.equal(C.schemaDiffMismatch({ line: "Schema change: no", paths: app }), null);
  assert.equal(C.schemaDiffMismatch({ line: "Schema change: yes", paths: [...app, schema] }), null);
  assert.equal(C.schemaDiffMismatch({ line: "Schema change: yes", paths: [migration] }), null);
  assert.equal(C.schemaDiffMismatch({ line: "Schema change: no", paths: [...app, schema, migration] }), "The line says no, but the PR changes " + schema + ", " + migration + ".");
  assert.equal(C.schemaDiffMismatch({ line: "Schema change: yes", paths: app }), "The line says yes, but the PR changes nothing under src/shared/db/schema/ or src/shared/db/migrations/.");
  assert.throws(() => C.schemaDiffMismatch({ line: null, paths: [] }), /line must be "Schema change: yes" or "Schema change: no"/);
  assert.throws(() => C.schemaDiffMismatch({ line: "Schema change: no" }), /paths must be a list/);
});

const script = fileURLToPath(new URL("../scripts/rule.mjs", import.meta.url));
const call = (name, input) => {
  const r = spawnSync(process.execPath, [script, name], { input: JSON.stringify(input), encoding: "utf8" });
  assert.equal(r.status, 0, name + ": " + r.stderr);
  return JSON.parse(r.stdout);
};

test("each rule is reachable through the dispatcher", () => {
  assert.deepEqual(call("closingReferences", { message: "Fixes #12\n\nRefs #13" }), [12]);
  assert.equal(call("epicScanWarning", { epic: 302, link: true }), C.epicScanWarning({ epic: 302, link: true }));
  assert.deepEqual(call("epicScan", { epics: [302], commits: [{ sha: SHA.a, message: "Fixes #302" }], linked: [] }).hits, [{ epic: 302, commit: SHA.a }]);
  const found = call("checkpointPlans", { epic: EPIC, epicBranch: BRANCH, subIssues: [open(308)], prs: [checkpoint(297, null, "Closes #308\nRefs #354")] });
  assert.deepEqual(found.plans, [{ issue: 308, pr: null, named: true }]);
  assert.deepEqual(call("closesLine", { epic: EPIC, plans: [308] }), { closes: "Closes #308", refs: "Refs #354" });
  assert.deepEqual(call("schemaChangeLine", { issues: [{ number: 308 }] }), { line: null, mismatch: "Touches Schema is not set to Yes or No on #308." });
  assert.equal(call("schemaDiffMismatch", { line: "Schema change: no", paths: ["src/app/page.tsx"] }), null);
  const bad = spawnSync(process.execPath, [script, "closesLine"], { input: JSON.stringify({ epic: 354, plans: [354] }), encoding: "utf8" });
  assert.equal(bad.status, 1);
  assert.equal(bad.stderr.trimEnd(), "closesLine: the epic #354 is among the plans; it takes Refs, never a closing keyword");
});
