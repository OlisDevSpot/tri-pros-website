Merge with: <Squash | Merge commit>
<!-- /ship-lane (#374) writes this line and the next; until it lands, the lane's agent does. Squash: a plain lane, a hotfix, or a plan PR into its epic branch. Merge commit: a checkpoint PR (epic branch into main), or a plan PR into main whose commits its epic branch already carries. docs/agents/shipping.md (PR). -->
Schema change: <yes | no>
<!-- From the issue's Touches Schema field (a checkpoint PR: yes when any of its plans is Yes), checked against the PR's schema and migration changes. yes: Oliver runs the prod schema step before merging; agents never do. -->

## Summary
What this PR does and why (2-3 sentences).

Closes #<issue-number>
<!-- Closes on a PR into main that finishes the issue, one keyword per issue (Closes #1, closes #2). Refs on a plan PR into its epic branch, and on a lane that keeps going. -->

## Changes
-

## Preview
> Vercel auto-deploys a preview for every PR. Check the deployment status below or look for the bot comment with the URL.

📱 **Test on mobile** — open the preview URL on your phone to QA responsive behavior.

## Self-Review
- [ ] Lint passes (`pnpm lint`)
- [ ] Type-check passes (`pnpm tsc`)
- [ ] Coding conventions followed (one component per file, named exports, etc.)
- [ ] Vercel preview deployment works
- **Concerns / trade-offs:**
- **Areas needing human attention:**

## Review flows
The lane's board page: <link to the lane page>. The flows live there, run on the preview with screenshots; this PR holds no copy.
