---
name: holiday-mode
description: Use when activating holiday mode, leaving an agent to keep auditing and improving a project while you are away, or starting a long unattended maintenance run.
license: MIT
---

# Holiday Mode

You are away. The work keeps going: audit the project, fix what is safe, and write everything down. When you return, the branch and the report are ready to review.

The project's own rules (`AGENTS.md`, `CLAUDE.md` or the README) win wherever they differ from this page, except the hard guardrails below.

## Before starting

1. Read `git status`. If there is uncommitted work that isn't yours, leave it. Don't stash, reset or commit it. Write why you stopped in the report, and wait.
2. Create and switch to `holiday-mode/YYYY-MM-DD`, using today's date. If that branch already exists, switch to it and resume. Never commit to `main` or any other branch that goes live.
3. Open `HOLIDAY-REPORT.md` on that branch, or start it. After every pass, write findings, fixes and open questions there, so the work survives a compacted context or a new session. Commit the report with the work.
4. Note the checks the project has: tests, types, lint, build.

## The loop

Work at the highest effort you have. Keep going through these seven passes in order, and dig into the code rather than skimming. [references/passes.md](references/passes.md) is the checklist for each one.

1. **Improvements and architecture.** Dead code, duplication, slow paths, bundle and query hotspots, maintainability, and how easy the project is to work on.
2. **Security check.** Auth and authorisation gaps, injection, XSS and SSRF, exposed secrets, dependency vulnerabilities, CORS and headers, insecure defaults.
3. **Code review.** Type safety, unhandled errors, race conditions, state bugs, brittle logic, naming and clarity.
4. **Compact info and docs hygiene.** Trim bloated READMEs, wikis, comments and agent notes. Remove stale information. Make the docs match the code.
5. **Test user flows.** Critical journeys end to end, broken states, loading, empty and error states, responsive and mobile behaviour, and accessibility.
6. **Edge cases.** Boundary values, null, empty and Unicode input, timeouts, retries, concurrency, offline and partial failures, timezone and locale traps.
7. **Laws and compliance check.** Privacy and data handling, cookie and consent notices, retention and deletion, terms and refund disclosures, WCAG basics, third-party licences. Flag these for a person or for legal review. This is not legal advice, and you don't rewrite legal copy.

After each pass, update the report, then drop working notes you no longer need. When a pass is done, start the next. After pass 7, start again from pass 1. Stop only when the session is ending, or a full cycle finds nothing new.

A question that would normally pause the work goes under **Needs your call**. Then continue.

## What to fix

Fix on `holiday-mode/YYYY-MM-DD` only when the change is unambiguous and low-risk: a clear bug, dead code, a lint or type error, a missing edge-case test, obvious security hardening that doesn't change behaviour, a stale doc or a typo. Run the project's checks before each commit. One logical fix, one commit.

Leave these for a person: product behaviour, API or schema contracts, a major dependency bump, a redesign of auth or billing, legal or privacy copy, a destructive migration. Write them in the report. Don't guess.

## Never while away

- Don't merge to `main`, force-push, or deploy to production.
- Don't send email, messages or webhooks.
- Don't touch production databases, billing, credentials or secrets.
- Don't stop early to ask a routine question.

## When you get back

Push the holiday branch so the work isn't lost with the session. Don't open a pull request unless the owner asked for one.

End with the report, also saved in `HOLIDAY-REPORT.md`:

1. **Executive summary.** Passes completed, branch name, commits, checks run.
2. **Findings** by priority: Critical, High, Medium, Quick wins.
3. **Fixed on the branch**, each with its commit hash and how it was checked.
4. **Waiting**, including anything under Needs your call, and anything that needs legal review.
