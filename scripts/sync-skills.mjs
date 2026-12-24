#!/usr/bin/env node
// Copies the skills from klhong124/skills into content/skills, which the /skills pages are built from.
//
//   npm run sync:skills                 from GitHub
//   npm run sync:skills -- ../skills    from what is committed in a clone on this computer, to look before you push
//
// The site changes only when someone runs this and deploys. Edit a skill in its own repository,
// never the copy here: every run replaces the whole folder.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const from = process.argv[2] ?? "https://github.com/klhong124/skills.git";
const target = fileURLToPath(new URL("../content/skills", import.meta.url));
const clone = mkdtempSync(path.join(tmpdir(), "sync-skills-"));
const git = (...args) => execFileSync("git", args, { cwd: clone, encoding: "utf8" }).trim();

try {
  git("clone", "--quiet", existsSync(from) ? path.resolve(from) : from, ".");
  const commit = git("rev-parse", "HEAD");

  // Order, taglines and credits come from the README's tables. The library's own tests keep their format.
  const readme = readFileSync(path.join(clone, "README.md"), "utf8");
  const skills = [...readme.matchAll(/^\| \[`([a-z0-9-]+)`\]\(skills\/\1\) \| ([^|]+) \|/gm)].map(([, name, tagline]) => ({
    name,
    tagline,
    updated: git("log", "-1", "--format=%cs", "--", `skills/${name}`),
  }));
  const recommended = [
    ...readme.matchAll(/^\| \[`([a-z0-9-]+)`\]\((https:\/\/github\.com\/[^)]+)\) \| \[([^\]]+)\]\(https:\/\/github\.com\/[^)]+\) \| ([^|]+) \|$/gm),
  ].map(([, name, url, author, summary]) => ({ name, author, summary, url }));

  // Stop before anything is replaced if a skill would be missing from the pages.
  const folders = readdirSync(path.join(clone, "skills")).sort();
  const listed = skills.map(({ name }) => name).sort();
  if (folders.join() !== listed.join()) {
    throw new Error(`skills/ has ${folders.join(", ")}, but the README lists ${listed.join(", ") || "none"}.`);
  }

  rmSync(target, { recursive: true, force: true });
  cpSync(path.join(clone, "skills"), target, { recursive: true });
  const about = "Written by `npm run sync:skills`. Edit the skills in klhong124/skills, not here.";
  writeFileSync(path.join(target, "index.json"), `${JSON.stringify({ about, commit, skills, recommended }, null, 2)}\n`);
  console.log(`Copied ${skills.length} skills and ${recommended.length} recommendations, at ${commit.slice(0, 7)}. Now run npm test and check the diff.`);
} finally {
  rmSync(clone, { recursive: true, force: true });
}
