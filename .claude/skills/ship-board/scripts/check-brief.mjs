import { readFileSync } from "node:fs";
import "../lane-core.js";

const { validateBrief, validateLane, validateDecision } = globalThis.LaneCore;
const file = process.argv[2];
if (!file) { console.error("usage: check-brief.mjs <file.json> (a brief, {brief, decisions}, or a whole lane row)"); process.exit(2); }

const input = JSON.parse(readFileSync(file, "utf8"));
const isObject = input && typeof input === "object";
// A lane row also holds a `brief`, so it is told apart by the fields only a row has.
const isRow = isObject && ("stage" in input || "order" in input);
const wrapped = isObject && "brief" in input;
const brief = wrapped ? input.brief : input;
const decisions = wrapped ? input.decisions || [] : [];
const entries = Array.isArray(decisions) ? decisions.map((d, i) => [(d && d.id) || "decision " + i, d]) : Object.entries(decisions);

const problems = [
  ...(isRow ? validateLane(input).map((p) => "lane: " + p) : []),
  ...(isRow && !wrapped ? [] : validateBrief(brief, isRow ? input : undefined).map((p) => "brief: " + p)),
  ...entries.flatMap(([id, d]) => validateDecision(d).map((p) => id + ": " + p)),
];
for (const p of problems) console.log(p);
process.exit(problems.length ? 1 : 0);
