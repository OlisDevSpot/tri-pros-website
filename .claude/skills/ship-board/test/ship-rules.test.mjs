import test from "node:test"; import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import "../lane-core.js"; const C = globalThis.LaneCore;

const VALID_BRIEF = JSON.parse(readFileSync(new URL("./fixtures/brief-data-views.json", import.meta.url)));
const pr = (over) => ({ base: "main", head: "feat/123-a-lane", headIsEpic: false, epicCarriesHead: false, ...over });

test("mergeMethod: an epic branch into main is a merge commit", () => {
  assert.equal(C.mergeMethod(pr({ head: "feat/data-views", headIsEpic: true })), "Merge commit");
  assert.equal(C.mergeMethod(pr({ head: "feat/302-trade-scenes", headIsEpic: true, epicCarriesHead: true })), "Merge commit");
});

test("mergeMethod: a head its epic branch already carries, going into main, is a merge commit", () => {
  assert.equal(C.mergeMethod(pr({ head: "feat/trade-scene-release-3", epicCarriesHead: true })), "Merge commit");
});

test("mergeMethod: anything into an epic branch is squashed", () => {
  assert.equal(C.mergeMethod(pr({ base: "feat/data-views", head: "feat/358-table-density" })), "Squash");
  assert.equal(C.mergeMethod(pr({ base: "feat/data-views", head: "feat/358-table-density", epicCarriesHead: true })), "Squash");
  assert.equal(C.mergeMethod(pr({ base: "feat/302-trade-scenes", head: "feat/370-hvac", headIsEpic: true })), "Squash");
});

test("mergeMethod: a plain lane or a hotfix into main is squashed", () => {
  assert.equal(C.mergeMethod(pr({ head: "chore/374-ship-checkpoints" })), "Squash");
  assert.equal(C.mergeMethod(pr({ head: "fix/401-phone-mask" })), "Squash");
});

test("mergeMethod refuses input it cannot judge, a missing flag above all", () => {
  assert.throws(() => C.mergeMethod(pr({ epicCarriesHead: undefined })), /epicCarriesHead must be true or false/);
  assert.throws(() => C.mergeMethod(pr({ headIsEpic: "yes" })), /headIsEpic must be true or false/);
  assert.throws(() => C.mergeMethod(pr({ base: "" })), /base must be a branch name/);
  assert.throws(() => C.mergeMethod(pr({ head: null })), /head must be a branch name/);
  assert.throws(() => C.mergeMethod(pr({ head: "main" })), /same branch/);
  assert.throws(() => C.mergeMethod(null), /base must be a branch name/);
});

// PR #291 (trade scene release 3) as it stood on 2026-12-01: head feat/trade-scene-release-3 into main. Its tip was
// a merge of origin/main and not on feat/302-trade-scenes; its one commit of its own was already on the epic branch,
// so `git cherry origin/feat/302-trade-scenes <head> origin/main` printed nothing.
test("PR #291's shape comes out Merge commit although its tip is not on the epic branch", () => {
  const carried = C.epicCarriesHead({ cherry: "" });
  assert.equal(carried, true);
  assert.equal(C.mergeMethod({ base: "main", head: "feat/trade-scene-release-3", headIsEpic: false, epicCarriesHead: carried }), "Merge commit");
});

test("epicCarriesHead is patch identity: a cherry-picked copy counts, a commit the epic branch lacks does not", () => {
  assert.equal(C.epicCarriesHead({ cherry: "- 46f596efd5f0c1d7e3f0a9d3a1b2c3d4e5f60718\n" }), true);
  assert.equal(C.epicCarriesHead({ cherry: "- 46f596efd5f0c1d7e3f0a9d3a1b2c3d4e5f60718\n+ 0e1f46794513fa9f8d33484f8b60aee9777c2f13\n" }), false);
  assert.equal(C.epicCarriesHead({ cherry: "+ 0e1f46794513fa9f8d33484f8b60aee9777c2f13\r\n" }), false);
  assert.throws(() => C.epicCarriesHead({}), /cherry must be the text git cherry printed/);
  assert.throws(() => C.epicCarriesHead(null), /cherry must be the text git cherry printed/);
});

test("validateBrief takes mergeWith as one of the two methods, or absent", () => {
  assert.deepEqual(C.validateBrief(VALID_BRIEF), []);
  for (const m of C.MERGE_METHODS) assert.deepEqual(C.validateBrief({ ...VALID_BRIEF, mergeWith: m }), [], m);
  assert.deepEqual(C.validateBrief({ ...VALID_BRIEF, mergeWith: null }), []);
  for (const bad of ["squash", "Merge", "Rebase", "", true, 1]) {
    assert.deepEqual(C.validateBrief({ ...VALID_BRIEF, mergeWith: bad }), ["mergeWith must be Squash or Merge commit"], JSON.stringify(bad));
  }
});

const script = fileURLToPath(new URL("../scripts/rule.mjs", import.meta.url));
const run = (args, stdin) => spawnSync(process.execPath, [script, ...args], { input: stdin, encoding: "utf8" });

test("the dispatcher answers a rule as JSON on stdout", () => {
  const r = run(["mergeMethod"], JSON.stringify(pr({ head: "feat/data-views", headIsEpic: true })));
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout), "Merge commit");
  assert.equal(r.stderr, "");
  const c = run(["epicCarriesHead"], JSON.stringify({ cherry: "+ 0e1f46794513fa9f8d33484f8b60aee9777c2f13\n" }));
  assert.equal(c.status, 0, c.stderr);
  assert.equal(JSON.parse(c.stdout), false);
});

test("the dispatcher exits nonzero with one line on bad input", () => {
  const oneLine = (r) => { assert.notEqual(r.status, 0); assert.equal(r.stdout, ""); assert.equal(r.stderr.trimEnd().split("\n").length, 1, r.stderr); return r.stderr; };
  assert.match(oneLine(run(["mergeMethod"], JSON.stringify(pr({ epicCarriesHead: undefined })))), /^mergeMethod: epicCarriesHead must be true or false$/m);
  assert.match(oneLine(run(["mergeMethod"], "{not json")), /^stdin is not JSON: /);
  assert.match(oneLine(run(["mergeMethod"], "")), /^stdin is not JSON: /);
  assert.match(oneLine(run(["validateBrief"], "{}")), /^no function validateBrief; the functions are /);
  assert.match(oneLine(run(["constructor"], "{}")), /^no function constructor; /);
  assert.match(oneLine(run([], "{}")), /^usage: rule\.mjs <function> < input\.json/);
});
