import { readFileSync } from "node:fs";
import "../lane-core.js";

const C = globalThis.LaneCore;
// A named table, not every LaneCore export: a skill reaches the ship rules and nothing that draws the page.
const RULES = {
  mergeMethod: C.mergeMethod,
  epicCarriesHead: C.epicCarriesHead,
  checkpointPlans: C.checkpointPlans,
  closesLine: C.closesLine,
  schemaChangeLine: C.schemaChangeLine,
  schemaDiffMismatch: C.schemaDiffMismatch,
  closingReferences: C.closingReferences,
  epicScanWarning: C.epicScanWarning,
  epicScan: C.epicScan,
};

const oneLine = (e) => String((e && e.message) || e).split("\n")[0];
const fail = (code, message) => { console.error(message); process.exit(code); };
const names = Object.keys(RULES).join(", ");

const name = process.argv[2];
if (!name) fail(2, "usage: rule.mjs <function> < input.json (functions: " + names + ")");
if (!Object.hasOwn(RULES, name)) fail(2, "no function " + name + "; the functions are " + names);

let input;
try { input = JSON.parse(readFileSync(0, "utf8")); } catch (e) { fail(1, "stdin is not JSON: " + oneLine(e)); }
let output;
try { output = RULES[name](input); } catch (e) { fail(1, name + ": " + oneLine(e)); }
process.stdout.write(JSON.stringify(output) + "\n");
