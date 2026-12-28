import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { strToU8, unzipSync } from "fflate";
import matter from "gray-matter";
import { describe, expect, it } from "vitest";
import { GET, generateStaticParams } from "@/app/skills/[name]/[file]/route";
import { scenes } from "@/components/skills/skill-cover";
import { readSkillFiles } from "@/lib/skill-files";
import { generateStaticParams as pageParams } from "@/app/skills/[name]/page";
import nextConfig from "@/next.config.mjs";
import { getShowcaseItem, showcaseItems } from "./showcase";
import { recommendedSkills, setupScript, skillPages, skills, workflowSkills } from "./skills";

const names = skills.map(({ name }) => name);
const read = (...file: string[]) => readFileSync(path.join(process.cwd(), ...file), "utf8");
const folders = readdirSync(path.join(process.cwd(), "content/skills"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

describe("skills", () => {
  it("lists exactly the skills in the copy", () => {
    expect([...names].sort()).toEqual([...folders].sort());
  });

  it("gives every skill a tagline, a date and a SKILL.md with its own name", () => {
    for (const { name, tagline, updated } of skills) {
      expect(tagline.trim(), `${name} tagline`).not.toBe("");
      expect(updated, `${name} date`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(matter(read("content/skills", name, "SKILL.md")).data.name).toBe(name);
    }
  });

  /**
   * The Showcase runs the component and the skill hands it out, from two
   * repositories. This is what notices when only one of them was changed.
   */
  it("hands out the same components the Showcase runs", () => {
    const components = names.filter((name) => getShowcaseItem(name));
    expect([...workflowSkills.map(({ name }) => name), ...components]).toEqual(names);
    for (const name of components) {
      const same =
        read("content/skills", name, "assets", `${name}.tsx`) === read("components/showcase/items", `${name}.tsx`);
      expect(same, `${name}.tsx differs. Update it in klhong124/skills, then run npm run sync:skills`).toBe(true);
    }
  });

  it("gives every skill and every Showcase component one page", () => {
    const expected = new Set([...names, ...showcaseItems.map(({ slug }) => slug)]);
    expect([...skillPages].sort()).toEqual([...expected].sort());
    expect(pageParams().map(({ name }) => name)).toEqual(skillPages);
  });

  it("has a live preview for every page, and no orphan previews", () => {
    expect(Object.keys(scenes).sort()).toEqual([...skillPages].sort());
  });

  it("sends the old Showcase addresses to the skills pages", async () => {
    const redirects = await nextConfig.redirects!();
    expect(redirects).toContainEqual({ source: "/showcase", destination: "/skills#showcase", permanent: true });
    expect(redirects).toContainEqual({ source: "/showcase/:slug", destination: "/skills/:slug", permanent: true });
    expect(redirects).toContainEqual({
      source: "/skills/clear-report",
      destination: "/skills/pretty-report",
      permanent: true,
    });
  });

  it("keeps the setup script visitors copy exactly as written", () => {
    expect(setupScript).toBe(
      [
        "#  Always sync latest global skills from klhong124/skills in parallel",
        "(npx -y github:klhong124/skills -g) > /tmp/setup-skills.log 2>&1 \\",
        '  || echo "skills sync failed" &',
      ].join("\n"),
    );
  });

  it("links recommended skills at a fixed version, credits them and holds no copy", () => {
    expect(recommendedSkills.length).toBeGreaterThan(0);
    for (const { name, author, summary, url } of recommendedSkills) {
      expect(url, name).toMatch(/^https:\/\/github\.com\/[^/]+\/[^/]+\/tree\/[0-9a-f]{40}\//);
      expect(author.trim(), `${name} author`).not.toBe("");
      expect(summary.trim(), `${name} summary`).not.toBe("");
      expect(folders, `${name} is linked, not copied`).not.toContain(name);
    }
  });

  it("packs every skill into a .skill file that holds its whole folder", async () => {
    expect(generateStaticParams().map(({ name }) => name)).toEqual(names);
    for (const { name, file } of generateStaticParams()) {
      const response = await GET(new Request(`https://ryankwan.dev/skills/${name}/${file}`), {
        params: Promise.resolve({ name }),
      });
      expect(response.headers.get("Content-Disposition")).toBe(`attachment; filename="${name}.skill"`);
      const packed = unzipSync(new Uint8Array(await response.arrayBuffer()));
      const files = await readSkillFiles(name);
      expect(files[0].path).toBe("SKILL.md");
      expect(Object.keys(packed).sort()).toEqual(files.map((entry) => `${name}/${entry.path}`).sort());
      expect(packed[`${name}/SKILL.md`]).toEqual(strToU8(read("content/skills", name, "SKILL.md")));
    }
  });
});
