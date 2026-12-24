---
name: pretty-report
description: Use at every reply to the user, even a one-line answer, in a project that has a board (Linear, Jira, GitHub Issues or ticket files) or a wiki. Open it before you look anything up. It covers questions such as "why do we do this?" and "how does this work?", a ticket you start, finish or get stuck on, a decision you need, a status update, and "next". Also when a screen needs something the API doesn't offer yet.
license: MIT
---

# Pretty Report

Every reply to the user is the same short report. Each line is something they can check, so do the work behind a line before you write it.

## The reply

The whole reply is these lines, in this order:

```
╭─ [ABC-124](ticket-link) · S · Parent [ABC-120](ticket-link) (4/10)
│
│  Status    ● In Review
│  Result    <one sentence: what changed, plus any limitation>
│  Checks    ✓ build · ✓ tests · ✗ lint (<reason>) · ▲ e2e blocked (<reason>) · ○ docs not run
│  Commit    `abc1234` → `<branch>`
│  Review    <one sentence: what to look at>
│  Blockers  <None, the ticket to wait for, or one question with your recommendation>
│  Wiki      [Page name](page-link) updated
│
├─ Next
╰─ ★ [ABC-125](ticket-link) (S) · [ABC-131](ticket-link) (M)
```

Write it as plain Markdown, not in a code block, so the links work. Use no bold. Pad each label so the values line up. Leave the right-hand side open, so a long line never breaks the columns. In a chat that supports Markdown, every ticket link stays clickable. In a plain terminal it reads as monospace text with aligned columns.

| Glyph | What it means |
| --- | --- |
| `✓` | passed: you ran it and saw it pass |
| `✗` | failed: also when it failed before you came |
| `▲` | blocked: it can't run here |
| `○` | not run |
| `●` | the current status |
| `★` | the ticket to do first, under Next |
| `→` | from the commit to the branch |

| Line | What it says |
| --- | --- |
| Ticket | The size is XS, S, M, L or XL, never hours. For the parent, open it and count its sub-tickets: done, out of all of them. Without a parent, stop after the size. |
| Status | What the board says now, after `●`. |
| Checks | Every check the project has. `✓` passed: you ran it and saw it pass. `✗` failed: also when it failed before you came. `▲` blocked: it can't run here. `○` not run. |
| Next | One to three tickets worth doing now, from the board or from what you found. If yours has no ticket, create one. Each is only a link and a size, with `★` on the one to do first. When the user says "next", start that one ticket. If it gets stuck, report that and stop: every other ticket waits for its own "next". |

- The ticket says what it is about, so you don't.
- Every line stays. One with nothing to say gets "None", or "No change" for the wiki.

A question that belongs to no ticket gets the same report without the ticket line. Next still needs the board, so open it before you answer. The project's rules (`AGENTS.md`, `CLAUDE.md`) say where it is.

```
╭─ Status    ● Answered
│  Result    <the answer, in one sentence>
│  Checks    None
│  Commit    None
│  Review    None
│  Blockers  None
│  Wiki      No change
│
├─ Next
╰─ ★ [ABC-125](ticket-link) (S)
```

## The work behind it

1. **Read** the project's rules, the wiki pages on the topic, the ticket with its comments, and the state of the branch. The wiki says what is true. The board says who is doing what.
2. **Keep the board true,** because other agents work from it. The ticket goes to In Progress before your first edit, to Blocked when you're stuck, and to In Review once your work is pushed. When the user approves the work, that is their word for Done, so you move the ticket there.
3. **Look for the rule.** When a ticket lets people do something new, or changes what they pay or lose, find the sentence in the ticket or the wiki that says who may do it and when. If there isn't one, write no code and ask. An API that allows everything hasn't decided it, and a sensible rule of your own is still a guess. When a ticket only shows something, build what it says, and name any odd case it leaves out under Review.
4. **Look for the data.** When the live API or schema lacks what you need, write no client code and follow the next section.
5. **Build** the smallest change that fits the ticket, in the style of the code around it. Run every check the project has, and read your own diff for anything the ticket didn't ask for.
6. **Commit and push** to the current branch. That's part of the job, so don't ask first. Do ask before you open a pull request, merge, force-push or change other people's work.
7. **Write down what was decided,** on the wiki page about its topic, with the date and the reason. That's what the user or the ticket settled, also when it's temporary. Your own proposal isn't a decision, so it stays on the ticket. Create the page if there is none.

## When the backend has to change first

The real fix belongs there, so don't work around it in the client: no guessed field name, no check for a missing value, no figure worked out from other data.

1. **Write the contract** in a backend ticket: the problem, why the client can't solve it, the field or endpoint with its type and an example, what comes back when there is no value, who may read and change it, what the client changes afterwards, and how to see that it's live.
2. **Link the two tickets**, say on yours why you stopped, and move yours to Blocked.
3. **If the backend is yours to change,** do that first and release it the way the project does. Start on the client once you've seen the change in the live schema. Merged isn't live.

A deadline or a demo isn't a request for a mock-up. Build a stand-in only when the user asks for one, and label it where people will see it.

## Before you send it

- Your reply starts with the first line of the report and ends with Next. A note before or after it repeats the report, or belongs in Review or in a comment on the ticket.
- Every ticket number in it is a link, also in the middle of a sentence.
