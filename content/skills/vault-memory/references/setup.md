# Set up a vault

## Before you start

Ask the owner two things:

1. **Where?** A new folder in its own private Git repository (recommended), or notes they already have.
2. **What should the assistant know from day one?** What to call them, time zone, languages, how they like replies. Write down only what they tell you.

## A new vault

1. Copy everything in [assets/vault](../assets/vault) into the new folder: `AGENTS.md` (the rules), `Home.md` (the map), `Profile.md`, `Inbox.md` and `Templates/`. The other folders appear when their first note does.
2. Fill in `Profile.md` with their answers, and replace `{{date:YYYY-MM-DD}}` with today's date. Leave what they didn't answer empty.
3. Add a `.gitignore`:

   ```gitignore
   .DS_Store
   .obsidian/workspace*.json
   .trash/
   ```

4. Run `git init -b main` and commit.
5. If they want a copy online, the repository must be private. Check that it is before the first push.

## Notes they already have

1. Keep their folders and names. Copy only `AGENTS.md`, and change its folder table to match what's there.
2. Look for passwords, keys and government ID numbers in the notes before anything is pushed. Tell the owner which notes and what kind, never the values, and agree what to do.
3. Add a `Home.md`, a profile or templates only where they have nothing like it.

## So it's always on

- Most coding agents read `AGENTS.md` at the start of every session in that folder. Claude Code does too, unless there is also a `CLAUDE.md`: then add the line `@AGENTS.md` to that file.
- To reach the vault from other projects, offer to add this to the owner's global instructions (for Claude Code, `~/.claude/CLAUDE.md`), and wait for a yes: "My notes are in `<path>`. Use the `vault-memory` skill to look things up there and to save what matters."

## Obsidian, if they use it

Open the folder as a vault. Under Settings, Core plugins, turn on Templates and set its folder to `Templates`. Obsidian fills in `{{date:…}}` itself. When you create a note from a template, write the date in yourself.

## Check

In a new session in the folder:

- "What do you know about me?" is answered from `Profile.md`, and it says what it doesn't know.
- "I prefer short replies" ends up in `Profile.md`, committed.
