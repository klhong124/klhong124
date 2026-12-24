#!/usr/bin/env node
// Installs a merged skill next to the skills it came from, and turns those into pointers to it.
//
//   node redirect.mjs toast --from toast-stack,ask-sonner --draft /tmp/toast   install `toast` and point both at it
//   node redirect.mjs toast --from toast-stack                                 point one again, after an update brought it back
//   node redirect.mjs toast --undo                                             put the originals back
//
// Add --dry-run to see what would change. Run it from the project's folder.
// Nothing is deleted: an original keeps all its files, and its SKILL.md is kept as SKILL.before-merge.md.
// Skills from plugins and from claude.ai are replaced by their own updates, so for those it prints a line for your always-on instructions.
// Their merged skill goes in ~/.claude/skills, or in this project with --in project.
import { cpSync, existsSync, readFileSync, realpathSync, renameSync, symlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import { find, listSkills, readFrontmatter } from "./list-skills.mjs";

const BACKUP = "SKILL.before-merge.md";
const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const list = (text) => (text ?? "").split(",").map((part) => part.trim()).filter(Boolean);
const dryRun = args.includes("--dry-run");
const target = args[0]?.startsWith("--") ? undefined : args[0];
const show = (path) => (path.startsWith(homedir()) ? `~${path.slice(homedir().length)}` : relative(process.cwd(), path) || ".");
const stop = (message) => {
  console.error(`${message}\nNothing was changed.`);
  process.exit(1);
};
const change = (message, action) => {
  console.log(`${dryRun ? "Would: " : ""}${message}`);
  if (!dryRun) action();
};
const metadata = (folder) => readFrontmatter(readFileSync(join(folder, "SKILL.md"), "utf8")).metadata ?? {};

if (!target) stop("Say which merged skill: node redirect.mjs <name> --from <skill,skill> [--draft <folder>], or --undo.");
const skills = listSkills();
const places = (skill) => [skill, ...skill.copies];
const named = (name) => find(skills, name);

if (args.includes("--undo")) {
  const pointers = skills.flatMap(places).filter((place) => place.editable && metadata(place.path)["merged-into"] === target);
  const byLine = skills.filter((skill) => !skill.editable && skill.mergedInto === target);
  if (pointers.length + byLine.length === 0) stop(`No installed skill leads to ${target}.`);
  const lost = pointers.filter((place) => !existsSync(join(place.path, BACKUP)));
  if (lost.length > 0) stop(`${lost.map((place) => show(place.path)).join(", ")} has no ${BACKUP}. Install that skill again instead.`);
  for (const { path } of pointers) change(`put back ${show(path)}`, () => renameSync(join(path, BACKUP), join(path, "SKILL.md")));
  if (byLine.length > 0) console.log(`Take the line about ${byLine.map((skill) => skill.id).join(", ")} out of the always-on instructions.`);
  const left = named(target).flatMap(places).flatMap((place) => place.folders.map(show));
  if (left.length > 0) console.log(`${target} is still installed: ${left.join(", ")}. Ask before deleting it.`);
  process.exit(0);
}

const from = list(option("--from"));
if (from.length === 0) stop("Say which skills were merged: --from toast-stack,ask-sonner");
const missing = from.filter((name) => named(name).length === 0);
if (missing.length > 0) stop(`Not installed: ${missing.join(", ")}. Names are as list-skills.mjs prints them.`);
const unclear = from.filter((name) => named(name).length > 1);
if (unclear.length > 0) stop(unclear.map((name) => `${name} could be ${named(name).map((skill) => skill.id).join(" or ")}. Use the full name.`).join("\n"));
if (from.includes(target)) stop("The merged skill needs a name of its own, so the old names can point to it.");

const originals = from.flatMap((name) => named(name).flatMap((skill) => places(skill).map((place) => ({ ...place, id: skill.id, name: skill.name }))));
const inside = option("--in") ?? "personal";
if (!["project", "personal"].includes(inside)) stop("--in is project or personal.");
const editable = originals.filter((place) => place.editable);
const fixed = originals.filter((place) => !place.editable);
const pointed = editable.filter((place) => metadata(place.path)["merged-into"]);
const waiting = editable.filter((place) => !pointed.includes(place));
const elsewhere = pointed.filter((place) => metadata(place.path)["merged-into"] !== target);
if (elsewhere.length > 0) stop(`${elsewhere.map((place) => place.name).join(", ")} already points to another skill. Undo that merge first.`);

// ---------- 1. the merged skill ----------

const draft = option("--draft") && resolve(option("--draft"));
if (draft) {
  if (!existsSync(join(draft, "SKILL.md"))) stop(`There is no SKILL.md in ${draft}.`);
  if (named(target).length > 0) stop(`${target} is already installed. Edit it there, and leave out --draft.`);
  const source = readFileSync(join(draft, "SKILL.md"), "utf8");
  const data = readFrontmatter(source);
  const sources = list(data.metadata?.["merged-from"]);
  const problems = [
    !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(target) && "the name may only have lowercase letters, digits and single hyphens",
    data.name !== target && `its name is "${data.name}", not "${target}"`,
    !data.description && "it has no description",
    data.description?.length > 1024 && `its description is ${data.description.length} characters; the limit is 1,024`,
    from.some((name) => !sources.includes(name)) && `its metadata needs merged-from: "${from.join(", ")}"`,
    // Links in code examples don't count.
    ...[...source.replace(/```[^]*?```|`[^`\n]*`/g, "").matchAll(/\]\((?!https?:|#|mailto:)([^)\s#]+)[^)]*\)/g)]
      .map(([, link]) => decodeURI(link))
      .filter((link) => !existsSync(join(draft, link)))
      .map((link) => `it links to ${link}, which isn't in the folder`),
  ].filter(Boolean);
  if (problems.length > 0) stop(`The draft isn't ready: ${problems.join("; ")}.`);
  // The project and the user's own folder each get a copy, because a pointer must find the merged skill where it is.
  for (const where of ["project", "personal"]) {
    const here = editable.filter((place) => place.where === where);
    if (here.length === 0 && !(fixed.length > 0 && where === inside)) continue;
    const home = here.length > 0 ? dirname(here[0].path) : join(where === "project" ? process.cwd() : homedir(), ".claude", "skills");
    const installed = join(home, target);
    change(`install ${show(installed)}`, () => cpSync(draft, installed, { recursive: true, errorOnExist: true, force: false }));
    for (const folder of new Set(here.flatMap((place) => place.folders.map((path) => dirname(path))))) {
      if (realpathSync(folder) === realpathSync(home)) continue;
      const link = join(folder, target);
      change(`link ${show(link)}`, () => {
        try {
          symlinkSync(relative(realpathSync(folder), installed), link, "dir");
        } catch {
          cpSync(draft, link, { recursive: true }); // Windows without the right to make links
        }
      });
    }
  }
} else if (named(target).length === 0) stop(`${target} isn't installed. Pass the folder you wrote it in with --draft.`);

// ---------- 2. the pointers ----------

const today = new Date().toISOString().slice(0, 10);
for (const { path, name } of waiting) {
  change(`point ${show(path)} to ${target}`, () => {
    const file = join(path, "SKILL.md");
    const byHand = /^disable-model-invocation:\s*true\s*$/m.test(readFileSync(file, "utf8")) ? "disable-model-invocation: true\n" : "";
    renameSync(file, join(path, BACKUP));
    writeFileSync(
      file,
      `---
name: ${name}
description: Merged into ${target}. Use the ${target} skill instead of this one.
${byHand}metadata:
  merged-into: ${target}
---

This skill was merged into \`${target}\` on ${today}. Load the \`${target}\` skill, or read [its SKILL.md](../${target}/SKILL.md), and follow that for the whole request.

${BACKUP} next to this file is the old text. It is only kept to undo the merge, so don't follow it.
`,
    );
  });
}
if (pointed.length > 0) console.log(`Already pointing to ${target}: ${pointed.map((place) => show(place.path)).join(", ")}`);
if (fixed.length > 0) {
  for (const place of fixed) {
    const why = { plugin: "a plugin", account: "the claude.ai account" }[place.where] ?? show(place.path);
    console.log(`Can't put a pointer in ${place.id}, because ${why} would replace it.`);
  }
  console.log(`For ${fixed.length === 1 ? "that one" : "those"}, ask the user to add this line to their always-on instructions (${inside === "project" ? "AGENTS.md or CLAUDE.md in this project" : "~/.claude/CLAUDE.md"}):`);
  console.log(`  When a request or a skill list points to ${fixed.map((place) => `\`${place.id}\``).join(" or ")}, use the \`${target}\` skill instead: they were merged into it.`);
}
if (!dryRun && waiting.length > 0) console.log(`Undo with: node ${basename(process.argv[1])} ${target} --undo`);
