// Run: node test/harness.mjs lane-data-views lane-r19 --viewport=1280x900,820x1180,390x844 --scheme=light,dark --script=test/merge-with.checks.mjs
import { join } from "node:path";

export default async function ({ page, hash, viewport, scheme, skillDir }) {
  const failures = [];
  const expect = (ok, msg) => { if (!ok) failures.push(msg); };
  const lane = hash.replace(/^lane-/, "");
  const read = () => page.evaluate(() => {
    const e = document.querySelector("#lane-inspector [data-merge-with]");
    return { line: e ? e.textContent : null, kind: document.querySelector("#lane-inspector [data-kind]")?.dataset.kind ?? null, overflowPx: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth) };
  });
  const withMethod = async (value) => {
    await page.evaluate(({ id, value }) => {
      S.lanes = S.lanes.map((l) => (l.id === id ? { ...l, brief: { ...(l.brief || {}), mergeWith: value } } : l));
      renderLaneView();
    }, { id: lane, value });
    await page.waitForTimeout(60);
    return read();
  };

  const bare = await read();
  expect(bare.kind === "status", "the lane page opens on its status panel (got " + bare.kind + ")");
  expect(bare.line === null, "a brief with no mergeWith draws no Merge with line: " + bare.line);

  const out = {};
  for (const method of ["Merge commit", "Squash"]) {
    const r = await withMethod(method);
    out[method] = r.line;
    expect(r.line === "Merge with: " + method, "the status panel reads Merge with: " + method + " (got " + r.line + ")");
    expect(r.overflowPx === 0, "no sideways overflow with the " + method + " line: " + r.overflowPx);
    if (method === "Merge commit") await page.screenshot({ path: join(skillDir, "test", "shots", `${hash}-${viewport}-${scheme}-merge-with.png`), fullPage: true });
  }
  for (const bad of ["Rebase", "squash", null]) {
    const r = await withMethod(bad);
    expect(r.line === null, "mergeWith " + JSON.stringify(bad) + " draws no line: " + r.line);
  }
  return { mergeWith: out, failures };
}
