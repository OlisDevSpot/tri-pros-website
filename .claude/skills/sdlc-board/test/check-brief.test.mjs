import test from "node:test"; import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../scripts/check-brief.mjs", import.meta.url));
const fixture = fileURLToPath(new URL("./fixtures/brief-data-views.json", import.meta.url));
const run = (file) => spawnSync(process.execPath, [script, file], { encoding: "utf8" });
const tmp = (obj) => { const f = join(mkdtempSync(join(tmpdir(), "check-brief-")), "in.json"); writeFileSync(f, JSON.stringify(obj)); return f; };

test("a valid brief exits 0", () => {
  const r = run(fixture);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
test("a brief missing its fields exits 1", () => {
  const r = run(tmp({ goal: "x" }));
  assert.equal(r.status, 1);
  assert.match(r.stdout, /missing phases/);
});
test("decision problems are prefixed by the doc id", () => {
  const r = run(tmp({ brief: { goal: "g", phases: [], plan: "p.md" }, decisions: [{ id: "dv-x", kind: "other" }] }));
  assert.equal(r.status, 1);
  assert.match(r.stdout, /^dv-x: missing question$/m);
  assert.match(r.stdout, /^dv-x: kind must be decision, check or flow$/m);
});

const row = (over) => ({ issue: 354, branch: "feat/data-views", name: "Data views", stage: "review", move: "you", order: 3, ...over });
test("a lane row is checked as a row, with its brief when it has one", () => {
  assert.equal(run(tmp(row())).status, 0);
  const whole = run(tmp(row({ stage: "shipped", brief: { goal: "g", phases: [], mergeWith: "Merge commit" } })));
  assert.equal(whole.status, 0, whole.stdout);
});
test("a lane row with a stage that is not a lane stage exits 1", () => {
  const r = run(tmp(row({ stage: "merged" })));
  assert.equal(r.status, 1);
  assert.equal(r.stdout.trimEnd(), "lane: stage must be one of idea, spec, plan, build, review, preview, ready, shipped");
  const both = run(tmp(row({ stage: "Shipped", order: "3", brief: { goal: "g", phases: [], mergeWith: "Rebase" } })));
  assert.equal(both.status, 1);
  assert.match(both.stdout, /^lane: stage must be one of /m);
  assert.match(both.stdout, /^lane: order must be a number$/m);
  assert.match(both.stdout, /^brief: mergeWith must be Squash or Merge commit$/m);
});
