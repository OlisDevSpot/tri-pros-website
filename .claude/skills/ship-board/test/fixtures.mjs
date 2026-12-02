import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const FIX = join(here, "fixtures");

function readDir(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => {
      const doc = JSON.parse(readFileSync(join(dir, f), "utf8"));
      if (doc.id === undefined) doc.id = basename(f, ".json");
      return doc;
    });
}

// Extra docs override pulled docs with the same id so a test can reshape one lane without touching the pull.
function load(collection, dir = FIX) {
  const byId = new Map();
  for (const d of readDir(join(dir, collection))) byId.set(d.id, d);
  for (const d of readDir(join(dir, "extra", collection))) byId.set(d.id, d);
  return [...byId.values()];
}

export const loadLanes = (dir) => load("lanes", dir);
export const loadDecisions = (dir) => load("decisions", dir);
export const loadFlowNodes = (dir) => load("flow_nodes", dir);
// One file per connector, named for its --deny / --approval key; `server` is the display name the page calls.
export function loadConnectors(dir = FIX) {
  const at = join(dir, "mcp");
  if (!existsSync(at)) return [];
  return readdirSync(at).filter((f) => f.endsWith(".json")).sort().map((f) => {
    const server = JSON.parse(readFileSync(join(at, f), "utf8"));
    return { key: basename(f, ".json"), ...server, calls: server.calls.map((c) => (c.file ? fileCall(c, dir) : c)) };
  });
}
// A call with `file` answers the way the connector answers get_file_contents: a note, then a resource holding the
// file, as text or (with `as: "blob"`) base64, so the page's decoding is exercised on what it will really receive.
function fileCall({ file, as, ...call }, dir) {
  const text = readFileSync(join(dir, file), "utf8");
  const resource = { uri: "repo://fixture/" + file, mimeType: "text/markdown", ...(as === "blob" ? { blob: Buffer.from(text, "utf8").toString("base64") } : { text }) };
  return { ...call, content: [{ type: "text", text: "successfully downloaded text file (SHA: fixture)" }, { type: "resource", resource }] };
}

// The stamps a write leaves on a row or a decision. Dates inside free text are not when the data was written.
const LANE_STAMPS = ["updated", "briefAt"], DECISION_STAMPS = ["askedOn", "answeredOn", "replyOn", "appliedOn"];
const dayOf = (v) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null);
export function fixturesDay(lanes, decisions) {
  const days = [
    ...lanes.flatMap((l) => [...LANE_STAMPS.map((k) => l[k]), l.session && l.session.lastSeen]),
    ...decisions.flatMap((d) => DECISION_STAMPS.map((k) => d[k])),
  ].map(dayOf).filter(Boolean).sort();
  return days.length ? days[days.length - 1] : null;
}
export function loadSnapshot(dir = FIX) {
  return JSON.parse(readFileSync(join(dir, "snapshots", "collisions.json"), "utf8"));
}
