Merge with: <Squash | Merge commit>
<!-- The lane's agent writes this line and the next, until /ship-lane (#374) does. Squash: a plain lane, a hotfix, or a plan PR into its epic branch. Merge commit: a checkpoint PR (epic branch into main), or a plan PR into main whose commits its epic branch already carries. docs/agents/shipping.md (PR). -->
Schema change: <yes | no>
<!-- From the issue's Touches Schema field (a checkpoint PR: yes when any of its plans is Yes), checked against the PR's schema and migration changes. yes: Oliver runs the prod schema step before merging; agents never do. -->

## Summary
What this PR does and why (2-3 sentences).

<Closes | Refs> #<issue-number>
<!-- Closes on a PR into main that finishes the issue, one keyword per issue (Closes #1, closes #2). Refs on a plan PR into its epic branch, and on a lane that keeps going. A checkpoint PR: Closes for every plan it ships, plus Refs #<epic>. docs/agents/issue-tracker.md (Branches and PRs). -->

## Changes
-

## Preview
> Vercel deploys a preview for each push that changes a file the site is built from (`docs/agents/shipping.md`, Build). Check the deployment status below or look for the bot comment with the URL.

📱 **Test on mobile** — open the preview URL on your phone to QA responsive behavior.

## Self-Review
- [ ] The Verify list in `docs/agents/shipping.md` passes (`pnpm tsc`, `pnpm lint`, `pnpm theme:check`, the lane's check scripts, the smoke test on the preview)
- [ ] Coding conventions followed (one component per file, named exports, etc.)
- **Concerns / trade-offs:**
- **Areas needing human attention:**

## Review flows
The lane's board page: <link to the lane page>. The flows live there, run on the preview with screenshots; this PR holds no copy.
