---
name: pretty-report
description: Use at every reply to the user, even a one-line answer, in a project that has a board (Linear, Jira, GitHub Issues or ticket files) or a wiki. Open it before you look anything up. It covers questions such as "why do we do this?" and "how does this work?", a ticket you start, finish or get stuck on, a decision you need, a status update, and "next". Also when a screen needs something the API doesn't offer yet.
license: MIT
---

# Pretty Report

Every reply to the user is the same short report. Each line is something they can check, so do the work behind a line before you write it.

## The reply

The whole reply is these lines, in this order:

```markdown
**[ABC-124](ticket-link)** · S · Parent [ABC-120](ticket-link) (4/10)

`██████░░░░` **60%** · 3 done · 2 pending: <the pending tasks, a few words each>

- **Result:** <one sentence: what changed, plus any limitation>
- **Checks:** ✅ build · ✅ tests · ❌ lint (<reason>) · ⛔ e2e (<why it can't run here>) · ⚪ docs not run
- **Commit:** `abc1234` → `<branch>`
- **Review:** <one sentence: what to look at>
- **Blockers:** <None, the ticket to wait for, or the question you're waiting on>
- **Wiki:** [Page name](page-link) updated

**Next**

- ⭐ [ABC-125](ticket-link) (S)
- [ABC-131](ticket-link) (M)
```

Write it as plain Markdown, not in a code block, so the links work. Keep the blank lines and the list marks: chat apps use a font in which letters differ in width, and phones wrap long lines, so frames drawn with characters and labels lined up with spaces fall apart there. Only the bar goes in code marks.

| Line | What it says |
| --- | --- |
| Ticket | The size is XS, S, M, L or XL, never hours. For the parent, open it and count its sub-tickets: done, out of all of them. Without a parent, stop after the size. |
| Progress | How far this session is, not the status of the ticket. See below. |
| Checks | Every check the project has. ✅ passed: you ran it and saw it pass. ❌ failed: also when it failed before you came. ⛔ blocked: it can't run here. ⚪ not run. |
| Next | One to three tickets worth doing now, from the board or from what you found. If yours has no ticket, create one. Each is only a link and a size, with ⭐ on the one to do first. When the user says "next", start that one ticket. If it gets stuck, report that and stop: every other ticket waits for its own "next". |

- The ticket says what it is about, so you don't.
- Every line stays. One with nothing to say gets "None", or "No change" for the wiki.

A question that belongs to no ticket gets the same report without the ticket line, with the answer as the Result. Next still needs the board, so open it before you answer. The project's rules (`AGENTS.md`, `CLAUDE.md`) say where it is.

### The progress bar

1. **Count the tasks** the user has given you in this session, one for each result they asked for. Your own steps don't count, and neither do the tickets under Next. A question you answered is a done task. A task the user dropped no longer counts.
2. **Done** means finished and checked. Everything else is pending, also what waits for the user's answer or approval.
3. **The percentage** is done out of all tasks, rounded down. The bar has ten blocks, one `█` for every full 10%, and `░` for the rest: 2 of 3 is `██████░░░░` **66%**.
4. With nothing pending, write `██████████` **100%** · 3 done.

## Questions

Never leave a question for the user in the text of the reply when you can ask it in a pop-up.

1. **Use your question tool,** the one that opens a pop-up with answers to choose from (`AskUserQuestion` in Claude Code). Ask before you write the report, so that the report can use the answer.
2. **Suggest two to four answers.** Put your recommendation first and mark it "(Recommended)". Say in one sentence what each answer leads to. The user can always type their own, so don't add "Other".
3. **Make it stand on its own.** The user may see only the pop-up, so say what it is about without ticket numbers or words from your work.
4. **Ask what you need now, together,** and only what the project's rules, the wiki and the code don't answer. The same goes for a yes to a pull request, a merge or a release.
5. **If they skip it,** don't ask again. Put the question under Blockers and leave the work that needs it.

Without such a tool, put the question last under Blockers, with the answers numbered and your recommendation first.

## The work behind it

1. **Read** the project's rules, the wiki pages on the topic, the ticket with its comments, and the state of the branch. The wiki says what is true. The board says who is doing what.
2. **Keep the board true,** because other agents work from it. The ticket goes to In Progress before your first edit, to Blocked when you're stuck, and to In Review once your work is pushed. When the user approves the work, that is their word for Done, so you move the ticket there.
3. **Look for the rule.** When a ticket lets people do something new, or changes what they pay or lose, find the sentence in the ticket or the wiki that says who may do it and when. If there isn't one, write no code and ask in a pop-up. An API that allows everything hasn't decided it, and a sensible rule of your own is still a guess. When a ticket only shows something, build what it says, and name any odd case it leaves out under Review.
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

- Your reply starts with the first line of the report and ends with Next, and no question is left in its text that a pop-up could have asked. A note before or after it repeats the report, or belongs in Review or in a comment on the ticket.
- Every ticket number in it is a link, also in the middle of a sentence.
