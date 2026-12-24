#!/usr/bin/env node
// Lists the skills installed in this project and on this computer. It only reads.
//
//   node list-skills.mjs                       every skill, grouped by where it lives
//   node list-skills.mjs toast motion design   the ones that fit these words, best first
//   node list-skills.mjs --overlaps            the pairs that may do the same job, your own skills first
//   node list-skills.mjs --json                everything, for other scripts
//
// Run it from the project's folder, so the project's own skills are included.
// It leaves out slash commands and skills from a connected server (MCP): the agent's own list has those.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const PLACES = {
  project: "In this project",
  personal: "For every project on this computer",
  account: "From your claude.ai account",
  plugin: "From plugins",
};

// ---------- reading SKILL.md ----------

const unquote = (text) => {
  const value = text.trim();
  if (/^"[^]*"$/.test(value)) return value.slice(1, -1).replace(/\\(["\\])/g, "$1").replace(/\\n/g, "\n");
  if (/^'[^]*'$/.test(value)) return value.slice(1, -1).replaceAll("''", "'");
  return value.replace(/\s+#.*$/, "");
};

// The part of YAML that skills use: plain, quoted and block text, and one nested level (`metadata`).
export function readFrontmatter(source) {
  const block = source.replace(/^\uFEFF/, "").match(/^---[ \t]*\r?\n([^]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
  if (!block) return {};
  const data = {};
  const lines = block[1].split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const field = lines[i].match(/^([\w-]+):(?:[ \t]+(.*))?$/);
    if (!field) continue;
    const [, key, first = ""] = field;
    const more = [];
    while (i + 1 < lines.length && (/^[ \t]/.test(lines[i + 1]) || lines[i + 1] === "")) more.push(lines[++i]);
    if (/^[|>][+-]?\d*\s*$/.test(first)) {
      const indent = Math.min(...more.filter((line) => line.trim()).map((line) => line.match(/^\s*/)[0].length));
      const text = more.map((line) => line.slice(indent)).join("\n").trim();
      data[key] = first[0] === "|" ? text : text.replace(/([^\n])\n(?=[^\n\s])/g, "$1 ").replace(/\n\n/g, "\n");
    } else if (first.trim() === "" && more.some((line) => /^\s+[\w-]+:/.test(line))) {
      data[key] = {};
      for (const line of more) {
        const child = line.match(/^\s+([\w-]+):\s*(.*)$/);
        if (child) data[key][child[1]] = unquote(child[2]);
      }
    } else {
      data[key] = unquote([first, ...more.map((line) => line.trim())].join(" "));
    }
  }
  return data;
}

// ---------- finding the folders ----------

const read = (file) => {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return null;
  }
};
const entries = (folder) => {
  try {
    return readdirSync(folder, { withFileTypes: true });
  } catch {
    return [];
  }
};
const isFolder = (path) => {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
};

// `.claude/skills`, `.agents/skills`, `.cursor/skills` and so on: any dot folder with a `skills` folder in it.
const agentFolders = (base) =>
  entries(base)
    .filter((entry) => entry.name.startsWith(".") && entry.name !== ".git")
    .map((entry) => join(base, entry.name, "skills"))
    .filter(isFolder);

function projectFolders(start, home) {
  const folders = [];
  for (let folder = resolve(start); folder !== home; folder = dirname(folder)) {
    folders.push(...agentFolders(folder));
    if (existsSync(join(folder, ".git")) || folder === dirname(folder)) break;
  }
  return folders;
}

// Claude Code knows which plugins are switched on. Without it, take every plugin that has been downloaded.
function pluginFolders(home) {
  const root = join(home, ".claude", "plugins");
  if (!existsSync(root)) return [];
  try {
    const options = { encoding: "utf8", timeout: 8000, stdio: ["ignore", "pipe", "ignore"], shell: process.platform === "win32" };
    const plugins = JSON.parse(execFileSync("claude", ["plugin", "list", "--json"], options));
    return plugins.filter((plugin) => plugin.enabled && plugin.installPath).map((plugin) => plugin.installPath);
  } catch {
    const found = [];
    const walk = (folder, depth) => {
      if (existsSync(join(folder, ".claude-plugin", "plugin.json"))) found.push(folder);
      else if (depth < 4) for (const entry of entries(folder)) if (entry.isDirectory()) walk(join(folder, entry.name), depth + 1);
    };
    for (const kind of ["cache", "synced"]) walk(join(root, kind), 0);
    return found;
  }
}

function findSkills(folder, depth = 0) {
  if (existsSync(join(folder, "SKILL.md"))) return [folder];
  if (depth > 3) return [];
  return entries(folder)
    .filter((entry) => entry.name !== "node_modules" && entry.name !== ".git" && isFolder(join(folder, entry.name)))
    .flatMap((entry) => findSkills(join(folder, entry.name), depth + 1));
}

function measure(folder) {
  let bytes = 0;
  let files = 0;
  for (const entry of entries(folder)) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) {
      const inner = measure(path);
      bytes += inner.bytes;
      files += inner.files;
    } else if (entry.isFile()) {
      bytes += statSync(path).size;
      files += 1;
    }
  }
  return { bytes, files };
}

export function listSkills({ cwd = process.cwd(), home = homedir() } = {}) {
  const roots = [
    ...projectFolders(cwd, home).map((folder) => ({ folder, where: "project" })),
    ...[...agentFolders(home), ...entries(join(home, ".config")).map((entry) => join(home, ".config", entry.name, "skills"))]
      .filter(isFolder)
      .map((folder) => ({ folder, where: "personal" })),
    ...pluginFolders(home).map((folder) => ({
      folder: join(folder, "skills"),
      where: "plugin",
      plugin: JSON.parse(read(join(folder, ".claude-plugin", "plugin.json")) ?? "{}").name ?? basename(folder),
    })),
  ];
  const own = roots.filter((root) => root.where !== "plugin").map((root) => realpathSync(root.folder) + sep);
  const byId = new Map();
  const byPath = new Map();
  for (const root of roots) {
    for (const folder of findSkills(root.folder)) {
      const path = realpathSync(folder);
      // The same folder reached through a link counts once.
      if (byPath.has(path)) {
        byPath.get(path).folders.push(folder);
        continue;
      }
      const source = read(join(path, "SKILL.md")) ?? "";
      const data = readFrontmatter(source);
      const name = data.name || basename(folder);
      const where = folder.includes(`${sep}skills${sep}synced${sep}`) ? "account" : root.where;
      // Plugins and account skills are replaced by their own updates, and a link can lead to someone's checkout.
      const editable = ["project", "personal"].includes(where) && own.some((root) => path.startsWith(root));
      const copy = { path, where, editable, folders: [folder] };
      byPath.set(path, copy);
      // The full name, as Claude Code shows it: account skills have a prefix of their own.
      const prefix = where === "account" ? "anthropic-skills" : root.plugin;
      const id = prefix ? `${prefix}:${name}` : name;
      const first = byId.get(id);
      if (first) {
        first.copies.push(Object.assign(copy, { same: source === first.source }));
        continue;
      }
      byId.set(
        id,
        Object.assign(copy, {
          id,
          name,
          description: String(data.description ?? "").replace(/\s+/g, " ").trim(),
          plugin: root.plugin,
          onlyByHand: data["disable-model-invocation"] === "true",
          mergedInto: data.metadata?.["merged-into"],
          mergedFrom: data.metadata?.["merged-from"]?.split(",").map((part) => part.trim()).filter(Boolean),
          words: source.split(/\s+/).length,
          changed: statSync(join(path, "SKILL.md")).mtime.toISOString().slice(0, 10),
          ...measure(path),
          copies: [],
          source,
        }),
      );
    }
  }
  const skills = [...byId.values()];
  // A skill that can't be edited can't hold a pointer, so the merged skill's own list says what it replaces.
  for (const merged of skills) {
    for (const old of (merged.mergedFrom ?? []).flatMap((name) => find(skills, name))) {
      if (!old.editable && old !== merged) old.mergedInto ??= merged.name;
    }
  }
  return skills;
}

// By the name that this script prints, or by the bare name, which several plugins can share.
export function find(skills, name) {
  const exact = skills.filter((skill) => skill.id === name);
  return exact.length > 0 ? exact : skills.filter((skill) => skill.name === name);
}

// A merged skill speaks for the ones that lead to it.
export const isMergedAway = (skills, skill) => Boolean(skill.mergedInto) && find(skills, skill.mergedInto).length > 0;

// ---------- matching ----------

const COMMON = new Set(
  "a across after all also an and any are as asked asks at be before both but by can do does each every for from get has have help helps how i if in instead into is it its just like make makes may me more most my need needs new next no not of on one only or other our out over own page per project right say says should skill skills so some such task than that the their them then these they this to today two up use used useful user users uses using via want wants was way we what when whenever where whether which while who will with without work works you your".split(" "),
);
const stem = (word) => (word.length > 4 ? word.replace(/(?:ies)$/, "y").replace(/(?:ing|ed|es|s)$/, "") : word.replace(/s$/, ""));
const written = new Map(); // stem → the word as someone wrote it, for printing
const words = (text) =>
  (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter((word) => word.length > 1 && !COMMON.has(word))
    .map((word) => {
      const root = stem(word);
      if (!written.has(root) || word.length < written.get(root).length) written.set(root, word);
      return root;
    });

// Rare words say more than common ones.
function weigh(skills) {
  const seen = new Map();
  const bags = skills.map((skill) => {
    const text = new Map(); // word → how often the description uses it
    for (const word of words(skill.description)) text.set(word, (text.get(word) ?? 0) + 1);
    const bag = { name: new Set(words(skill.name.replaceAll("-", " "))), text };
    for (const word of new Set([...bag.name, ...text.keys()])) seen.set(word, (seen.get(word) ?? 0) + 1);
    return bag;
  });
  const weight = (word) => Math.log(1 + skills.length / (seen.get(word) ?? skills.length));
  return { bags, weight };
}

export function match(skills, query) {
  const { bags, weight } = weigh(skills);
  const wanted = [...new Set(words(query))];
  const near = (bag, word) => bag.has(word) || [...bag.keys()].some((other) => Math.min(other.length, word.length) > 3 && (other.startsWith(word) || word.startsWith(other)));
  return skills
    .map((skill, i) => {
      const hits = wanted.filter((word) => near(bags[i].name, word) || near(bags[i].text, word));
      const score = hits.reduce((sum, word) => sum + weight(word) * (near(bags[i].name, word) ? 2.5 : 1), 0);
      return { skill, hits, score };
    })
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score);
}

// Pairs that may do the same job: each is the other's closest match, or they share a name.
export function overlaps(skills) {
  const { bags, weight } = weigh(skills);
  // A word that keeps coming back is what a skill is about. Two skills for toasts may share little else.
  const vectors = bags.map(({ name, text }) => {
    const all = [...new Set([...name, ...text.keys()])];
    return new Map(all.map((word) => [word, weight(word) ** 2 * (1 + Math.log(text.get(word) ?? 1)) * (name.has(word) ? 2 : 1)]));
  });
  const length = vectors.map((vector) => Math.hypot(...vector.values()) || 1);
  const alike = skills.map(() => new Array(skills.length).fill(0));
  for (let a = 0; a < skills.length; a++) {
    for (let b = a + 1; b < skills.length; b++) {
      let sum = 0;
      for (const [word, value] of vectors[a]) sum += value * (vectors[b].get(word) ?? 0);
      alike[a][b] = alike[b][a] = sum / (length[a] * length[b]);
    }
  }
  const closest = alike.map((row) => row.indexOf(Math.max(...row)));
  const own = (skill) => skill.where !== "plugin";
  const pairs = [];
  for (let a = 0; a < skills.length; a++) {
    for (let b = a + 1; b < skills.length; b++) {
      const mutual = closest[a] === b && closest[b] === a && alike[a][b] > 0.12;
      if (!mutual && skills[a].name !== skills[b].name) continue;
      const strength = (word) => vectors[a].get(word) * vectors[b].get(word);
      const shared = [...vectors[a].keys()].filter((word) => vectors[b].has(word)).sort((x, y) => strength(y) - strength(x));
      pairs.push({ skills: [skills[a].id, skills[b].id], own: own(skills[a]) || own(skills[b]), alike: alike[a][b], shared: shared.slice(0, 6).map((word) => written.get(word)) });
    }
  }
  return pairs.sort((x, y) => y.own - x.own || y.alike - x.alike);
}

// ---------- printing ----------

const short = (text, limit) => (text.length > limit ? `${text.slice(0, limit).replace(/\s+\S*$/, "")}…` : text);
const tilde = (path) => (path.startsWith(homedir()) ? `~${path.slice(homedir().length)}` : relative(process.cwd(), path) || path);

function line(skill, limit) {
  const notes = [skill.where, skill.onlyByHand && `only when the user types /${skill.id}`, skill.copies.length > 0 && `${skill.copies.length + 1} copies`];
  return `- ${skill.id} (${notes.filter(Boolean).join(", ")}): ${short(skill.description || "no description", limit)}`;
}

function main(args) {
  const query = args.filter((arg) => !arg.startsWith("--")).join(" ");
  const all = listSkills();
  if (/[\\/]\.[^\\/]+[\\/]skills([\\/]|$)/.test(process.cwd()) && !all.some((skill) => skill.where === "project")) {
    console.error("Note: this ran inside a skills folder. Run it from the project's folder to include the project's skills.");
  }
  if (args.includes("--json")) {
    console.log(JSON.stringify(all.map(({ source, ...skill }) => skill), null, 2));
    return;
  }
  const skills = all.filter((skill) => !isMergedAway(all, skill));
  if (args.includes("--overlaps")) {
    console.log("These may do the same job. It's a guess from their descriptions: read both before you suggest a merge.");
    for (const pair of overlaps(skills)) console.log(`- ${pair.skills.join(" + ")}: both about ${pair.shared.join(", ") || "the same name"}`);
    return;
  }
  if (query) {
    const found = match(skills, query);
    console.log(`${found.length} of ${skills.length} installed skills mention these words. Best first:`);
    for (const { skill } of found.slice(0, 25)) console.log(`${line(skill, 220)}${skill.plugin ? "" : ` [${tilde(skill.path)}]`}`);
    if (found.length > 25) console.log(`…and ${found.length - 25} weaker matches.`);
    return;
  }
  console.log(`${skills.length} skills installed.`);
  for (const [where, title] of Object.entries(PLACES)) {
    const group = skills.filter((skill) => skill.where === where);
    if (group.length === 0) continue;
    const folders = [...new Set(group.filter((skill) => !skill.plugin).flatMap((skill) => skill.folders.map((folder) => tilde(dirname(folder)))))];
    console.log(`\n${title} (${group.length})${folders.length > 0 && folders.length < 5 ? `: ${folders.join(", ")}` : ""}`);
    for (const skill of group) console.log(line(skill, 160));
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
