---
name: skills-merger
description: Use when the user wants to see, sort or tidy up their installed skills, asks for a skills panel, or says that two skills do the same job. Also when merging skills into one, undoing a merge, or when an update brings back a skill that was merged before.
license: MIT
---

# Skills Merger

Shows every installed skill on one page, grouped by type, and turns skills that do the same job into one. The old names keep working, because each of them leads to the merged skill.

The scripts are in this skill's `scripts` folder and need Node 20 or later. Run them from the project's folder, so the project's own skills are included. Keep your working files in a temporary folder.

## Show the panel

1. **List the skills.** The first command prints all of them, the second the pairs that may do the same job:

   ```bash
   node <this skill's folder>/scripts/list-skills.mjs
   node <this skill's folder>/scripts/list-skills.mjs --overlaps
   ```

2. **Write `plan.json`:** a type for every skill, and the merges you suggest.

   ```json
   {
     "types": [
       { "name": "Motion and feedback", "skills": ["animate", "toast-stack", "ask-sonner"] },
       { "name": "Mobile apps", "skills": ["expo:*"] }
     ],
     "merges": [
       {
         "name": "toast",
         "skills": ["toast-stack", "ask-sonner"],
         "why": "Both answer \"add a toast\": one builds the stack by hand, the other uses Sonner."
       }
     ]
   }
   ```

   Use five to twelve types, named after what the user would look for. `expo:*` takes a whole plugin. Suggest a merge only when one request would call for both skills, and open both `SKILL.md` files before you do. Start with the skills in the project and in the user's own folder, because those can be merged completely.

3. **Build the page**, and correct what it prints after "Check the plan":

   ```bash
   node <this skill's folder>/scripts/panel.mjs <temporary folder>/plan.json --out <temporary folder>/skills-panel.html
   ```

4. **Show it to the user** the way your app shows a page, or give them its path. It describes their computer, so don't put it online unless they ask. In your message, name the merges you suggest and what needs a look. A page can't change files, so its buttons copy a request for the user to paste to you.

## Merge skills

1. **Read every file** of each skill. Then use [references/merging.md](references/merging.md) to decide whether they belong together, and tell the user if they don't.
2. **Write the merged skill** in the temporary folder, as that guide describes. Give it a name of its own: updates replace the original skills, and would wipe a merge that was saved under an old name.
3. **Show your plan and wait for a yes.** Nothing in a skills folder changes before that. For example:

   > `toast` can replace `toast-stack` and `ask-sonner`. For one toast, an agent then reads 2,700 words instead of 5,000.
   >
   > - **Kept:** the stack and its timing, the screen reader rules, all Sonner recipes
   > - **Dropped:** two introductions, a second table of timings
   > - **Your call:** toasts stay for 4 seconds in one and 5 in the other. I'd use 5.
   > - **Changes:** adds `toast`, and turns the two old skills into pointers to it. One command undoes it.
   >
   > Shall I install `toast` and point the two old skills to it?

4. **Install it and point the old names to it:**

   ```bash
   node <this skill's folder>/scripts/redirect.mjs toast --from toast-stack,ask-sonner --draft <temporary folder>/toast
   ```

   Skills from a plugin or from claude.ai can't hold a pointer. For those, it puts the merged skill in `~/.claude/skills` and prints a line for the user's always-on instructions, which you add after a yes. In a cloud session, add `--in project`, because the home folder there is cleared when the session ends.

5. **Try it.** For each old skill, take a request it was made for and check that the merged skill leads to the same result. Then tell the user that the old names still work, and how to undo the merge.

## Later

- **Undo:** `redirect.mjs toast --undo` puts the originals back. Take the line out of the always-on instructions if you added one, and ask before you delete the merged skill.
- **An update brought an original back:** the panel lists it under "Needs a look". The update replaced the whole folder, so look for the old text in the Git history, or compare the new version with the merged skill. Add what is new to the merged skill, and run `redirect.mjs toast --from toast-stack` to point the old name there again.
