import test from "node:test"; import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "../lane-core.js"; const C = globalThis.LaneCore;
import { migrateFlowNodes, unmatchedDecision } from "../scripts/migrate-flow-nodes.mjs";

const shipping = C.readShipping(readFileSync(new URL("./fixtures/shipping/valid.md", import.meta.url), "utf8"));
const node = (over) => ({ name: "Old name", summary: "Old summary.", prevents: "Old why.", outputs: ["PR"], order: 1, actor: "agent", gate: false, loops: [], skills: [], updated: "2026-11-22", requirements: [], ...over });
const req = (id, status, text, how = "") => ({ id, status, text, how });
const blank = () => Object.fromEntries(C.SHIP_STEPS.map((s, i) => [s.id, node({ order: i + 1 })]));

test("a matched requirement becomes a rating under its bullet's anchor, and the wording leaves the document", () => {
  const nodes = blank();
  nodes.pr = node({ order: 7, actor: "auto", skills: [{ name: "/ship-lane", status: "proposed" }], requirements: [req("pr-1", "practiced", "The PR body opens with its merge method", "/ship-lane")] });
  const r = migrateFlowNodes({ nodes, map: { "pr/pr-1": "pr/merge-with" }, shipping });
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.docs.pr, { order: 7, actor: "auto", gate: false, loops: [], skills: [{ name: "/ship-lane", status: "proposed" }], updated: "2026-11-22", ratings: { "pr/merge-with": { status: "practiced", how: "/ship-lane", on: "2026-11-22" } } });
  assert.deepEqual(r.unmatched, []);
});

test("a rating follows its bullet to another step's document", () => {
  const nodes = blank();
  nodes.plan.requirements = [req("plan-4", "practiced", "Building starts only on the owner's word")];
  const r = migrateFlowNodes({ nodes, map: { "plan/plan-4": "build/first-rule" }, shipping });
  assert.deepEqual(r.problems, []);
  assert.deepEqual(Object.keys(r.docs.build.ratings), ["build/first-rule"]);
  assert.deepEqual(r.docs.plan.ratings, {});
});

test("an unmatched requirement stays on its node, wording and all, and goes into the one decision", () => {
  const nodes = blank();
  const kept = req("release-2", "aspired", "The changed screens open on prod", "nothing yet");
  nodes.release.requirements = [kept];
  const r = migrateFlowNodes({ nodes, map: { "release/release-2": null }, shipping });
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.docs.release.requirements, [kept]);
  assert.deepEqual(r.unmatched, [{ node: "release", ...kept }]);
  const d = unmatchedDecision(r.unmatched, "2026-12-02");
  assert.deepEqual(C.validateDecision(d), []);
  assert.match(d.question, /^1 requirements from the old Flow tab match no bullet/);
  assert.equal(d.why, "release · aspired · The changed screens open on prod");
  assert.deepEqual(d.options.map((o) => o.label), ["Fold them into shipping.md", "Drop them"]);
});

test("the migration refuses a map it cannot apply whole", () => {
  const nodes = blank();
  nodes.pr.requirements = [req("pr-1", "practiced", "a"), req("pr-2", "aspired", "b"), req("pr-3", "aspired", "c"), req("pr-4", "aspired", "d")];
  delete nodes.learn;
  const r = migrateFlowNodes({ nodes, map: { "pr/pr-1": "pr/merge-with", "pr/pr-2": "pr/merge-with", "pr/pr-3": "pr/no-such-bullet", "pr/pr-9": null }, shipping });
  assert.deepEqual(r.problems, [
    "No flow_nodes document for the step learn.",
    "pr/pr-2 and pr/pr-1 both map to pr/merge-with; a bullet holds one rating.",
    "pr/pr-3 maps to pr/no-such-bullet, which is not a bullet of a step in shipping.md.",
    "pr/pr-4 is not in the map.",
    "pr/pr-9 is in the map but not in flow_nodes.",
  ]);
});
