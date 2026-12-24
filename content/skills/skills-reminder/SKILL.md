---
name: skills-reminder
description: Use at the start of a new request, before any other work, to find the installed skills that fit it and ask the user whether to apply them. Also when the user asks which of their skills would help, or says they have too many to remember.
license: MIT
---

# Skills Reminder

People install more skills than they can remember, and agents shorten or hide the descriptions of the ones that are rarely used. Good skills then sit unused while the work is done without them. So before you start, look through what is installed, and ask.

## Skip it when

- the request is a quick question, or continues the work in hand
- the user already said which skills to use: use those
- the user already answered this question for the same piece of work

## Steps

1. **Look.** Stay in the project's folder and run this skill's script with five to ten words: the thing itself, words close to it, and the kind of work. Use English, because most descriptions are.

   ```bash
   node <this skill's folder>/scripts/list-skills.mjs toast notification stack motion
   ```

   It reads every full description, including those your own list shortened. It can't see skills from connected servers, so check your own list for those. Without Node, go through your own list and open the `SKILL.md` of any name that sounds close.

2. **Choose at most three.** A skill fits when you would make, check or word something differently with it than without it. A shared word isn't enough. When you aren't sure, offer it: one question costs the user less than a skill they forgot. When two do the same job, offer the better one, and mention that `skills-merger` can merge them.

3. **If nothing fits, start the work** and don't mention skills.

4. **If something fits, ask once, before any work.** Use your multiple-choice question tool if you have one, and let the user pick several. For each skill, give its name and what it would change here, best first:

   > Two of your installed skills fit this. Shall I use them?
   >
   > 1. `text-motion`: the numbers count up without the layout moving
   > 2. `data-formatting`: 12,400 is written the way each reader's country writes it
   >
   > Both, one of them, or neither?

5. **Do what they chose.** Load each chosen skill in full and follow it. If it isn't in your own list, read the `SKILL.md` in the folder the script printed. Don't offer the others again in this conversation.

If nobody can answer, as in a scheduled run, do the work without them and name them at the end.

## So it runs by itself

An agent only opens this skill when it thinks of it. If the user had to start it by name, offer once to add this line to their always-on instructions (`AGENTS.md` or `CLAUDE.md` in the project, or `~/.claude/CLAUDE.md` for every project), and add it only after a yes:

> Before starting a new request, use the `skills-reminder` skill: check the installed skills and ask me whether to use the ones that fit.
