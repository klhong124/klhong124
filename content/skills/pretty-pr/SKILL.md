---
name: pretty-pr
description: Use when opening a pull request, updating a pull request description, or handing finished work over for review. Also when a pull request body is only a title, a file list, a ticket link, or a preview URL.
license: MIT
---

# Pretty PR

Every pull request an agent opens is visual, scannable and self-contained. The reviewer can see what changed, and whether the checks passed, without leaving the page.

The project's own rules (`AGENTS.md`, `CLAUDE.md` or a pull request template) win wherever they differ from this page. Keep any extra sections they require. Don't drop the four sections below.

## When to use it

Use this skill whenever you open a pull request, or rewrite a body that is thin, outdated, or only a link. Use it for UI work, backend work, and mixed work.

Don't open a pull request unless the owner asked for one, or the project's rules say to. When you do open one, the body follows this page.

## The body

The whole body is these four sections, in this order. Write them as plain Markdown so the headings, lists, tables and images render.

```markdown
## Summary

<One or two sentences: the goal, and the outcome.>

## What Changed

- <one key change>
- <another key change>

## Visual Preview

<screenshot table, highlight clips, or a contract summary>

## How to Test

- `<command>` — passed
- `<command>` — failed: <what you saw>
```

### 1. Summary

One or two sentences. Say the goal and the outcome. Leave out the file list, the ticket history, and how you spent the session.

### 2. What Changed

A short bullet list of the key changes. One idea per bullet. Name the user-facing result, the endpoint, or the contract, not every file you touched.

### 3. Visual Preview

The reviewer should see the result on this page.

**UI or page changes.** Embed the screenshots in the body, in a Markdown table. Use `| Desktop | Mobile |` when the layout changes with width. Use `| Before | After |` when the same view changed. Cover every major screen the pull request touches. Give each image alt text that says what it shows.

```markdown
| Desktop | Mobile |
| --- | --- |
| ![Desktop: filtered list](desktop.png) | ![Mobile: filter drawer](mobile.png) |
```

When motion or interaction is the point, add a short highlight clip under the table: one sentence, then the clip. Keep clips few and short.

**Backend-only changes.** Replace the screenshot table with a brief API, schema or contract summary. A small table of method, path and change is enough. Add a request or response example when the shape is the change.

**Mixed changes.** Keep the screenshot table, and add the contract summary under it.

Don't send the reviewer to an external preview, a ticket, or a chat log as a substitute for this section. A live URL may sit under the table. It doesn't replace the images.

### 4. How to Test

List the exact commands you ran: lint, typecheck, unit tests, end-to-end tests, build, whichever the project has. Next to each, write the result you saw.

- ✅ only for a check you ran and watched pass
- ❌ for a check that failed, including one that already failed before you started
- ⛔ when the check cannot run here, with the reason
- ⚪ when you didn't run it

Never invent a pass. If you didn't run a check, say so. If a screenshot or a clip is missing, say that here as well.

## Screenshots and clips

1. Run the changed app. Capture the real UI, not a mock-up, unless the owner asked for a stand-in and it's labelled as one.
2. Capture desktop and mobile for layout work. Capture before and after when you changed an existing screen.
3. Crop to the changed surface. Leave out unrelated browser chrome, other people's data, secrets, tokens and private URLs.
4. Embed the files in the pull request body. On GitHub, attach them so they become images in the body. Relative paths work only when the files are in the repository and the host renders them.
5. Recapture after a later commit that changes the UI. An old screenshot is a wrong screenshot.

If you can't capture the UI, write that in Visual Preview and say why. Don't paste a placeholder image, and don't claim a preview you didn't take.

## Check

Before you submit the body:

- The four sections are present, in order, and the Summary is one or two sentences.
- A UI change has embedded screenshots in a table. A backend-only change has a contract summary. Neither is only a link.
- How to Test lists real commands and real results.
- The body contains no secrets, tokens, or private host names.
