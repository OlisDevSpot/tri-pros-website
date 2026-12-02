import { readFileSync } from "node:fs";

const file = process.argv[2];
if (!file) { console.error("usage: check-shipping.mjs <shipping.md>"); process.exit(2); }

// Exit 1 means "the shape is wrong" and holds a commit at the gate, so this script breaking must never exit 1.
let errors, rule;
try {
  await import("../lane-core.js");
  rule = globalThis.LaneCore.SHIPPING_SHAPE_RULE;
  errors = globalThis.LaneCore.readShipping(readFileSync(file, "utf8")).errors;
} catch (e) {
  console.error("check-shipping could not run: " + String((e && e.message) || e).split("\n")[0]);
  process.exit(3);
}
if (errors.length) {
  console.log(rule);
  for (const e of errors) console.log(e);
}
process.exit(errors.length ? 1 : 0);
