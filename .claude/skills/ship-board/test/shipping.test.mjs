import test from "node:test"; import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import "../lane-core.js"; const C = globalThis.LaneCore;

const fixture = (name) => readFileSync(new URL("./fixtures/shipping/" + name, import.meta.url), "utf8");
const REAL = fileURLToPath(new URL("../../../../docs/agents/shipping.md", import.meta.url));
const IDS = ["triage", "shape", "plan", "open", "build", "verify", "pr", "review", "merge", "release", "catchup", "learn"];

test("slugOf is the slug the doc ids are built on", () => {
  assert.equal(C.slugOf("  Merge with: "), "merge-with");
  assert.equal(C.slugOf("\"Delete branch after merge\" stays off."), "delete-branch-after-merge-stays-off");
  assert.equal(C.slugOf("Capture and triage"), "capture-and-triage");
  assert.equal(C.slugOf("**:**"), "");
  const taken = new Set();
  assert.equal(C.docId("data-views", "DV4 part 2: the customers table!", taken), "data-views-dv4-part-2-the-customers-table");
  assert.equal(C.docId("data-views", "DV4 part 2: the customers table!", taken), "data-views-dv4-part-2-the-customers-table-2");
  assert.equal(C.docId("dv", "x".repeat(39) + " y z", new Set()), "dv-" + "x".repeat(39));
});

test("the twelve steps and their node ids live once", () => {
  assert.deepEqual(C.SHIP_STEPS.map((s) => s.id), IDS);
  assert.equal(C.SHIP_STEPS.find((s) => s.id === "plan").title, "Slice");
});

test("readShipping returns the step sections in order, each bullet with its anchor, label and text", () => {
  const r = C.readShipping(fixture("valid.md"));
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.steps.map((s) => s.id), IDS);
  const verify = r.steps.find((s) => s.id === "verify");
  assert.equal(verify.title, "Verify");
  assert.equal(verify.intro, "The one list.\n1. The type check\n2. Lint");
  assert.deepEqual(verify.bullets.map(({ anchor, label, text }) => ({ anchor, label, text })), [
    { anchor: "verify/the-commit-gate", label: "The commit gate", text: "judges each commit by its paths." },
    { anchor: "verify/hotfix", label: "Hotfix:", text: "copy needs 1 and 2." },
  ]);
  assert.equal(r.steps[0].bullets[0].anchor, "capture-and-triage/first-rule");
});

test("readShipping: nested sub-bullets belong to their parent bullet", () => {
  const pr = C.readShipping(fixture("valid.md")).steps.find((s) => s.id === "pr");
  assert.deepEqual(pr.bullets.map((b) => b.anchor), ["pr/merge-with", "pr/schema-change"]);
  assert.equal(pr.bullets[0].text, "every PR body opens with its merge method.\n- Squash for a plain lane.\n- Merge commit for a checkpoint.");
});

test("readShipping reads Changes that take no lane apart from the steps", () => {
  const r = C.readShipping(fixture("valid.md"));
  assert.equal(r.noLane.title, "Changes that take no lane");
  assert.deepEqual(r.noLane.bullets.map((b) => b.anchor), ["changes-that-take-no-lane/what-goes-on-main", "changes-that-take-no-lane/how"]);
  assert.ok(!r.steps.some((s) => s.title === "One skill per job" || s.title === r.noLane.title));
});

test("shape error: a step section is missing", () => {
  const r = C.readShipping(fixture("missing-stage.md"));
  assert.deepEqual(r.errors, ["The step section ## Release is missing."]);
  assert.deepEqual(r.steps.map((s) => s.id), IDS.filter((id) => id !== "release"));
});

test("shape error: the step sections are out of order", () => {
  assert.deepEqual(C.readShipping(fixture("out-of-order.md")).errors, ["The step sections are out of order: ## PR comes after ## Review."]);
  const moved = fixture("valid.md").replace("## Changes that take no lane", "## Learn again").replace("## Shape", "## Changes that take no lane\n\n- **How:** by path.\n\n## Shape");
  assert.ok(C.readShipping(moved).errors.includes("## Changes that take no lane comes before a step section; it follows the twelve steps."));
});

test("shape error: a bullet has no bold label", () => {
  assert.deepEqual(C.readShipping(fixture("unlabelled-bullet.md")).errors, ["Line 28 under ## Verify has no bold label: \"- A lane reaches the owner only after this passes.\"."]);
  const outside = fixture("valid.md").replace("- **The skills:** one per job.", "- One per job.");
  assert.match(C.readShipping(outside).errors.join("\n"), /^Line \d+ under ## One skill per job has no bold label/);
  assert.match(C.readShipping(fixture("valid.md").replace("**First rule:** the one rule of Build.", "**:** the one rule of Build.")).errors.join("\n"), /under ## Build has no bold label/);
});

test("shape error: two labels in one section share a slug", () => {
  assert.deepEqual(C.readShipping(fixture("duplicate-labels.md")).errors, ["## PR has 2 bullets whose label reads \"merge-with\" (lines 37, 39)."]);
  // The same label in two sections is two anchors.
  assert.deepEqual(C.readShipping(fixture("valid.md")).errors, []);
});

test("a bullet inside a code fence is text, not a rule", () => {
  const fenced = fixture("valid.md").replace("- **First rule:** the one rule of Build.", "- **First rule:** the one rule of Build.\n\n```\n- not a rule\n## Not a section\n```");
  const r = C.readShipping(fenced);
  assert.deepEqual(r.errors, []);
  assert.equal(r.steps.find((s) => s.id === "build").bullets.length, 1);
});

test("docs/agents/shipping.md is in the shape the Flow tab reads", () => {
  const r = C.readShipping(readFileSync(REAL, "utf8"));
  assert.deepEqual(r.errors, [], C.SHIPPING_SHAPE_RULE + "\n" + r.errors.join("\n"));
  assert.deepEqual(r.steps.map((s) => s.id), IDS);
  for (const s of [...r.steps, r.noLane]) assert.ok(s.bullets.length > 0 && s.bullets.every((b) => b.anchor && b.label), s.title);
  const anchors = r.steps.flatMap((s) => s.bullets.map((b) => b.anchor));
  assert.equal(new Set(anchors).size, anchors.length);
  for (const a of ["pr/merge-with", "pr/schema-change", "pr/checkpoint-pr", "catch-up/base-into-branch", "merge/oliver-merges"]) assert.ok(anchors.includes(a), a);
});

const script = fileURLToPath(new URL("../scripts/check-shipping.mjs", import.meta.url));
const check = (file) => spawnSync(process.execPath, [script, file], { encoding: "utf8" });
const fixturePath = (name) => fileURLToPath(new URL("./fixtures/shipping/" + name, import.meta.url));

test("check-shipping exits 0 on a readable file, and 1 with the rule in one line then each error", () => {
  assert.equal(check(REAL).status, 0);
  const ok = check(fixturePath("valid.md"));
  assert.equal(ok.status, 0);
  assert.equal(ok.stdout, "");
  const bad = check(fixturePath("unlabelled-bullet.md"));
  assert.equal(bad.status, 1);
  assert.deepEqual(bad.stdout.trimEnd().split("\n"), [C.SHIPPING_SHAPE_RULE, "Line 28 under ## Verify has no bold label: \"- A lane reaches the owner only after this passes.\"."]);
  assert.ok(!C.SHIPPING_SHAPE_RULE.includes("\n"));
  const usage = spawnSync(process.execPath, [script], { encoding: "utf8" });
  assert.equal(usage.status, 2);
});

test("fileText reads a file out of the connector's answer: text, base64 blob, or the REST shape", () => {
  const md = "## Verify\n\n- **Hotfix:** 1 to 3 → the preview, naïve café ✓\n";
  const b64 = Buffer.from(md, "utf8").toString("base64");
  const note = { type: "text", text: "successfully downloaded text file (SHA: dae41f7)" };
  assert.equal(C.fileText({ content: [note, { type: "resource", resource: { uri: "repo://x", mimeType: "text/markdown", text: md } }] }), md);
  assert.equal(C.fileText({ content: [note, { type: "resource", resource: { uri: "repo://x", blob: b64 } }] }), md);
  assert.equal(C.fileText({ payload: { content: b64.replace(/(.{60})/g, "$1\n"), encoding: "base64" } }), md);
  assert.equal(C.fileText({ payload: { content: md } }), md);
  assert.equal(C.fileText({ result: { content: [{ type: "resource", resource: { text: md } }] } }), md);
  for (const none of [null, {}, { content: [note] }, { content: [{ type: "resource", resource: { blob: "%%%" } }] }, { payload: [1, 2] }]) assert.equal(C.fileText(none), null);
});
