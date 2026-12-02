(function () {
  const STEPS = ["prod", "release", "next", "later"];
  const STATUSES = ["shipped", "built", "building", "decided", "plan", "spec", "idea", "parked"];
  const OLD_KEYS = ["open", "notes", "orientPage", "statusBlock", "pr"];

  const deps = (l) => [...new Set([l.stackedOn, ...(l.blockedBy || [])].filter(Boolean))];
  // The sync skill writes a blocker issue nobody has opened a lane for as issue-<n>; it still blocks.
  const ISSUE_ID = /^issue-([1-9]\d*)$/;
  const noLane = (id, m) => { const x = !m[id] && ISSUE_ID.exec(id); return x ? Number(x[1]) : null; };
  const activeDeps = (l, m) => deps(l).filter((d) => (m[d] ? m[d].stage !== "shipped" : noLane(d, m) !== null));
  function resolveDeps(lanes) {
    const m = Object.fromEntries(lanes.map((l) => [l.id, l]));
    return Object.fromEntries(lanes.map((l) => [l.id, activeDeps(l, m).map((id) => {
      const n = noLane(id, m);
      return n !== null ? { id, issue: n, noLane: true } : { id, issue: m[id].issue ?? null, noLane: false };
    })]));
  }
  const isLive = (l) => l.stage !== "shipped" && l.move !== "parked";
  // Owner ruling: a lane on the agent's move has gone quiet after 4 days with no commit, push, preview build or check-in.
  const QUIET_DAYS = 4;
  // One reading of a lane for its row, its blocker-map node and its Decisions group. Without activity the agent's
  // lanes stay "agent": "working" would claim activity nobody has measured.
  function stateOf(l, m, activity) {
    if (l.stage === "shipped") return "shipped";
    if (l.move === "parked") return "parked";
    if (activeDeps(l, m).length) return "blocked";
    if (l.move === "you") return "you";
    const q = activity && activity.quietDays;
    if (typeof q !== "number") return "agent";
    return q >= QUIET_DAYS ? "quiet" : "working";
  }

  // Tarjan: a lane that only waits on a loop is not in it.
  function findCycle(lanes) {
    const live = lanes.filter(isLive);
    const ids = new Set(live.map((l) => l.id));
    const edges = new Map(live.map((l) => [l.id, deps(l).filter((d) => ids.has(d))]));
    const index = new Map(), low = new Map(), onStack = new Set(), stack = [], out = [];
    let i = 0;
    function visit(v) {
      index.set(v, i); low.set(v, i); i++; stack.push(v); onStack.add(v);
      for (const w of edges.get(v)) {
        if (!index.has(w)) { visit(w); low.set(v, Math.min(low.get(v), low.get(w))); }
        else if (onStack.has(w)) low.set(v, Math.min(low.get(v), index.get(w)));
      }
      if (low.get(v) === index.get(v)) {
        const comp = [];
        let w;
        do { w = stack.pop(); onStack.delete(w); comp.push(w); } while (w !== v);
        if (comp.length > 1 || edges.get(v).includes(v)) out.push(...comp);
      }
    }
    for (const id of ids) if (!index.has(id)) visit(id);
    return out;
  }

  const NODE = { w: 150, h: 52 }, NODE4 = { w: 110, h: 52 }, COL_GAP = 70, ROW_GAP = 36, MAX_COL = 4, OVERLAP_GAP = 20;
  function layoutBlockerMap(laneId, lanes, snapshot) {
    const m = Object.fromEntries(lanes.map((l) => [l.id, l]));
    const me = m[laneId];
    const placed = new Set([laneId]);
    const mk = (id, col) => ({ id, col, ...(m[id] && m[id].move === "parked" && m[id].stage !== "shipped" ? { parked: true } : {}), ...(noLane(id, m) !== null ? { noLane: noLane(id, m) } : {}) });
    const cols = [[], [mk(laneId, 1)], [], []];
    activeDeps(me, m).forEach((id) => { placed.add(id); cols[0].push(mk(id, 0)); });
    const dependents = (ids) => lanes.filter((l) => isLive(l) && !placed.has(l.id) && deps(l).some((d) => ids.includes(d))).map((l) => l.id);
    // Nothing waits on a lane that is already on prod.
    const c2 = me.stage === "shipped" ? [] : dependents([laneId]); c2.forEach((id) => placed.add(id));
    const c3 = dependents(c2); c3.forEach((id) => placed.add(id));
    c2.forEach((id) => cols[2].push(mk(id, 2)));
    c3.forEach((id) => cols[3].push(mk(id, 3)));

    const pairs = (snapshot && snapshot.pairs) || [];
    const pairWith = (id) => pairs.find((p) => (p.a === laneId && p.b === id) || (p.b === laneId && p.a === id));
    const overlap = [];
    for (const p of pairs) {
      const other = p.a === laneId ? p.b : p.b === laneId ? p.a : null;
      if (!other || placed.has(other) || !m[other] || m[other].stage === "shipped") continue;
      placed.add(other); overlap.push(mk(other, "overlap"));
    }

    const cap = (list, c) => {
      if (list.length <= MAX_COL) return list;
      return [...list.slice(0, MAX_COL - 1), { id: "more:" + c, col: c, more: list.slice(MAX_COL - 1).map((n) => n.id) }];
    };
    if (!cols[0].length) cols[0].push({ id: "none:0", col: 0 });
    const shown = [cap(cols[0], 0), cols[1], cap(cols[2], 2), cap(cols[3], 3)];
    const shownOverlap = cap(overlap, "overlap");

    const stackH = (n) => n * NODE.h + Math.max(0, n - 1) * ROW_GAP;
    const tallest = Math.max(...shown.map((c) => stackH(c.length)));
    const nodes = [];
    shown.forEach((list, c) => {
      const size = c === 3 ? NODE4 : NODE;
      const top = (tallest - stackH(list.length)) / 2;
      list.forEach((n, i) => nodes.push({ ...n, x: c * (NODE.w + COL_GAP), y: top + i * (NODE.h + ROW_GAP), w: size.w, h: size.h }));
    });
    shownOverlap.forEach((n, i) => nodes.push({ ...n, x: i * (NODE.w + OVERLAP_GAP), y: tallest + ROW_GAP, w: NODE.w, h: NODE.h }));

    const ids = new Set(nodes.map((n) => n.id));
    const edges = [];
    for (const n of nodes) {
      const l = m[n.id];
      if (!l) continue;
      for (const d of activeDeps(l, m)) if (ids.has(d)) edges.push({ from: d, to: n.id, kind: l.stackedOn === d ? "stack" : "wait", label: l.stackedOn === d ? "built on" : "waits" });
    }
    for (const n of shownOverlap) {
      if (n.more) continue;
      const p = pairWith(n.id);
      const conflicts = (p && p.conflicts) || 0, shared = (p && p.shared) || 0;
      edges.push(conflicts > 0
        ? { from: laneId, to: n.id, kind: "conflict", label: conflicts + (conflicts === 1 ? " file conflicts" : " files conflict") }
        : { from: laneId, to: n.id, kind: "clean", label: shared + " shared, clean" });
    }

    const inLoops = new Set(findCycle(lanes));
    const reach = (next) => {
      const seen = new Set([laneId]), todo = [laneId];
      while (todo.length) for (const w of next(todo.pop())) if (inLoops.has(w) && !seen.has(w)) { seen.add(w); todo.push(w); }
      return seen;
    };
    let cycle = [];
    if (inLoops.has(laneId)) {
      const fwd = reach((v) => deps(m[v])), back = reach((v) => lanes.filter((l) => deps(l).includes(v)).map((l) => l.id));
      cycle = [...fwd].filter((id) => back.has(id));
    }
    const width = Math.max(...nodes.map((n) => n.x + n.w));
    return { width, height: tallest + (shownOverlap.length ? ROW_GAP + NODE.h : 0), nodes, edges, cycle };
  }

  const pad = (n) => String(n).padStart(2, "0");
  const localDay = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const hasStepMap = (brief) => Array.isArray(brief && brief.phases) && brief.phases.length >= 5;
  const normalizeOptions = (options) => (options || []).map((o) => typeof o === "string" ? { label: o, consequence: "" } : { label: o.label, consequence: o.consequence || "" });

  const isCheck = (d) => d.kind === "check";
  const isFlow = (d) => d.kind === "flow";
  function laneDecisions(decisions, laneId) {
    const mine = decisions.filter((d) => d.lane === laneId && !isFlow(d));
    return {
      open: mine.filter((d) => !isCheck(d) && !d.answer),
      answered: mine.filter((d) => d.answer),
      checks: mine.filter(isCheck),
    };
  }
  function openCount(decisions, laneId) {
    const pool = laneId === undefined ? decisions : decisions.filter((d) => d.lane === laneId);
    return pool.filter((d) => !isFlow(d) && (isCheck(d) ? !d.done : !d.answer)).length;
  }

  const FLOW_ANSWERS = ["Works", "Not right", "Skip"];
  const laneFlows = (decisions, laneId) => decisions.filter((d) => isFlow(d) && d.lane === laneId).sort((a, b) => (a.no ?? 99) - (b.no ?? 99));
  const flowsToWalk = (decisions, laneId) => laneFlows(decisions, laneId).filter((d) => !d.answer).length;
  function flowAnswerPatch(answer, note, today) {
    if (!FLOW_ANSWERS.includes(answer)) throw new Error("a flow is answered " + FLOW_ANSWERS.join(", ") + ", not " + JSON.stringify(answer));
    const n = String(note || "").trim();
    // The note is the agent's whole brief for the fix, so a bare "Not right" would leave it guessing.
    if (answer === "Not right" && !n) throw new Error("Say which step and what you saw, e.g. \"F1.3: the chips never appear\"");
    return { answer, answeredOn: today, note: n || null, reply: null, replyOn: null, appliedOn: null };
  }
  // The address GitHub shows for a PR's preview is the branch alias Vercel's bot posts on it. Long branch names are
  // cut and hashed in that alias, so it is read from the comment, never built from the branch name.
  function previewFromComments(payload) {
    let p = payload;
    if (typeof p === "string") { try { p = JSON.parse(p); } catch { return null; } }
    const list = Array.isArray(p) ? p : (p && (p.comments || (p.result && p.result.comments))) || [];
    for (const c of list) {
      const who = (c && c.user && c.user.login) || "";
      if (!/^vercel(\[bot\])?$/i.test(who)) continue;
      const body = String(c.body || "");
      const link = /\[Preview\]\((https:\/\/[^)\s]+)\)/.exec(body);
      if (link && safeLink(link[1])) return safeLink(link[1]);
      const meta = /\[vc\]: #[^:]+:([A-Za-z0-9+/=]+)/.exec(body);
      if (!meta) continue;
      try {
        const j = JSON.parse(typeof atob === "function" ? atob(meta[1]) : Buffer.from(meta[1], "base64").toString("utf8"));
        const u = j && j.projects && j.projects[0] && j.projects[0].previewUrl;
        const href = u && safeLink("https://" + u);
        if (href) return href;
      } catch { /* a meta line Vercel changed the shape of reads as no alias */ }
    }
    return null;
  }

  // A path on the preview, so a flow link can never leave the lane's own deploy.
  function previewHref(base, path) {
    const root = safeLink(base);
    if (!root || typeof path !== "string" || !/^\/(?!\/)/.test(path)) return null;
    return new URL(path, root).href;
  }

  function answerPatch(decision, choice, note, today) {
    let answer, own = false;
    if (typeof choice === "number") {
      const o = normalizeOptions(decision.options)[choice];
      if (!o) throw new Error("no such option: " + choice);
      answer = o.label;
    } else {
      answer = String(choice || "").trim();
      if (!answer) throw new Error("an answer is needed");
      own = true;
    }
    const n = String(note || "").trim();
    // The page's db has no delete marker: an update merges, so a cleared field is written as null.
    return { answer, answeredOn: today, own: own ? true : null, note: n || null, reply: null, replyOn: null, appliedOn: null };
  }

  // Until the sync skill writes a step on every phase, the phase's status places it.
  const STEP_BY_STATUS = { shipped: "prod", built: "release", building: "release", decided: "next", plan: "next", spec: "next", idea: "later", parked: "later" };
  function stepFor(phase) {
    if (!phase) return "release";
    if (phase.step === "parked") return "later"; // parked work must not read as this-release work
    if (STEPS.includes(phase.step)) return phase.step;
    return STEP_BY_STATUS[phase.status] || "release";
  }

  function pinsByStep(brief, decisions, laneId) {
    const out = { prod: [], release: [], next: [], later: [] };
    const phases = (brief && brief.phases) || [];
    const stepOf = (d) => stepFor(phases.find((p) => p.id === d.phase));
    const { open, checks } = laneDecisions(decisions, laneId);
    const ordered = [...open].sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
    ordered.forEach((d, i) => out[stepOf(d)].push({ kind: "decision", id: d.id, n: i + 1 }));
    checks.filter((d) => !d.done).forEach((d, i) => out[stepOf(d)].push({ kind: "check", id: d.id, n: i + 1 }));
    ((brief && brief.watch) || []).forEach((_, i) => out.release.push({ kind: "watch", id: String(i), n: i + 1 }));
    return out;
  }

  const dayNum = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5;
  function waitGap(lane, today) {
    const from = lane.brief && lane.brief.builtOn;
    if (!from || !["review", "preview", "ready"].includes(lane.stage)) return null;
    return { days: dayNum(today) - dayNum(from), from };
  }
  function collisionAsOf(snapshot) {
    const m = /^\d{4}-\d{2}-\d{2}/.exec((snapshot && snapshot.asOf) || "");
    return m ? m[0] : null;
  }
  function collisionStale(snapshot, today) {
    const a = collisionAsOf(snapshot);
    return a ? dayNum(today) - dayNum(a) > 3 : false;
  }

  const DAY = /^\d{4}-\d{2}-\d{2}$/;
  const isObj = (x) => !!x && typeof x === "object" && !Array.isArray(x);
  const isStr = (x) => typeof x === "string";
  // Optional fields: absent and null read the same, since the page clears a field by writing null.
  const isIssueNo = (x) => Number.isInteger(x) && x > 0;
  // The row's issue anchors a brief written for that row, so the number need not be copied into the brief.
  function validateBrief(b, lane) {
    const p = [];
    if (!isObj(b)) return ["brief is missing"];
    const rows = (k) => {
      if (b[k] == null) return [];
      if (Array.isArray(b[k])) return b[k];
      p.push(k + " must be a list");
      return [];
    };
    if (!b.goal) p.push("missing goal");
    else if (!isStr(b.goal)) p.push("goal must be a string");
    if (b.stand != null && !isStr(b.stand)) p.push("stand must be a string");
    if (b.preview != null && !safeLink(b.preview)) p.push("preview must be an https link on vercel.app");
    if (b.phases === undefined) p.push("missing phases");
    else if (!Array.isArray(b.phases)) p.push("phases must be a list");
    if (b.issue != null && !isIssueNo(b.issue)) p.push("issue must be a positive integer");
    if (b.issue == null && !(lane && lane.issue != null) && !b.tracker && !b.plan && !b.spec) p.push("needs one of issue, tracker, plan or spec");
    rows("phases").forEach((ph, i) => {
      if (!isObj(ph)) { p.push("phase " + i + " must be an object"); return; }
      if (!ph.id || !ph.name) p.push("phase " + i + " needs id and name");
      if (!STATUSES.includes(ph.status)) p.push("phase " + (ph.id || i) + " has status " + JSON.stringify(ph.status));
      if (ph.step !== undefined && ph.step !== "parked" && !STEPS.includes(ph.step)) p.push("phase " + (ph.id || i) + " has step " + JSON.stringify(ph.step));
    });
    if (b.steps != null && !isObj(b.steps)) p.push("steps must be an object");
    else for (const [k, v] of Object.entries(b.steps || {})) {
      if (!STEPS.includes(k)) p.push("steps key " + k + " is not a step");
      if (!isStr(v)) p.push("steps." + k + " must be a string");
    }
    const areas = rows("areas");
    if (areas.length > 7) p.push("areas has more than 7 rows");
    areas.forEach((a, i) => { if (!isObj(a) || !isStr(a.area) || !a.area || typeof a.files !== "number") p.push("area row " + i + " needs area and files"); });
    rows("timeline").forEach((t, i) => {
      if (!isObj(t) || !t.date || !t.label) p.push("timeline row " + i + " needs date and label");
      else if (!isStr(t.date) || !DAY.test(t.date)) p.push("timeline row " + i + " date must be YYYY-MM-DD");
    });
    if (b.builtOn != null && !(isStr(b.builtOn) && DAY.test(b.builtOn))) p.push("builtOn must be YYYY-MM-DD");
    for (const k of ["worktree", "tracker", "plan", "spec", "verifiedAt"]) if (b[k] != null && !isStr(b[k])) p.push(k + " must be a string");
    if (b.files != null && typeof b.files !== "number") p.push("files must be a number");
    if (b.mergeWith != null && !MERGE_METHODS.includes(b.mergeWith)) p.push("mergeWith must be " + MERGE_METHODS.join(" or "));
    const lc = b.lastCommit;
    if (lc != null && !(isObj(lc) && isStr(lc.sha) && isStr(lc.date) && DAY.test(lc.date) && isStr(lc.subject))) p.push("lastCommit must be {sha, date: YYYY-MM-DD, subject}");
    const ab = b.aheadBehind;
    if (ab != null && !(isObj(ab) && typeof ab.ahead === "number" && typeof ab.behind === "number" && typeof ab.onCurrentProd === "boolean")) p.push("aheadBehind must be {ahead, behind, onCurrentProd}");
    for (const k of ["watch", "agent", "evidence"]) rows(k).forEach((x, i) => { if (!isStr(x)) p.push(k + " row " + i + " must be a string"); });
    if (rows("watch").length > 3) p.push("watch has more than 3 items");
    for (const k of OLD_KEYS) if (k in b) p.push("old-shape key " + k);
    return p;
  }

  // A row whose stage is not one of these is drawn as an idea and never leaves the Map, so a typo hides a shipped lane.
  const LANE_STAGES = ["idea", "spec", "plan", "build", "review", "preview", "ready", "shipped"];
  const ISO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
  // Only the fields the board's rules read from a row; the brief has validateBrief.
  function validateLane(l) {
    if (!isObj(l)) return ["lane is missing"];
    const p = [];
    if (l.issue != null && !isIssueNo(l.issue)) p.push("issue must be a positive integer");
    if (!LANE_STAGES.includes(l.stage)) p.push("stage must be one of " + LANE_STAGES.join(", "));
    if (typeof l.order !== "number" || !Number.isFinite(l.order)) p.push("order must be a number");
    if (l.blockedBy != null && !(Array.isArray(l.blockedBy) && l.blockedBy.every((x) => isStr(x) && x))) p.push("blockedBy must be a list of row ids");
    const at = l.blockedBySyncedAt;
    if (at != null && !(isStr(at) && (DAY.test(at) || (ISO_TIME.test(at) && !Number.isNaN(Date.parse(at)))))) p.push("blockedBySyncedAt must be YYYY-MM-DD or an ISO time");
    return p;
  }

  const FLOW_AGENT = ["pass", "fail", "partial", "not-run"];
  const STEP_AGENT = ["pass", "fail", "owner-only", "not-run"];
  function validateFlow(d) {
    const p = [];
    if (!(Number.isInteger(d.no) && d.no > 0)) p.push("no must be a positive integer");
    if (!isStr(d.title) || !d.title) p.push("missing title");
    if (!isStr(d.lane) || !d.lane) p.push("a flow needs its lane");
    if (d.who != null && !isStr(d.who)) p.push("who must be a string");
    if (d.where != null && !isStr(d.where)) p.push("where must be a string");
    if (d.why != null && !isStr(d.why)) p.push("why must be a string");
    if (d.paths != null && !(Array.isArray(d.paths) && d.paths.every((x) => isStr(x) && /^\/(?!\/)/.test(x)))) p.push("paths must be a list of paths starting with /");
    if (!Array.isArray(d.steps) || !d.steps.length) p.push("steps must be a non-empty list");
    else d.steps.forEach((s, i) => {
      if (!isObj(s) || !isStr(s.do) || !s.do || !isStr(s.expect) || !s.expect) p.push("step " + (i + 1) + " needs do and expect");
      else if (s.agent != null && !STEP_AGENT.includes(s.agent)) p.push("step " + (i + 1) + " agent must be one of " + STEP_AGENT.join(", "));
    });
    if (d.agent != null && !(isObj(d.agent) && FLOW_AGENT.includes(d.agent.result))) p.push("agent.result must be one of " + FLOW_AGENT.join(", "));
    if (d.answer != null && !FLOW_ANSWERS.includes(d.answer)) p.push("answer must be one of " + FLOW_ANSWERS.join(", "));
    return p;
  }

  function validateDecision(d) {
    if (d && isFlow(d)) return validateFlow(d);
    const p = [];
    if (!d || !d.question) p.push("missing question");
    if (!d) return p;
    if (d.kind !== undefined && d.kind !== "decision" && d.kind !== "check") p.push("kind must be decision, check or flow");
    if (d.options !== undefined && !(Array.isArray(d.options) && d.options.every((o) => typeof o === "string" || (o && typeof o.label === "string")))) p.push("options must be strings or {label} objects");
    if (d.lane !== undefined && d.lane !== null && typeof d.lane !== "string") p.push("lane must be a string or null");
    return p;
  }

  const slugOf = (text) => String(text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  function docId(laneId, key, taken) {
    const slug = slugOf(key).slice(0, 40).replace(/-+$/, "");
    const base = laneId + "-" + slug;
    let id = base, n = 2;
    while (taken.has(id)) id = base + "-" + n++;
    taken.add(id);
    return id;
  }

  function migrateBrief(lane, today, sort = {}, taken = new Set()) {
    const brief = JSON.parse(JSON.stringify(lane.brief || {}));
    const decisions = [];
    const agent = [...(brief.agent || [])];
    for (const item of brief.open || []) {
      if (item.owner === "agent") { agent.push(item.text); continue; }
      if (item.owner !== "you") continue;
      const id = docId(lane.id, item.id ?? item.text, taken);
      if (sort[id] === "drop") continue;
      decisions.push({ id, lane: lane.id, phase: null, kind: sort[id] === "check" ? "check" : "decision", question: item.text, ref: item.id ?? null, options: [], askedBy: "migrated", askedOn: today });
    }
    const notes = [lane.notes, brief.notes].filter(Boolean).join(" · ");
    for (const k of OLD_KEYS) delete brief[k];
    if (agent.length) brief.agent = agent;
    if (lane.risk) brief.watch = [...(brief.watch || []), lane.risk];
    if (brief.decided) brief.decided = [...brief.decided].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 6);
    return { brief, notes, decisions };
  }

  // GitHub returns labels as names from list_issues and get_sub_issues, as {name} objects from some other tools.
  const labelNames = (issue) => ((issue && issue.labels) || []).map((x) => (typeof x === "string" ? x : x && x.name)).filter(Boolean);
  const hasLabel = (issue, name) => labelNames(issue).includes(name);
  // An epic is the `Epic` issue type. list_issues does not return the type; search_issues (`type`) and the single-issue read (`issue_type`) do.
  const isEpicIssue = (issue) => { const t = issue && (issue.type ?? issue.issue_type); return (t && typeof t === "object" ? t.name : t) === "Epic"; };

  // parentOf(n) answers an epic's number, null for no parent, undefined while some epic's sub-issues are unknown.
  function kindOf(row, issue, parentOf) {
    if (!row || row.issue == null) return "standalone";
    if (!issue) return null;
    if (isEpicIssue(issue)) return "epic";
    const p = parentOf(row.issue);
    if (p === undefined) return null;
    if (p !== null) return "epic";
    return hasLabel(issue, "bug") ? "bug" : "standalone";
  }

  // gh: {open: list_issues payload | null, epics: issues of type Epic | null, bugs: issues | null, subs: {epicNumber: sub_issues}}.
  // A missing list or epic means "not answered yet": the rows it would place wait in `unplaced`, never guessed.
  function mapBlocks(rows, gh) {
    const g = gh || {};
    const known = new Map();
    for (const list of [g.open && g.open.issues, g.bugs]) for (const i of list || []) if (!known.has(i.number)) known.set(i.number, i);
    // The epics list is the only one that carries the type, so its copy of an issue wins.
    for (const i of g.epics || []) known.set(i.number, { ...known.get(i.number), ...i });
    // The epic and bug lists are complete, so an open issue missing from them (a later page, or closed) is neither.
    const issueOf = (n) => known.get(n) || (g.epics && g.bugs ? { number: n, labels: [] } : undefined);
    const live = rows.filter((r) => r.stage !== "shipped").sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || String(a.id).localeCompare(String(b.id)));
    const epicRows = live.filter((r) => r.issue != null && isEpicIssue(issueOf(r.issue)));
    const subs = g.subs || {};
    const parentOf = (n) => {
      const e = epicRows.find((r) => (subs[r.issue] || []).some((s) => s.number === n));
      if (e) return e.issue;
      return epicRows.every((r) => subs[r.issue]) ? null : undefined;
    };
    const epics = epicRows.map((r) => {
      const s = subs[r.issue];
      return { row: r, issue: issueOf(r.issue), lanes: [], plans: s ? { closed: s.filter((x) => String(x.state).toLowerCase() === "closed").length, total: s.length } : null };
    });
    const byIssue = Object.fromEntries(epics.map((e) => [e.row.issue, e]));
    const out = { epics, standalone: [], bugs: [], unplaced: [], backlog: null };
    for (const r of live) {
      if (epicRows.includes(r)) continue;
      const k = kindOf(r, r.issue == null ? null : issueOf(r.issue), parentOf);
      if (k === "epic") byIssue[parentOf(r.issue)].lanes.push(r);
      else if (k === "bug") out.bugs.push(r);
      else if (k === "standalone") out.standalone.push(r);
      else out.unplaced.push(r);
    }
    if (g.open) {
      const withRow = new Set(rows.map((r) => r.issue).filter((n) => n != null));
      const free = [...known.values()].filter((i) => !withRow.has(i.number));
      const issues = [...free.filter(isEpicIssue), ...free.filter((i) => !isEpicIssue(i))];
      const total = g.open.totalCount, nextPage = g.open.pageInfo && g.open.pageInfo.hasNextPage;
      // Issues past the first page are counted from GitHub's total; the known ones are already in `issues`.
      const unseen = nextPage && typeof total === "number" ? Math.max(0, total - known.size) : 0;
      out.backlog = { issues, more: unseen };
    }
    return out;
  }

  // The lane hook reads the issue number from {type}/{issue}-{slug} (CLAUDE.md, Branch).
  const BRANCH_TYPES = ["feat", "fix", "refactor", "chore", "docs"];
  const TYPE_BY_LABEL = [["bug", "fix"], ["refactor", "refactor"], ["chore", "chore"], ["documentation", "docs"], ["docs", "docs"]];
  const SLUG_MAX = 40;
  function startCommand(issue) {
    const title = String(issue.title || "");
    const pre = /^(feat|fix|refactor|chore|docs)(\([^)]*\))?!?:\s*/i.exec(title);
    const type = pre ? pre[1].toLowerCase() : (TYPE_BY_LABEL.find(([l]) => hasLabel(issue, l)) || [null, "feat"])[1];
    const words = title.slice(pre ? pre[0].length : 0).replace(/^epic:\s*/i, "")
      .normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    let slug = "";
    for (const w of words) { const next = slug ? slug + "-" + w : w; if (next.length > SLUG_MAX) break; slug = next; }
    const branch = (BRANCH_TYPES.includes(type) ? type : "feat") + "/" + issue.number + "-" + (slug || "issue");
    // .worktrees/ is gitignored and outside tsconfig, so a lane's copy never shows up in the main checkout.
    // The env files come from .worktreeinclude, and a checkout without node_modules cannot pass the pre-commit gate.
    const dir = ".worktrees/" + issue.number + "-" + (slug || "issue");
    return { branch, command: "git fetch -q origin && git worktree add -b " + branch + " " + dir + " origin/main && (xargs -a .worktreeinclude -I{} cp --parents {} " + dir + "/ || true) && cd " + dir + " && pnpm install --frozen-lockfile && claude" };
  }

  const DEFAULT_BRANCH = "main";
  const MERGE_METHODS = ["Squash", "Merge commit"];
  // `cherry` is the output of `git cherry <epic branch> <head> origin/<base>`: a "+" line is a commit the epic
  // branch lacks. Patch identity, not "the epic branch contains the head's tip": a head that merged its base
  // since is ahead of the epic branch by merge commits alone, and the epic's next checkpoint still loses nothing.
  // Without the base as the limit, every commit the head took from its base reads as missing from the epic branch.
  function epicCarriesHead(input) {
    const cherry = input && input.cherry;
    if (!isStr(cherry)) throw new Error("cherry must be the text git cherry printed");
    return !cherry.split(/\r?\n/).some((line) => line.startsWith("+"));
  }
  // Both flags are required even where the base alone decides: a missing epicCarriesHead read as false would
  // print Squash on the one PR that must not be squashed.
  function mergeMethod(pr) {
    const { base, head, headIsEpic, epicCarriesHead: carried } = isObj(pr) ? pr : {};
    if (!isStr(base) || !base) throw new Error("base must be a branch name");
    if (!isStr(head) || !head) throw new Error("head must be a branch name");
    if (head === base) throw new Error("head and base are the same branch");
    if (typeof headIsEpic !== "boolean") throw new Error("headIsEpic must be true or false");
    if (typeof carried !== "boolean") throw new Error("epicCarriesHead must be true or false");
    if (base !== DEFAULT_BRANCH) return "Squash";
    return headIsEpic || carried ? "Merge commit" : "Squash";
  }

  const GH_REPO = "OlisDevSpot/tri-pros-website";
  const ISSUE_REF = "(?:" + GH_REPO.replace("/", "\\/") + ")?#(\\d+)(?![\\p{L}\\p{N}_])";
  // The keyword's left edge is a consumed character, not a lookbehind: the page loads this file on the owner's iPad,
  // and an older Safari refuses the whole script over one lookbehind.
  const refsAfter = (words) => new RegExp("(?:^|[^\\p{L}\\p{N}_])(?:" + words + "):?[ \\t]+" + ISSUE_REF, "giu");
  // GitHub closes on a keyword followed directly by the reference, one keyword per issue: "closes #1, #2" closes #1 only.
  const CLOSING = refsAfter("close[sd]?|fix(?:e[sd])?|resolve[sd]?");
  const REFS = refsAfter("refs?");
  const numbersIn = (re, text) => [...new Set([...String(text || "").matchAll(re)].map((m) => Number(m[1])))];
  const closingIn = (text) => numbersIn(CLOSING, text);
  const needText = (x, name) => { if (!isStr(x)) throw new Error(name + " must be text"); return x; };
  const needIssue = (x, name) => { if (!isIssueNo(x)) throw new Error(name + " must be an issue number"); return x; };
  const needList = (x, name) => { if (!Array.isArray(x)) throw new Error(name + " must be a list"); return x; };
  // A squash commit on an epic branch carries every lane commit's message, so the whole message is read, not its subject.
  function closingReferences(input) {
    return closingIn(needText(input && input.message, "message"));
  }

  // The checkpoint's body becomes its merge commit's message on main, so this line must never itself read as a
  // closing reference: the epic's number sits before the verb, and no keyword is followed by a reference.
  const EPIC_SCAN_WARNING = "Warning: epic #{epic} is open and this merge would close it ({source}).";
  function epicScanWarning(input) {
    const { epic, commit, link } = isObj(input) ? input : {};
    needIssue(epic, "epic");
    if (!(isStr(commit) && /^[0-9a-f]{7,40}$/i.test(commit)) && link !== true) throw new Error("needs commit (a sha) or link: true");
    const source = link === true ? "this PR's sidebar links it as an issue to close" : "commit " + commit.slice(0, 9) + " names it after a closing keyword";
    return EPIC_SCAN_WARNING.replace("{epic}", epic).replace("{source}", source);
  }

  // `epics` are the open issues of type Epic; `commits` every commit the PR brings into main, message in full;
  // `linked` the PR's closingIssuesReferences, which also sees a link added in the sidebar that no text holds.
  // One warning per epic and source keeps the PR's opening lines short; `hits` keeps every commit for the repair.
  function epicScan(input) {
    const { epics, commits, linked } = isObj(input) ? input : {};
    const open = new Set(needList(epics, "epics").map((n) => needIssue(n, "an epic")));
    const hits = [];
    for (const c of needList(commits, "commits")) {
      if (!isObj(c) || !isStr(c.sha) || !/^[0-9a-f]{7,40}$/i.test(c.sha)) throw new Error("a commit needs its sha");
      for (const n of closingIn(needText(c.message, "commit " + c.sha.slice(0, 9) + "'s message"))) if (open.has(n)) hits.push({ epic: n, commit: c.sha });
    }
    for (const n of needList(linked, "linked")) if (open.has(needIssue(n, "a linked issue"))) hits.push({ epic: n, link: true });
    const first = new Map();
    for (const h of hits) { const key = h.epic + (h.link ? ":link" : ":commit"); if (!first.has(key)) first.set(key, h); }
    return { hits, warnings: [...first.values()].sort((a, b) => a.epic - b.epic).map(epicScanWarning) };
  }

  // The lane hook's reading of a branch (.claude/hooks/lane-context.sh): a dated branch carries no issue number.
  function branchIssue(branch) {
    const m = /^(?:feat|fix|refactor|chore)\/([1-9]\d*)(?:-.*)?$/.exec(String(branch || ""));
    return m && !/\/\d{4}-\d{2}-\d{2}/.test(branch) ? Number(m[1]) : null;
  }
  const isOpen = (x) => String(x && x.state).toLowerCase() === "open";
  const mergedTime = (pr) => (pr && pr.mergedAt ? Date.parse(pr.mergedAt) : NaN);
  // The plans a checkpoint PR ships. A plan PR names its plans by `Refs #<plan>` and by its branch's number; the
  // open checkpoint's own closing line counts too, because an epic built before plan PRs existed has no other record.
  function checkpointPlans(input) {
    const { epic, epicBranch, subIssues, prs } = isObj(input) ? input : {};
    needIssue(epic, "epic");
    if (!isStr(epicBranch) || !epicBranch) throw new Error("epicBranch must be a branch name");
    const subs = new Map(needList(subIssues, "subIssues").map((i) => [needIssue(i && i.number, "a sub-issue's number"), i]));
    for (const pr of needList(prs, "prs")) {
      needIssue(pr && pr.number, "a PR's number");
      if (!isStr(pr.base) || !isStr(pr.head)) throw new Error("PR #" + pr.number + " needs base and head");
      if (pr.mergedAt != null && Number.isNaN(mergedTime(pr))) throw new Error("PR #" + pr.number + " has a mergedAt that is not a time");
    }
    const checkpoints = prs.filter((pr) => pr.head === epicBranch && pr.base === DEFAULT_BRANCH);
    const last = checkpoints.filter((pr) => pr.mergedAt).sort((a, b) => mergedTime(b) - mergedTime(a))[0] || null;
    const open = checkpoints.find(isOpen) || null;
    const since = last ? mergedTime(last) : -Infinity;
    const found = new Map();
    const add = (issue, patch) => found.set(issue, { issue, pr: null, named: false, ...found.get(issue), ...patch });
    for (const pr of prs.filter((x) => x.base === epicBranch && x.mergedAt && mergedTime(x) > since).sort((a, b) => mergedTime(a) - mergedTime(b))) {
      for (const n of new Set([branchIssue(pr.head), ...numbersIn(REFS, pr.body), ...closingIn(pr.body)])) if (subs.has(n)) add(n, { pr: pr.number });
    }
    const named = open ? closingIn(open.body) : [];
    for (const n of named) if (subs.has(n)) add(n, { named: true });
    const all = [...found.values()].sort((a, b) => a.issue - b.issue);
    const closed = (p) => String(subs.get(p.issue).state).toLowerCase() === "closed";
    return {
      lastCheckpoint: last ? last.number : null,
      openCheckpoint: open ? open.number : null,
      plans: all.filter((p) => !closed(p)),
      // Closed means on prod, and these are not: nothing closed them but a hand.
      closedByHand: all.filter(closed).map((p) => p.issue),
      namedNotPlans: named.filter((n) => !subs.has(n)).sort((a, b) => a - b),
    };
  }

  function closesLine(input) {
    const { epic, plans } = isObj(input) ? input : {};
    needIssue(epic, "epic");
    const list = [...new Set(needList(plans, "plans").map((n) => needIssue(n, "a plan")))].sort((a, b) => a - b);
    // A closing keyword on the epic would close it at its first release.
    if (list.includes(epic)) throw new Error("the epic #" + epic + " is among the plans; it takes Refs, never a closing keyword");
    return { closes: list.length ? list.map((n, i) => (i ? "closes #" : "Closes #") + n).join(", ") : null, refs: "Refs #" + epic };
  }

  const SCHEMA_LINES = { yes: "Schema change: yes", no: "Schema change: no" };
  const SCHEMA_DIRS = ["src/shared/db/schema/", "src/shared/db/migrations/"];
  // `issues` is the PR's own issue, or for a checkpoint its plans: the epic's own field is always No.
  // An empty or unknown field is a mismatch to resolve, never a quiet No.
  function schemaChangeLine(input) {
    const issues = needList(input && input.issues, "issues");
    if (!issues.length) return { line: null, mismatch: "No issue to read Touches Schema from." };
    const unset = issues.filter((i) => needIssue(i && i.number, "an issue's number") && i.touchesSchema !== "Yes" && i.touchesSchema !== "No");
    if (unset.length) return { line: null, mismatch: "Touches Schema is not set to Yes or No on " + unset.map((i) => "#" + i.number).join(", ") + "." };
    return { line: issues.some((i) => i.touchesSchema === "Yes") ? SCHEMA_LINES.yes : SCHEMA_LINES.no, mismatch: null };
  }
  function schemaDiffMismatch(input) {
    const { line, paths } = isObj(input) ? input : {};
    if (line !== SCHEMA_LINES.yes && line !== SCHEMA_LINES.no) throw new Error("line must be \"" + SCHEMA_LINES.yes + "\" or \"" + SCHEMA_LINES.no + "\"");
    const touched = needList(paths, "paths").filter((p) => SCHEMA_DIRS.some((d) => needText(p, "a path").startsWith(d)));
    if (line === SCHEMA_LINES.no && touched.length) return "The line says no, but the PR changes " + touched.join(", ") + ".";
    if (line === SCHEMA_LINES.yes && !touched.length) return "The line says yes, but the PR changes nothing under " + SCHEMA_DIRS.join(" or ") + ".";
    return null;
  }

  function safeLink(url) {
    if (typeof url !== "string" || !url) return null;
    let u;
    try { u = new URL(url); } catch { return null; }
    if (u.protocol !== "https:") return null;
    const h = u.hostname;
    return h === "github.com" || h === "vercel.app" || h.endsWith(".vercel.app") ? u.href : null;
  }

  const STRUCK = /~~([\s\S]*?)~~/g;
  const unstruck = (s) => String(s || "").replace(STRUCK, " ").replace(/\s+/g, " ").trim();
  // A status overridden in place reads as its new word, not the struck one.
  function statusWord(cell) {
    const word = (unstruck(cell).replace(/[*_`]/g, "").split(" ")[0] || "").toLowerCase();
    return word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "") || word;
  }

  // A heading inside a code fence is text. A fence closes only on its own marker, at least as long (CommonMark),
  // so a ``` line quoted inside a ```` fence does not end it.
  function trackerLines(markdown) {
    let open = null;
    return String(markdown || "").split(/\r?\n/).map((text, i) => {
      const m = /^ {0,3}(`{3,}|~{3,})/.exec(text);
      const fenced = open !== null || !!m;
      if (m && open === null) open = m[1];
      else if (m && m[1][0] === open[0] && m[1].length >= open.length && !text.trim().slice(m[1].length).trim()) open = null;
      return { text, n: i + 1, fenced };
    });
  }
  const headingOf = (l, level) => !l.fenced && l.text.startsWith("#".repeat(level) + " ") ? l.text.slice(level + 1).trim() : null;
  function sectionsOf(lines) {
    const out = [];
    for (const l of lines) {
      const h = headingOf(l, 2);
      if (h !== null) out.push({ title: h, n: l.n, lines: [] });
      else if (out.length) out[out.length - 1].lines.push(l);
    }
    return out;
  }
  const isTableLine = (l) => !l.fenced && l.text.trim().startsWith("|");
  // Markdown lets a row inside a table drop its leading pipe.
  const continuesTable = (l) => !l.fenced && /(^|[^\\])\|/.test(l.text);
  // `\|` is a pipe inside a cell ("Before \| After"), never a column break.
  function splitRow(text) {
    const s = text.trim().replace(/^\|/, "");
    const cells = [];
    let cur = "";
    for (let i = 0; i < s.length; i++) {
      if (s[i] === "\\" && s[i + 1] === "|") { cur += "|"; i++; }
      else if (s[i] === "|") { cells.push(cur.trim()); cur = ""; }
      else cur += s[i];
    }
    if (cur.trim()) cells.push(cur.trim());
    return cells;
  }
  const isDivider = (cells) => cells.length > 0 && cells.every((c) => /^:?-+:?$/.test(c));

  // One section's ### groups; lines before the first ### sit in a group with a null title.
  function groupsOf(section) {
    const groups = [{ title: null, n: section.n, intro: [], tables: [], after: [] }];
    let table = null;
    for (const l of section.lines) {
      const h = headingOf(l, 3);
      const g = groups[groups.length - 1];
      if (h !== null) { groups.push({ title: h, n: l.n, intro: [], tables: [], after: [] }); table = null; continue; }
      if (isTableLine(l) || (table && continuesTable(l))) {
        const cells = splitRow(l.text);
        if (!table) { table = { header: cells, n: l.n, rows: [] }; g.tables.push(table); }
        else if (!(table.rows.length === 0 && isDivider(cells))) table.rows.push({ cells, text: l.text.trim(), n: l.n });
        continue;
      }
      table = null;
      if (!g.tables.length) g.intro.push(l.text);
      else if (l.text.trim()) g.after.push(l.text.trim());
    }
    return groups.map((g) => ({ ...g, intro: g.intro.join("\n").trim() }));
  }
  const hasColumns = (table, names) => names.every((c) => table.header.includes(c));
  const struckParts = (s) => [...String(s || "").matchAll(STRUCK)].map((m) => m[1].trim());
  // A row whose cells do not line up with the header keeps its whole line as text, so nothing is silently lost.
  function rowOf(table, row, textCol) {
    if (row.cells.length !== table.header.length) return { id: row.cells[0] || null, text: row.text, cells: {}, earlier: [], malformed: true };
    const cells = Object.fromEntries(table.header.map((h, i) => [h, row.cells[i]]));
    return { id: cells.ID, text: unstruck(cells[textCol]), cells, earlier: struckParts(cells[textCol]), malformed: false };
  }

  function parseTracker(markdown) {
    const sections = sectionsOf(trackerLines(markdown));
    const find = (name) => sections.find((s) => s.title === name);
    const req = find("Requirements"), rul = find("Rulings");
    const requirements = { found: !!req, groups: [] };
    if (req) for (const g of groupsOf(req)) {
      const rows = g.tables.filter((t) => hasColumns(t, ["ID", "Requirement"])).flatMap((t) => t.rows.map((r) => {
        const row = rowOf(t, r, "Requirement");
        return { ...row, status: row.malformed || !("Status" in row.cells) ? null : statusWord(row.cells.Status) };
      }));
      if (g.title !== null || rows.length) requirements.groups.push({ title: g.title, intro: g.intro, rows });
    }
    const rulings = { found: !!rul, rows: [] };
    if (rul) for (const g of groupsOf(rul)) for (const t of g.tables.filter((t) => hasColumns(t, ["ID", "Ruling", "Date"]))) {
      for (const r of t.rows) {
        const { cells, malformed, ...row } = rowOf(t, r, "Ruling");
        rulings.rows.push({ ...row, date: malformed ? null : cells.Date, malformed });
      }
    }
    return { requirements, rulings };
  }

  const EPIC_SECTIONS = ["Context", "Requirements", "Log"];
  const REQUIREMENT_GROUPS = ["Scope", "Rules", "Constraints", "Decisions", "How the work runs"];
  const REQUIREMENT_COLUMNS = ["ID", "Requirement", "Status", "Decided"];
  const STATUS_WORDS = ["agreed", "open", "proposed"];
  const LOG_LINE = /^- \*\*\d{4}-\d{2}-\d{2}\*\*/;
  function checkEpicTracker(markdown) {
    const p = [];
    const lines = trackerLines(markdown);
    const start = lines.findIndex((l) => headingOf(l, 2) !== null);
    const preamble = start < 0 ? lines : lines.slice(0, start);
    const first = preamble.find((l) => l.text.trim());
    if (!first || headingOf(first, 1) === null) p.push("The file does not open with a # title.");
    const before = " sits before the first section; only a # title, an intro and the status block go there.";
    for (const l of preamble) if (l !== first && !l.fenced && /^#{1,6} /.test(l.text)) p.push(l.text.trim() + before);
    if (preamble.some(isTableLine)) p.push("A table" + before);

    const sections = sectionsOf(lines);
    const seen = new Set();
    for (const s of sections) {
      if (s.title === "Rulings") p.push("## Rulings is not allowed in an epic tracker: each ruling is a requirement row, overridden in place.");
      else if (!EPIC_SECTIONS.includes(s.title)) p.push("## " + s.title + " is not one of the sections: " + EPIC_SECTIONS.join(", ") + ".");
      else if (seen.has(s.title)) p.push("## " + s.title + " appears twice.");
      seen.add(s.title);
    }
    for (const name of EPIC_SECTIONS) if (!seen.has(name)) p.push("## " + name + " is missing.");
    const order = [...new Set(sections.map((s) => s.title).filter((t) => EPIC_SECTIONS.includes(t)))];
    if (order.some((t, i) => i && EPIC_SECTIONS.indexOf(t) < EPIC_SECTIONS.indexOf(order[i - 1]))) p.push("The sections are in the wrong order: " + order.join(", ") + "; the order is " + EPIC_SECTIONS.join(", ") + ".");

    for (const s of sections.filter((x) => x.title === "Requirements")) {
      const [loose, ...groups] = groupsOf(s);
      if (loose.intro || loose.tables.length) p.push("Requirements has text before its first group; every requirement sits in a ### group.");
      const had = new Set();
      let last = -1;
      for (const g of groups) {
        const at = REQUIREMENT_GROUPS.indexOf(g.title);
        if (at < 0) p.push("### " + g.title + " under Requirements is not one of the groups: " + REQUIREMENT_GROUPS.join(", ") + ".");
        else if (had.has(g.title)) p.push("### " + g.title + " appears twice under Requirements.");
        else if (at < last) p.push("### " + g.title + " comes after ### " + REQUIREMENT_GROUPS[last] + "; the order is " + REQUIREMENT_GROUPS.join(", ") + ".");
        if (at >= 0) { had.add(g.title); last = Math.max(last, at); }
        if (!g.tables.some((t) => t.rows.length)) p.push("### " + g.title + " has no rows; leave an empty group out.");
        for (const text of g.after) p.push("### " + g.title + " has text after its table: \"" + text + "\"; a group holds an intro paragraph and its table.");
        for (const t of g.tables) {
          if (t.header.join("|") !== REQUIREMENT_COLUMNS.join("|")) p.push("The table under ### " + g.title + " has the columns " + t.header.join(", ") + "; the standard is " + REQUIREMENT_COLUMNS.join(", ") + ".");
          for (const r of t.rows) {
            const row = rowOf(t, r, "Requirement");
            const id = r.cells[0] || "A row";
            if (row.malformed) { p.push(id + " under ### " + g.title + " has " + r.cells.length + " cells, its table has " + t.header.length + " columns: \"" + r.text + "\"."); continue; }
            if (!("Status" in row.cells)) continue;
            const word = statusWord(row.cells.Status);
            if (!word) p.push(id + " has no status; use agreed, open or proposed.");
            else if (!STATUS_WORDS.includes(word)) p.push(id + " has the status \"" + word + "\"; use agreed, open or proposed.");
          }
        }
      }
    }

    // Every table with an ID column counts, so a requirement cannot reuse an ID from anywhere in the file.
    const uses = new Map();
    for (const t of groupsOf({ n: 0, lines }).flatMap((g) => g.tables)) {
      const at = t.header.indexOf("ID");
      if (at >= 0) for (const r of t.rows) if (r.cells[at]) uses.set(r.cells[at], (uses.get(r.cells[at]) || 0) + 1);
    }
    for (const [id, n] of uses) if (n > 1) p.push(id + " is used " + n + " times.");

    for (const s of sections.filter((x) => x.title === "Log")) {
      for (const l of s.lines) if (l.text.trim() && !LOG_LINE.test(l.text)) p.push("Line " + l.n + " under ## Log does not start \"- **YYYY-MM-DD**\": \"" + l.text + "\".");
    }
    return p;
  }

  // The flow's twelve steps and the ids the board's ratings are stored under. A step is found by its ## heading.
  const SHIP_STEPS = [
    { id: "triage", title: "Capture and triage" }, { id: "shape", title: "Shape" }, { id: "plan", title: "Slice" },
    { id: "open", title: "Open the lane" }, { id: "build", title: "Build" }, { id: "verify", title: "Verify" },
    { id: "pr", title: "PR" }, { id: "review", title: "Review" }, { id: "merge", title: "Merge" },
    { id: "release", title: "Release" }, { id: "catchup", title: "Catch up" }, { id: "learn", title: "Learn" },
  ];
  const NO_LANE_SECTION = "Changes that take no lane";
  const SHIPPING_SHAPE_RULE = "shipping.md keeps its twelve step sections in order (" + SHIP_STEPS.map((s) => s.title).join(", ") + "), then \"" + NO_LANE_SECTION + "\", and every bullet opens with a bold label that no other bullet in its section shares.";
  // A bullet's anchor is <section slug>/<label slug>, so a rating stays on its rule when the wording after the label changes.
  function shippingSection(section, errors) {
    const slug = slugOf(section.title);
    const bullets = [], intro = [];
    let last = null;
    for (const l of section.lines) {
      const top = !l.fenced && /^- (.*)$/.exec(l.text);
      if (top) {
        const m = /^\*\*(.+?)\*\*(.*)$/.exec(top[1].trim());
        const label = m ? m[1].trim() : null;
        const labelSlug = label ? slugOf(label) : "";
        if (!labelSlug) errors.push("Line " + l.n + " under ## " + section.title + " has no bold label: \"" + l.text + "\".");
        last = { anchor: labelSlug ? slug + "/" + labelSlug : null, label, text: m ? m[2].replace(/^ +/, "") : top[1].trim(), n: l.n };
        bullets.push(last);
      }
      // An indented line under a bullet is that bullet's own detail, never a rule with a rating of its own.
      else if (last && /^\s+\S/.test(l.text)) last.text += "\n" + l.text.trim();
      else { if (l.text.trim()) { intro.push(l.text); last = null; } }
    }
    const lines = new Map();
    for (const b of bullets) if (b.anchor) lines.set(b.anchor, [...(lines.get(b.anchor) || []), b.n]);
    for (const [anchor, at] of lines) if (at.length > 1) errors.push("## " + section.title + " has " + at.length + " bullets whose label reads \"" + anchor.slice(slug.length + 1) + "\" (lines " + at.join(", ") + ").");
    return { title: section.title, slug, n: section.n, intro: intro.join("\n"), bullets };
  }
  function readShipping(markdown) {
    const errors = [];
    const sections = sectionsOf(trackerLines(markdown));
    const titles = SHIP_STEPS.map((s) => s.title);
    const seen = new Set();
    for (const s of sections) {
      if ((titles.includes(s.title) || s.title === NO_LANE_SECTION) && seen.has(s.title)) errors.push("## " + s.title + " appears twice.");
      seen.add(s.title);
    }
    for (const t of titles) if (!seen.has(t)) errors.push("The step section ## " + t + " is missing.");
    if (!seen.has(NO_LANE_SECTION)) errors.push("## " + NO_LANE_SECTION + " is missing.");
    const order = [...new Set(sections.map((s) => s.title).filter((t) => titles.includes(t)))];
    const early = order.find((t, i) => i && titles.indexOf(t) < titles.indexOf(order[i - 1]));
    if (early) errors.push("The step sections are out of order: ## " + early + " comes after ## " + order[order.indexOf(early) - 1] + ".");
    const noLaneAt = sections.findIndex((s) => s.title === NO_LANE_SECTION);
    if (noLaneAt >= 0 && sections.some((s, i) => i > noLaneAt && titles.includes(s.title))) errors.push("## " + NO_LANE_SECTION + " comes before a step section; it follows the twelve steps.");
    const read = new Map();
    for (const s of sections) { const r = shippingSection(s, errors); if (!read.has(s.title)) read.set(s.title, r); }
    return {
      steps: SHIP_STEPS.filter((s) => read.has(s.title)).map((s) => ({ id: s.id, ...read.get(s.title) })).sort((a, b) => a.n - b.n),
      noLane: read.get(NO_LANE_SECTION) || null,
      errors,
    };
  }

  // The connector hands a file back as a resource: `text` for a text file, `blob` (base64) for anything it would not
  // call text; the REST shape (`content` + `encoding`) is read too, in case a payload is passed through as is.
  function fileText(result) {
    const fromBase64 = (b64) => new TextDecoder().decode(Uint8Array.from(atob(String(b64).replace(/\s+/g, "")), (c) => c.charCodeAt(0)));
    const r = result && (result.result || result);
    for (const part of (r && Array.isArray(r.content) ? r.content : [])) {
      const res = part && part.resource;
      if (!res) continue;
      if (isStr(res.text)) return res.text;
      if (isStr(res.blob)) { try { return fromBase64(res.blob); } catch { return null; } }
    }
    const p = r && r.payload;
    if (isObj(p) && isStr(p.content)) {
      if (p.encoding !== "base64") return p.content;
      try { return fromBase64(p.content); } catch { return null; }
    }
    return null;
  }

  globalThis.LaneCore = { deps, noLane, activeDeps, resolveDeps, isLive, stateOf, findCycle, layoutBlockerMap, localDay, hasStepMap, normalizeOptions, laneDecisions, openCount, answerPatch, FLOW_ANSWERS, laneFlows, flowsToWalk, flowAnswerPatch, previewHref, previewFromComments, stepFor, pinsByStep, waitGap, collisionAsOf, collisionStale, validateBrief, validateLane, LANE_STAGES, validateDecision, MERGE_METHODS, mergeMethod, epicCarriesHead, closingReferences, EPIC_SCAN_WARNING, epicScanWarning, epicScan, checkpointPlans, closesLine, schemaChangeLine, schemaDiffMismatch, docId, migrateBrief, labelNames, isEpicIssue, kindOf, mapBlocks, startCommand, safeLink, statusWord, parseTracker, checkEpicTracker, slugOf, SHIP_STEPS, NO_LANE_SECTION, SHIPPING_SHAPE_RULE, readShipping, fileText };
})();
