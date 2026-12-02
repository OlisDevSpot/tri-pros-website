import test from "node:test"; import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import "../lane-core.js"; const C = globalThis.LaneCore;

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const GATE = here("../../../hooks/pre-commit-gate.sh");
const SHIPPING = "docs/agents/shipping.md";

// A scratch repo holding only what the gate's shape check reads, so no test ever commits in, or edits, this checkout.
function scratchRepo() {
  const top = mkdtempSync(join(tmpdir(), "shipping-gate-"));
  const git = (...args) => { const r = spawnSync("git", ["-C", top, "-c", "user.name=test", "-c", "user.email=test@example.com", ...args], { encoding: "utf8" }); assert.equal(r.status, 0, r.stderr); };
  mkdirSync(join(top, "docs/agents"), { recursive: true });
  mkdirSync(join(top, ".claude/skills/sdlc-board/scripts"), { recursive: true });
  cpSync(here("./fixtures/shipping/valid.md"), join(top, SHIPPING));
  cpSync(here("../lane-core.js"), join(top, ".claude/skills/sdlc-board/lane-core.js"));
  cpSync(here("../scripts/check-shipping.mjs"), join(top, ".claude/skills/sdlc-board/scripts/check-shipping.mjs"));
  writeFileSync(join(top, "notes.md"), "notes\n");
  git("init", "-q");
  git("add", "-A");
  git("commit", "-q", "-m", "start");
  const edit = (from, to) => { const f = join(top, SHIPPING); const s = readFileSync(f, "utf8"); assert.ok(s.includes(from)); writeFileSync(f, s.replace(from, to)); };
  const gate = (command) => {
    const r = spawnSync("bash", [GATE], { input: JSON.stringify({ cwd: top, tool_input: { command } }), encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout ? JSON.parse(r.stdout) : null;
  };
  return { top, git, edit, gate };
}
const LABELLED = "- **Hotfix:** copy needs 1 and 2.", BARE = "- Hotfix: copy needs 1 and 2.";
const blockedForShape = (verdict) => {
  assert.equal(verdict && verdict.decision, "block", JSON.stringify(verdict));
  const lines = verdict.reason.split("\n");
  assert.match(lines[0], /the SDLC board's Flow tab cannot read docs\/agents\/shipping\.md as it stands\.$/);
  assert.equal(lines[1], C.SHIPPING_SHAPE_RULE);
  assert.match(lines[2], /^Line \d+ under ## Verify has no bold label: "- Hotfix: copy needs 1 and 2\."\.$/);
};

test("the gate lets a commit through while shipping.md matches HEAD or keeps its shape", () => {
  const r = scratchRepo();
  assert.equal(r.gate("git commit -m docs -- " + SHIPPING), null);
  r.edit("copy needs 1 and 2.", "copy and style need 1 and 2.");
  assert.equal(r.gate("git commit -m docs -- " + SHIPPING), null);
});

test("the gate blocks a pathspec commit of an unstaged shipping.md that lost a label", () => {
  const r = scratchRepo();
  r.edit(LABELLED, BARE);
  blockedForShape(r.gate("git commit -m docs -- " + SHIPPING));
  blockedForShape(r.gate("git add " + SHIPPING + " && git commit -m docs"));
});

test("the gate blocks when the broken shipping.md is staged", () => {
  const r = scratchRepo();
  r.edit(LABELLED, BARE);
  r.git("add", "--", SHIPPING);
  blockedForShape(r.gate("git commit -m docs"));
});

test("the gate blocks on a broken shipping.md even when the commit names another file", () => {
  const r = scratchRepo();
  r.edit(LABELLED, BARE);
  blockedForShape(r.gate("git commit -m docs -- notes.md"));
});
