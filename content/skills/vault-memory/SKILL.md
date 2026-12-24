---
name: vault-memory
description: Use when a folder of Markdown notes, such as an Obsidian vault, is the assistant's long-term memory. Applies at the start of a session in that folder, when asked to remember, save, note down, correct or forget something, when asked what was said or decided before, and when setting up a vault like that.
license: MIT
---

# Vault Memory

The notes are the memory. The chat is only how you talk, and the next session won't have it. Whatever the owner will need again goes into a note they can read, correct and delete.

The vault's own rules (`AGENTS.md`, `CLAUDE.md` or a policy note) win wherever they differ from this page. No vault yet? Follow [references/setup.md](references/setup.md).

## Start

1. Read the vault's rules, then `Home.md` or whichever note is its map, then the owner's profile.
2. Open only the notes this request needs. Search by title and by topic before you say something isn't there.
3. When the answer isn't in the notes, say so. Don't fill the gap with a guess, least of all about the owner.

## What to save

Save these as soon as they come up, without being asked:

- decisions, each with its reason
- commitments, deadlines and next actions
- goals and preferences, including how the owner likes you to work
- corrections to something in the notes
- steps and lessons that will be used again

Leave out the conversation itself, ideas that were dropped, and small talk.

## Where it goes

Use the folders the vault already has.

| It's about | Put it in |
|---|---|
| Work with an end | the project's note |
| Something ongoing, such as money, health or the home | the area's note |
| A person, or what you and they owe each other | that person's note |
| The owner, or how they like things done | the profile |
| A meeting | a dated meeting note |
| Something worth knowing again | a knowledge note |
| A maybe, or no obvious home | the inbox |

## Save it

1. **Change the note that already owns the topic.** Only when there is none, start one from the vault's templates (or [assets/vault/Templates](assets/vault/Templates)) and link it from a related note with `[[Note name]]`.
2. **Write the outcome, not the talk:** one or two lines, dated, with the reason. `2026-12-24: Moved the launch to 17 March, because the photos are late.` Then fix every line in the notes that this makes out of date, and the note's `updated` date.
3. **Mark what isn't certain** with "(unverified)".
4. **Commit and push.** Commit only the notes you changed, with a message that says what is remembered: `memory: launch moved to 17 March`. If the vault has a remote, push to the branch it's on. No pull request, no force push, no skipped hooks. A note that isn't committed is lost when the session's machine goes away.

### When it doesn't match a note

- **The owner decided or corrected it** ("we moved it to the 17th"): update the note, and keep the old value in the dated line.
- **It just doesn't match, and nobody said it changed** (the note says Sam works at Northlight, the message mentions "Sam's studio, Brightside"): leave the note as it is and ask which is right. Save everything else.

### Never in a note

Passwords, PINs, API keys, tokens, cookies, recovery codes, answers to security questions, and government ID numbers (passport, driving licence, national insurance or social security, tax, visa). Notes are synced and shared, and Git keeps every old version, so deleting the line later doesn't remove it. That holds when the owner asks you to keep it handy.

Instead:

1. Write where it lives: `Hosting login: password manager → Hosting`.
2. Tell the owner what kind of secret they pasted, without repeating it in your reply, the commit message or a command. Ask them to save it in their password manager.
3. For a password, key, token or code, suggest changing it, because the chat has a copy.

Found one already in a note? Replace it with the pointer, and say it's still in the Git history, so it has to be changed.

### When asked to forget something

Delete it from every note, and say that older versions stay in the Git history. Don't bring it back from an old chat.

## Acting outside the vault

Reading, drafting and saving notes need no permission. Sending a message, changing a calendar, paying, submitting a form, sharing personal details or promising something on the owner's behalf always do, even when they asked for it: show exactly what will be sent or done, and wait for a yes. [references/permissions.md](references/permissions.md) has the levels, and how to enforce them with more than a prompt.

## Reply

1. The answer or the outcome.
2. What you saved, in one line: "Saved to Website relaunch and Profile."
3. What you need from the owner, one question at a time.
