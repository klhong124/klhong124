---
name: ticket-to-review
description: Use when picking up a ticket, issue or feature request in a project that has a board (Linear, Jira, GitHub Issues or ticket files) or a wiki, when asked to do the "next" one, when a screen needs something the API doesn't offer yet, and when handing work over for review or to another session.
license: MIT
---

# Ticket to Review

The wiki says what is true. The board says what is being worked on, and by whom. The chat is gone when the session ends, so whatever the next person needs goes in one of those two.

The project's `AGENTS.md`, `CLAUDE.md` or README says where they are. The project's own rules win wherever they differ from this page.

## 1. Read

- The project's rules, the wiki pages this ticket touches, and the decisions in force.
- The ticket: status, comments, parent and links. If the request has no ticket, search the board for one before you create it.
- The branch: fetch, and start from a clean and current copy. Leave other people's changes alone.

If someone else has claimed the ticket, don't start. You can take over a claim that is over a day old with no commits or comments, once you've commented that you are.

## 2. Claim it

Before your first edit, move the ticket to In Progress and comment `Picked up by <your agent name>`. Others choose from the same board.

## 3. Plan

1. Read the code this touches, and plan the smallest change that meets the ticket.
2. **Ask about the product, don't guess.** When neither the ticket nor the wiki says what people should see, pay or be allowed to do, ask the owner one question at a time, as multiple choice with your recommendation first. Engineering details are yours to settle.
3. **Check the contract.** If the change needs a field, endpoint, permission or column that the deployed API or schema doesn't have, stop here and follow [references/backend-first.md](references/backend-first.md). Write no client code for it yet, not even behind a check for a missing value: you would be guessing its name.

## 4. Build and check

1. Follow the conventions of the files you're in, and change nothing unrelated.
2. Where the project has tests, add one that fails without your change.
3. Run every check the project has: build, tests, lint, types.
4. Read your own diff for anything left over, unrelated or riskier than the ticket.

## 5. Save it

1. **Wiki:** each decision goes in the page that owns the topic, as one dated line with the reason. A temporary compromise is a decision too. Create the page if there is none.
2. **Git:** commit with the ticket's id and what changed, then push to the current branch. If that branch goes live to real users and the project's rules don't cover it, ask first. Don't open a pull request, merge, force-push or skip a hook unless the owner asks for it.
- **PR descriptions (when opening a pull request):** include a concise **Summary** (what changed and why), **What Changed** bullets, a **Visual Preview** section with embedded screenshots directly in the PR body (e.g. a `| Desktop | Mobile |` or `| Before | After |` table covering every major UI/page change so the reviewer can see the result without opening external links; for backend-only PRs, show a brief API/check summary), and **How to Test** with the exact checks passed.
3. **Board:** comment the commit, how you checked it and what you didn't check. Then move the ticket to In Review. If the board has no such column, leave it In Progress and say in the comment that it's ready. The owner moves it to Done, never you.

More work turned up? Open a ticket for it and link it. Don't make this change bigger.

## 6. Report

Read [references/report.md](references/report.md) and end with exactly that report.

If the work stops halfway or goes to someone else, also leave the note in [references/handoff.md](references/handoff.md) on the ticket.

When the owner says "next", start the ⭐ ticket from your last report.
