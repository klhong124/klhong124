import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

export type SkillFile = {
  /** Path inside the skill's folder, with forward slashes. */
  path: string;
  bytes: Uint8Array;
};

/** Every file of a skill, `SKILL.md` first. Runs at build time only. */
export async function readSkillFiles(name: string): Promise<SkillFile[]> {
  // The folder is a literal, so the build only traces that folder.
  const folder = path.join(process.cwd(), "content/skills", name);
  const entries = await readdir(folder, { recursive: true, withFileTypes: true });
  const files = await Promise.all(
    entries
      .filter((entry) => entry.isFile())
      .map(async (entry) => {
        const file = path.join(entry.parentPath, entry.name);
        return {
          path: path.relative(folder, file).split(path.sep).join("/"),
          bytes: new Uint8Array(await readFile(file)),
        };
      }),
  );
  const order = (file: SkillFile) => (file.path === "SKILL.md" ? "" : file.path);
  return files.sort((a, b) => (order(a) < order(b) ? -1 : 1));
}
