import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import "../lane-core.js";

const { readShipping, SHIP_STEPS } = globalThis.LaneCore;
// What the Flow tab still draws from the database; every other field was wording, and wording lives in shipping.md.
const KEPT = ["order", "actor", "gate", "loops", "skills", "updated"];

// Pure: old flow_nodes docs + the hand-made map (requirement → the bullet it rates, or null) + shipping.md as read.
// A requirement with no bullet stays on its node, wording and all: nothing is deleted before the owner answers.
export function migrateFlowNodes({ nodes, map, shipping }) {
  const problems = [];
  const stepOf = new Map(shipping.steps.flatMap((s) => s.bullets.map((b) => [b.anchor, s.id])));
  const docs = Object.fromEntries(Object.entries(nodes).map(([id, n]) => [id, { ...Object.fromEntries(KEPT.filter((k) => k in n).map((k) => [k, n[k]])), ratings: {}, requirements: [] }]));
  for (const s of SHIP_STEPS) if (!docs[s.id]) problems.push("No flow_nodes document for the step " + s.id + ".");
  const unmatched = [], taken = new Map();
  for (const [id, n] of Object.entries(nodes)) for (const r of n.requirements || []) {
    const key = id + "/" + r.id;
    if (!(key in map)) { problems.push(key + " is not in the map."); continue; }
    const anchor = map[key];
    if (anchor === null) { docs[id].requirements.push(r); unmatched.push({ node: id, ...r }); continue; }
    const home = stepOf.get(anchor);
    if (!home) { problems.push(key + " maps to " + anchor + ", which is not a bullet of a step in shipping.md."); continue; }
    if (taken.has(anchor)) { problems.push(key + " and " + taken.get(anchor) + " both map to " + anchor + "; a bullet holds one rating."); continue; }
    if (!docs[home]) continue;
    taken.set(anchor, key);
    docs[home].ratings[anchor] = { status: r.status, how: r.how || "", on: n.updated || null };
  }
  for (const key of Object.keys(map)) { const [id, rid] = key.split("/"); if (!(nodes[id]?.requirements || []).some((r) => r.id === rid)) problems.push(key + " is in the map but not in flow_nodes."); }
  for (const d of Object.values(docs)) if (!d.requirements.length) delete d.requirements;
  return { docs, unmatched, problems };
}

export function unmatchedDecision(unmatched, today) {
  return {
    kind: "decision", lane: null, askedBy: "flow migration", askedOn: today,
    question: unmatched.length + " requirements from the old Flow tab match no bullet in docs/agents/shipping.md. Fold them into shipping.md, or drop them?",
    why: unmatched.map((u) => u.node + " · " + u.status + " · " + u.text).join("\n"),
    options: [
      { label: "Fold them into shipping.md", consequence: "An agent adds a bullet for each under its step, and its rating moves onto that bullet." },
      { label: "Drop them", consequence: "Their ratings are deleted from the board." },
    ],
  };
}

// Writes files only. The board is written afterwards, by a session, from these files and pinned to the versions it read.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [backupDir, shippingFile, mapFile, outDir] = process.argv.slice(2);
  if (!outDir) { console.error("usage: migrate-flow-nodes.mjs <dir holding flow_nodes/*.json> <shipping.md> <map.json> <out dir>"); process.exit(2); }
  const from = join(backupDir, "flow_nodes");
  const nodes = Object.fromEntries(readdirSync(from).filter((f) => f.endsWith(".json")).map((f) => [basename(f, ".json"), JSON.parse(readFileSync(join(from, f), "utf8"))]));
  const shipping = readShipping(readFileSync(shippingFile, "utf8"));
  const { docs, unmatched, problems } = migrateFlowNodes({ nodes, map: JSON.parse(readFileSync(mapFile, "utf8")), shipping });
  for (const e of shipping.errors) problems.push("shipping.md: " + e);
  if (problems.length) { for (const p of problems) console.error(p); process.exit(1); }
  mkdirSync(join(outDir, "flow_nodes"), { recursive: true });
  for (const [id, d] of Object.entries(docs)) writeFileSync(join(outDir, "flow_nodes", id + ".json"), JSON.stringify(d, null, 2) + "\n");
  const now = new Date();
  const today = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
  if (unmatched.length) writeFileSync(join(outDir, "decision.json"), JSON.stringify(unmatchedDecision(unmatched, today), null, 2) + "\n");
  const rated = Object.values(docs).reduce((n, d) => n + Object.keys(d.ratings).length, 0);
  console.log(rated + " ratings re-keyed by anchor, " + unmatched.length + " requirements kept for the decision, " + Object.keys(docs).length + " documents written to " + outDir);
}
