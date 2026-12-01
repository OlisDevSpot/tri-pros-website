// One-off: writes the reshaped trade scenes tracker from the 25 Nov register and the reviewed mapping, then checks it.
// Usage (repo root): node docs/superpowers/plans/2026-12-01-epic-tracker-standard/build.mjs [--write]
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
await import(new URL("../../../../.claude/skills/ship-board/lane-core.js", import.meta.url));
const C = globalThis.LaneCore;
const OUT = "docs/plans/2026-10-16-trade-scenes-epic.md";
const m = JSON.parse(readFileSync(new URL("./mapping.json", import.meta.url), "utf8"));
const src = execFileSync("git", ["show", m.source], { encoding: "utf8" });
const fail = (msg) => { console.error("FAIL: " + msg); process.exitCode = 1; };

const need = [];
for (let n = 1; n <= 331; n++) need.push("R" + n);
for (let n = 1; n <= 23; n++) need.push("T" + n);
need.push("T-declined");
const logRows = src.split("\n").filter((l) => /^\| 20\d\d-\d\d-\d\d \|/.test(l)).length;
for (let i = 0; i < logRows; i++) need.push("log:" + i);
const seen = new Map();
for (const e of m.entries) seen.set(e.src, (seen.get(e.src) || 0) + 1);
for (const s of need) if (seen.get(s) !== 1) fail(`${s} has ${seen.get(s) || 0} destinations, needs exactly 1`);
for (const [s, n] of seen) if (n !== 1) fail(`${s} appears ${n} times`);
for (const e of m.entries) {
  if (e.dest === "issue" && !m.issues[e.issue]?.number) fail(`${e.src} goes to ${e.issue}, which has no issue number`);
  if (e.dest === "spec" && !e.held) fail(`${e.src} goes to a spec not yet checked`);
}

const words = (s) => (s || "").toLowerCase().match(/[a-z0-9]+/g) || [];
const subseq = (a, b) => { let i = 0; for (const w of b) if (w === a[i]) i++; return i === a.length; };
for (const e of m.entries) if (e.dest === "requirement" && !e.src.startsWith("new:") && !subseq(words(e.kept), words(e.text))) fail(`${e.id}: the kept text is not the old text with words removed`);

const cell = (s) => String(s).replace(/\|/g, "\\|").replace(/\n/g, " ");
const GROUPS = ["Scope", "Rules", "Constraints", "Decisions", "How the work runs"];
const reqs = m.entries.filter((e) => e.dest === "requirement");
const num = (k) => m.issues[k].number;
const FR = Object.entries(m.issues).filter(([, v]) => v.kind === "feature").map(([, v]) => v.number);

let md = `# Trade scenes (3D): Epic Tracker

Tracker for issue #302, the 3D trade scenes epic (ADR-0007). The issue body is the contract; this file is the epic's north star: what binds its plans, and what has happened.

> **Status**
> - Stage: building · on prod through release 2 (PR #288, 2026-11-08); release 3 in PR #291; page \`/dashboard/trade-scene\`
> - Built on: \`feat/302-trade-scenes\` (the epic branch; this tracker lives on \`main\`) · Verified at: \`feat/302-trade-scenes@b5ee9d8d8\` (2026-11-25) · issue #302, its plans are its sub-issues
> - Done: releases 1 and 2 on prod; release 3 built (#303, PR #291); heating & cooling merged into the epic branch (#304, PR #368); tracker reshaped to the standard (#375, 2026-12-01)
> - Next: the owner's iPad check of PR #291 (release 3), then Squash and merge and a prod redeploy with the build cache off · \`/to-tickets\` on heating & cooling equipment realism, phase 1 (#370) · shaping the lot on the prod page (#${num("P1")}) and the home on file (#366)
> - Open: claims to check before release (R61, R336) · R333, R334 and R335 proposed, awaiting the owner
> - Blocked: the garage joins the house (#367) on the layout swap (R211) · realistic windows (#346) on R132's path

## Context

${m.context.text}

- **Contract:** issue #302 holds the goal, Done when and out of scope. Its plans are its sub-issues, ordered by blocked-by links.
- **Design:** the foundation spec \`docs/superpowers/specs/2026-10-15-3d-presentation-scenes-and-assembly-cutaway-design.md\` and the home scene spec \`docs/superpowers/specs/2026-10-16-home-scene-design.md\`; each plan's issue links its own spec and tracker.
- **Retired register:** the requirements, tally rows and log entries retired in the 2026-12-01 reshape (#375) are in the full register at \`9fe2d1e32\`: \`git show 9fe2d1e32:docs/plans/2026-10-16-trade-scenes-epic.md\`. IDs are never reused; new requirements start at R337.
- **Ideas not yet plans:** \`Feature Request\` issues that ref #302 (#${Math.min(...FR)}–#${Math.max(...FR)}).

## Requirements
`;
for (const g of GROUPS) {
  const rows = reqs.filter((e) => e.group === g).sort((a, b) => +a.id.slice(1) - +b.id.slice(1));
  if (!rows.length) continue;
  md += `\n### ${g}\n\n| ID | Requirement | Status | Decided |\n|---|---|---|---|\n`;
  md += rows.map((e) => `| ${e.id} | ${cell(e.kept)} | ${e.status} | ${cell(e.decided.replace(/\*\*/g, ""))} |`).join("\n") + "\n";
}
const events = m.entries.filter((e) => e.dest === "log").map((e) => ({ date: e.date, event: e.event })).concat(m.extraEvents)
  .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
md += `\n## Log\n\n` + events.map((x) => `- **${x.date}** ${x.event}`).join("\n") + "\n";

const problems = C.checkEpicTracker(md);
if (problems.length) fail("checkEpicTracker: " + problems.join(" / "));
const parsed = C.parseTracker(md);
const outIds = parsed.requirements.groups.flatMap((g) => g.rows.map((r) => r.id));
for (const e of reqs) if (outIds.filter((x) => x === e.id).length !== 1) fail(`${e.id} is not exactly once in the output`);
if (outIds.length !== reqs.length) fail(`output has ${outIds.length} rows, mapping keeps ${reqs.length}`);
const bytes = Buffer.byteLength(md);
if (bytes > 1_000_000) fail(`output is ${bytes} bytes`);
console.log(`entries ${m.entries.length} · requirements ${outIds.length} · log events ${events.length} · ${bytes} bytes · problems ${problems.length}`);
if (process.argv.includes("--write") && !process.exitCode) { writeFileSync(OUT, md); console.log("wrote " + OUT); }
