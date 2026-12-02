// Run: node test/harness.mjs flow --viewport=1280x900,820x1180,390x844 --scheme=light,dark --script=test/flow.checks.mjs
// Also with --deny=github, --fail-tool=get_file_contents and --read-only.
import { join } from "node:path";

const IDS = ["triage", "shape", "plan", "open", "build", "verify", "pr", "review", "merge", "release", "catchup", "learn"];
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export default async function ({ page, hash, viewport, scheme, opt, skillDir }) {
  const failures = [];
  const expect = (ok, msg) => { if (!ok) failures.push(msg); };
  if (hash !== "flow") return { failures };
  await page.waitForTimeout(300);

  const read = () => page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const rules = [...document.querySelectorAll("#flow-detail ul.reqs li")].map((li) => ({
      anchor: li.querySelector("[data-rule]")?.dataset.rule ?? null,
      level: li.querySelector("i.lv")?.textContent ?? li.querySelector("select")?.value ?? null,
      text: li.querySelector("[data-rule]")?.innerText ?? "",
    }));
    return {
      steps: [...document.querySelectorAll("#flow-map g.node")].map((g) => g.dataset.step),
      mapText: q("#flow-map").innerText,
      note: q("#flow-note").innerText,
      sum: [...document.querySelectorAll("#flow-sum b")].map((b) => b.textContent),
      heading: q("#flow-detail h2")?.textContent ?? null,
      chips: [...document.querySelectorAll("#flow-detail .lane-h .chip")].map((c) => c.textContent),
      intro: q("#flow-detail .flow-intro")?.innerText ?? "",
      rules,
      skills: [...document.querySelectorAll("#flow-detail .skillchip")].map((c) => c.textContent),
      editButton: [...document.querySelectorAll("#flow-detail .flow-nav button")].some((b) => /Edit ratings|Done editing/.test(b.textContent)),
      noLane: [...document.querySelectorAll("#flow-nolane [data-rule]")].map((d) => d.dataset.rule),
      orphans: [...document.querySelectorAll("#flow-orphans li")].map((li) => li.innerText.replace(/\s+/g, " ").trim()),
      stack: [...document.querySelectorAll("#v-flow .patterns .card")].find((c) => c.querySelector("h3").textContent === "Stack on the branch")?.innerText ?? "",
      overflowPx: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
    };
  });
  const pick = async (id) => { await page.evaluate((i) => pick(i), id); await page.waitForTimeout(60); return read(); };

  const s = await read();
  expect(/moves B's PR onto A's base/.test(s.stack) && /Merge with:/.test(s.stack) && !/delete branch after merge/i.test(s.stack) && !/squash/i.test(s.stack), "the Stack card follows the Merge with line and /finish-merge: " + s.stack);

  if (opt.deny.github) {
    expect(s.steps.length === 0 && /could not be read/.test(s.mapText), "GitHub denied: no flow is drawn: " + s.mapText);
    expect(/isn't allowed to read GitHub|GitHub isn't connected|wasn't allowed to read GitHub/.test(s.note), "GitHub denied: the tab says so in the connector's words: " + s.note);
    expect(eq(s.sum, ["–", "–", "–", "–"]), "GitHub denied: the counts stay blank, never zero: " + s.sum);
    return { flow: { note: s.note }, failures };
  }
  if (opt.failTool.get_file_contents) {
    expect(s.steps.length === 0, "read failure: no flow is drawn");
    expect(s.note.startsWith("Couldn't read shipping.md: ") && /get_file_contents failed/.test(s.note), "read failure: the tab says Couldn't read shipping.md with the reason: " + s.note);
    return { flow: { note: s.note }, failures };
  }

  expect(eq(s.steps, IDS), "the track is the twelve steps of shipping.md, in the file's order: " + s.steps);
  expect(s.note === "", "a readable file shows no notice: " + s.note);
  expect(eq(s.sum, ["2", "7", "2", "2"]), "the counts are the ratings on the file's rules (2 enforced, 7 practiced, 2 aspired, 2 steps with gaps): " + s.sum);
  expect(s.heading === "1. Capture and triage" && s.chips.includes("You") && s.chips.includes("your gate"), "a step's heading is the file's, its actor and gate the database's: " + s.heading + " " + s.chips);

  const verify = await pick("verify");
  expect(verify.heading === "6. Verify", "Verify opens: " + verify.heading);
  expect(/The one list\./.test(verify.intro) && /1\. The type check/.test(verify.intro), "the section's own text and numbered list are shown: " + verify.intro);
  expect(eq(verify.rules.map((r) => [r.anchor, r.level]), [["verify/the-commit-gate", "enforced"], ["verify/hotfix", "practiced"]]), "each rule carries its rating by anchor: " + JSON.stringify(verify.rules));
  expect(/^The commit gate judges each commit by its paths\./.test(verify.rules[0].text) && /the pre-commit gate/.test(verify.rules[0].text), "a rule reads label, text, then how it is checked: " + verify.rules[0].text);

  const pr = await pick("pr");
  expect(eq(pr.rules.map((r) => r.anchor), ["pr/merge-with", "pr/schema-change"]) && /Squash for a plain lane/.test(pr.rules[0].text), "nested sub-bullets stay inside their rule: " + JSON.stringify(pr.rules));
  expect(pr.rules[1].level === "not rated", "a rule with no rating says not rated: " + pr.rules[1].level);
  expect(pr.skills.some((t) => t.startsWith("/ship-lane")), "the step keeps its skills: " + pr.skills);
  const learn = await pick("learn");
  expect(learn.heading === "12. Learn" && learn.rules.length === 1 && learn.rules[0].level === "not rated" && learn.chips.includes("Agents"), "a step with no ratings document is still drawn from the file: " + JSON.stringify(learn.rules));

  const noLaneText = await page.evaluate(() => document.querySelector("#flow-nolane").innerText);
  expect(/^Changes that take no lane\n/.test(noLaneText) && !/null|undefined/.test(noLaneText), "the no-lane block holds its heading and rules only: " + noLaneText.slice(0, 80));
  expect(eq(s.noLane, ["changes-that-take-no-lane/what-goes-on-main", "changes-that-take-no-lane/how"]), "Changes that take no lane is drawn apart from the track: " + s.noLane);
  expect(s.orphans.length === 2 && s.orphans.some((o) => /pr\/what-to-check/.test(o) && /aspired/i.test(o)) && s.orphans.some((o) => /Never runs a local build/.test(o) && /verify/.test(o)), "Orphan ratings lists a rating with no bullet and a requirement not yet matched: " + JSON.stringify(s.orphans));
  expect(s.overflowPx === 0, "no sideways overflow: " + s.overflowPx);
  await page.screenshot({ path: join(skillDir, "test", "shots", `${hash}-${viewport}-${scheme}-verify.png`), fullPage: true });

  if (opt.readOnly) {
    expect(!s.editButton, "a read-only viewer gets no Edit button");
    return { flow: { steps: s.steps.length, sum: s.sum, orphans: s.orphans.length }, failures };
  }

  // Edit changes a rating and nothing else; the change is logged.
  await pick("pr");
  await page.locator("#flow-detail .flow-nav button", { hasText: "Edit ratings" }).click();
  await page.waitForTimeout(60);
  const before = await page.evaluate(() => window.__updates.length);
  await page.selectOption('#flow-detail select[data-rate="pr/merge-with"]', "enforced");
  await page.waitForTimeout(250);
  const writes = await page.evaluate((n) => window.__updates.slice(n), before);
  const rated = writes.find((w) => w.path === "flow_nodes/pr");
  expect(!!rated && eq(Object.keys(rated.patch).sort(), ["ratings", "updated"]) && eq(Object.keys(rated.patch.ratings), ["pr/merge-with"]) && rated.patch.ratings["pr/merge-with"].status === "enforced" && rated.patch.ratings["pr/merge-with"].how === "/ship-lane writes the line", "Edit writes one rating, keeping its how note: " + JSON.stringify(rated));
  const logged = writes.find((w) => w.path.startsWith("flow_changes/"));
  expect(!!logged && logged.added.node === "pr" && logged.added.nodeName === "PR" && /"Merge with:": practiced → enforced/.test(logged.added.change), "the rating change is logged to flow_changes: " + JSON.stringify(logged));
  const after = await read();
  expect(after.rules[0].level === "enforced" && after.sum[0] === "3", "the tab redraws from the saved rating: " + after.rules[0].level + " " + after.sum);
  const forms = await page.evaluate(() => document.querySelectorAll("#flow-detail form.add").length);
  expect(forms === 0, "Edit offers no form that adds or removes a rule");

  // Wording belongs to the file: the page files a decision instead of saving text.
  await page.locator('#flow-detail button[data-reword="pr/schema-change"]').click();
  await page.waitForTimeout(60);
  await page.fill("#flow-detail form.reword textarea", "Schema change: every PR body says yes or no, from the issue's field.");
  if (Number(viewport.split("x")[0]) === 390) await page.screenshot({ path: join(skillDir, "test", "shots", `${hash}-${viewport}-${scheme}-reword.png`), fullPage: true });
  const n2 = await page.evaluate(() => window.__updates.length);
  await page.locator("#flow-detail form.reword button[type=submit]").click();
  await page.waitForTimeout(250);
  const filed = (await page.evaluate((n) => window.__updates.slice(n), n2));
  const dec = filed.find((w) => w.path.startsWith("decisions/"));
  expect(filed.length === 1 && !!dec && dec.added.kind === "decision" && dec.added.ref === "pr/schema-change" && /Schema change:.*under PR in docs\/agents\/shipping\.md/.test(dec.added.question) && dec.added.answer.startsWith("Schema change: every PR body says yes or no, from") && dec.added.lane === null, "Change the wording files one board decision and writes no rating: " + JSON.stringify(filed));
  const problems = await page.evaluate((d) => LaneCore.validateDecision(d), dec ? dec.added : null);
  expect(eq(problems, []), "the filed decision passes validateDecision: " + JSON.stringify(problems));
  const end = await read();
  expect(end.overflowPx === 0, "no sideways overflow while editing: " + end.overflowPx);
  return { flow: { steps: s.steps.length, sum: s.sum, orphans: s.orphans.length }, failures };
}
