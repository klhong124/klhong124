#!/usr/bin/env node
// Turns the installed skills and your plan for them into one HTML page that works offline.
//
//   node panel.mjs plan.json [--out skills-panel.html]
//
// plan.json:
//   {
//     "types": [{ "name": "Motion and feedback", "skills": ["toast-stack", "ask-sonner", "expo:*"] }],
//     "merges": [{ "name": "toast", "skills": ["toast-stack", "ask-sonner"], "why": "Both answer \"add a toast\"." }]
//   }
//
// Names are as list-skills.mjs prints them. `plugin:*` takes every skill of that plugin that isn't named elsewhere.
import { readFileSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { find, isMergedAway, listSkills } from "./list-skills.mjs";

const args = process.argv.slice(2);
const out = resolve(args.includes("--out") ? args[args.indexOf("--out") + 1] : join(tmpdir(), "skills-panel.html"));
const planFile = args.find((arg, i) => !arg.startsWith("--") && args[i - 1] !== "--out");
const stop = (message) => {
  console.error(message);
  process.exit(1);
};
if (!planFile) stop("Say where your plan is: node panel.mjs plan.json");
let plan;
try {
  plan = { types: [], merges: [], ...JSON.parse(readFileSync(planFile, "utf8")) };
} catch (error) {
  stop(`Can't read ${planFile}: ${error.message}`);
}
if (![plan.types, plan.merges].every((list) => Array.isArray(list) && list.every((item) => item?.name && Array.isArray(item.skills)))) {
  stop('In the plan, "types" and "merges" are lists of { "name": "…", "skills": ["…"] }.');
}

// ---------- the data ----------

const installed = listSkills();
const skills = installed.filter((skill) => !isMergedAway(installed, skill));
const problems = [];

const known = (name) => {
  const [skill, ...others] = find(installed, name);
  if (!skill) problems.push(`"${name}" isn't installed`);
  if (others.length > 0) problems.push(`"${name}" could be ${[skill, ...others].map(({ id }) => id).join(" or ")}: use the full name`);
  return others.length > 0 ? undefined : skill;
};
const typeOf = new Map();
for (const wildcard of [false, true]) {
  for (const type of plan.types) {
    for (const name of type.skills.filter((name) => name.endsWith(":*") === wildcard)) {
      const found = wildcard ? skills.filter((skill) => skill.id.startsWith(name.slice(0, -1))) : [known(name)].filter(Boolean);
      if (wildcard && found.length === 0) problems.push(`no installed skill matches "${name}"`);
      for (const skill of found) {
        if (!typeOf.has(skill)) typeOf.set(skill, type.name);
        else if (!wildcard && typeOf.get(skill) !== type.name) problems.push(`"${name}" is in two types; it stays in ${typeOf.get(skill)}`);
      }
    }
  }
}
const unsorted = skills.filter((skill) => !typeOf.has(skill));
const groups = [...new Set(plan.types.map((type) => type.name))].map((name) => ({ name, skills: skills.filter((skill) => typeOf.get(skill) === name) }));
if (unsorted.length > 0) {
  groups.push({ name: "Not sorted yet", skills: unsorted });
  problems.push(`${unsorted.length} without a type: ${unsorted.slice(0, 40).map((skill) => skill.id).join(", ")}${unsorted.length > 40 ? "…" : ""}`);
}
const merges = plan.merges.map((merge) => ({ ...merge, skills: merge.skills.map(known).filter(Boolean) })).filter((merge) => merge.skills.length > 1);
const merged = skills.filter((skill) => skill.mergedFrom?.length > 0);
// An update that replaces a pointer brings the old skill back.
const back = merged.flatMap((skill) => skill.mergedFrom.flatMap((name) => find(skills, name)).filter((old) => old !== skill).map((old) => ({ old, skill })));
const different = skills.filter((skill) => skill.copies.some((copy) => !copy.same));

// ---------- the page ----------

const text = (value) => String(value).replace(/[&<>"']/g, (sign) => `&#${sign.charCodeAt(0)};`);
const number = (value) => value.toLocaleString("en-GB");
const many = (count, noun) => `${number(count)} ${noun}${count === 1 ? "" : "s"}`;
const show = (path) => (path.startsWith(homedir()) ? `~${path.slice(homedir().length)}` : relative(process.cwd(), path) || path);
const and = (names) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
const slug = (name, i) => `type-${i + 1}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
const PLACE = { project: "Project", personal: "Personal", account: "Account", plugin: "Plugin" };
const inPlace = (where) => skills.filter((skill) => skill.where === where);
const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

const sum = (names, result) =>
  `<p class="sum">${names.map((name) => `<code>${text(name)}</code>`).join("<span>+</span>")}<span aria-label="becomes">→</span><code class="result">${text(result)}</code></p>`;
const card = (lines, request, label) => `<li class="card">${lines.join("")}<button type="button" data-copy="${text(request)}">${label}</button></li>`;
const block = (title, intro, cards) =>
  cards.length === 0 ? "" : `<section class="block"><h2>${title}</h2><p class="soft">${intro}</p><ul class="cards">${cards.join("")}</ul></section>`;

const row = (skill) => {
  const facts = [
    ["Folder", `<code>${text(show(skill.path))}</code>`],
    ["Size", `${many(skill.words, "word")} to read, ${many(skill.files, "file")} in total`],
    ["Changed", text(new Date(skill.changed).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }))],
    skill.copies.length > 0 && ["Copies", skill.copies.map((copy) => `<code>${text(show(copy.path))}</code>${copy.same ? "" : " (different)"}`).join("<br>")],
    skill.mergedFrom?.length > 0 && ["Merged from", text(and(skill.mergedFrom))],
    skill.onlyByHand && ["Starts", `only when you type <code>/${text(skill.id)}</code>`],
  ].filter(Boolean);
  const label = skill.plugin ? `<span class="plugin">${text(skill.plugin)}:</span>${text(skill.name)}` : text(skill.name);
  return `<li class="skill" data-where="${skill.where}">
<label class="name"><input type="checkbox" value="${text(skill.id)}"><code>${label}</code></label>
<details><summary>${text(skill.description || "No description.")}</summary><dl class="facts">${facts.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join("")}</dl></details>
<p class="place">${PLACE[skill.where]}</p>
</li>`;
};

const plugins = new Set(inPlace("plugin").map((skill) => skill.plugin)).size;
const lede = [
  inPlace("project").length > 0 && `${number(inPlace("project").length)} in this project`,
  inPlace("personal").length > 0 && `${number(inPlace("personal").length)} for every project`,
  inPlace("account").length > 0 && `${number(inPlace("account").length)} from your claude.ai account`,
  plugins > 0 && `${number(inPlace("plugin").length)} from ${many(plugins, "plugin")}`,
].filter(Boolean);
const reading = skills.reduce((total, skill) => total + skill.description.split(/\s+/).length, 0);
const used = Object.keys(PLACE).filter((where) => inPlace(where).length > 0);

const content = `<header>
<p class="eyebrow">Skills panel, ${today}</p>
<h1>${many(skills.length, "skill")}</h1>
<p class="lede">${text(and(lede))}.</p>
<dl class="figures">
<div><dt>Suggested merges</dt><dd>${merges.length}<small>${merges.length > 0 ? `${many(merges.reduce((total, merge) => total + merge.skills.length, 0), "skill")} would become ${merges.length}` : "None suggested"}</small></dd></div>
<div><dt>Already merged</dt><dd>${merged.length}<small>${merged.length > 0 ? `${many(installed.length - skills.length, "old name")} still ${installed.length - skills.length === 1 ? "leads" : "lead"} there` : "Nothing merged yet"}</small></dd></div>
<div><dt>Words in their descriptions</dt><dd>${number(reading)}<small>Agents read these to choose a skill, and shorten or hide some when there are too many</small></dd></div>
</dl>
</header>
<main>
${block(
  "Suggested merges",
  "Copy a request and paste it to your AI. Nothing changes until you approve its plan.",
  merges.map((merge) =>
    card(
      [sum(merge.skills.map((skill) => skill.id), merge.name), `<p>${text(merge.why ?? "")}</p>`],
      `Use the skills-merger skill to merge ${and(merge.skills.map((skill) => skill.id))} into one skill called ${merge.name}.`,
      "Copy request",
    ),
  ),
)}
${block("Needs a look", "Skills that came back after a merge, and copies that have drifted apart.", [
  ...back.map(({ old, skill }) =>
    card(
      [`<p><code>${text(old.id)}</code></p>`, `<p>It was merged into <code>${text(skill.id)}</code>, and an update brought it back. Both can now be used for the same request.</p>`],
      `Use the skills-merger skill: ${old.id} came back after an update. Check what's new in it, add that to ${skill.id}, and point it there again.`,
      "Copy request",
    ),
  ),
  ...different.map((skill) =>
    card(
      [`<p><code>${text(skill.id)}</code></p>`, `<p>There are ${skill.copies.length + 1} copies of it that aren't the same: ${[skill, ...skill.copies].map((copy) => `<code>${text(show(copy.path))}</code>`).join(" and ")}.</p>`],
      `Use the skills-merger skill: compare the copies of ${skill.id} and tell me which one to keep.`,
      "Copy request",
    ),
  ),
])}
${block(
  "Already merged",
  "The old names still work: each one leads to the merged skill.",
  merged.map((skill) => card([sum(skill.mergedFrom, skill.id)], `Use the skills-merger skill to undo the merge of ${skill.id}.`, "Copy undo request")),
)}
<section class="block library" aria-label="All skills">
<nav class="types" aria-label="Types">${groups.map((group, i) => `<a href="#${slug(group.name, i)}">${text(group.name)} <span>${group.skills.length}</span></a>`).join("")}</nav>
<div>
<div class="tools">
<input type="search" id="search" placeholder="Search names and descriptions" aria-label="Search names and descriptions">
<fieldset aria-label="Where they come from"><label><input type="radio" name="place" value="all" checked>All</label>${used.length < 2 ? "" : used.map((where) => `<label><input type="radio" name="place" value="${where}">${PLACE[where]}</label>`).join("")}</fieldset>
<p class="soft" id="count" role="status"></p>
</div>
${groups.map((group, i) => `<section class="type" id="${slug(group.name, i)}"><h2>${text(group.name)} <span>${group.skills.length}</span></h2><ul>${group.skills.map(row).join("")}</ul></section>`).join("\n")}
<p class="empty" hidden>No skill matches that.</p>
</div>
</section>
</main>`;

const template = readFileSync(new URL("../assets/panel.html", import.meta.url), "utf8");
writeFileSync(out, template.replace("<!-- content -->", () => content));
console.log(`Panel saved to ${out}`);
console.log(`${many(skills.length, "skill")}, ${many(groups.length, "type")}, ${many(merges.length, "suggested merge")}, ${merged.length} already merged`);
for (const problem of problems) console.log(`Check the plan: ${problem}`);
for (const { old, skill } of back) console.log(`Came back after an update: ${old.id}, merged into ${skill.id}`);
