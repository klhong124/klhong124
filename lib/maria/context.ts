import { readFile } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import {
  principles,
  profile,
  publishedCaseStudies,
  stackGroups,
  timeline,
} from "@/data/portfolio-content";
import { showcaseItems } from "@/data/showcase";
import { installAll, installSkill, recommendedSkills, setupScript, skills, SKILLS_URL } from "@/data/skills";

type Link = { label: string; href: string };

const list = (items: readonly string[]) => items.map((item) => `- ${item}`).join("\n");
const links = (items: readonly Link[]) => items.map(({ label, href }) => `${label}: ${href}`).join(", ");
/** Joins the parts of a section, without the ones this entry doesn't have. */
const join = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join("\n\n");

/**
 * The engineering notes for these case studies, by slug. Only the slugs passed
 * in are looked up, so a draft's notes stay unread even when the file exists.
 */
export async function readNotes(slugs: readonly string[]): Promise<Record<string, string>> {
  const notes = await Promise.all(
    slugs.map(async (slug) => {
      const text = await readFile(path.join(process.cwd(), "content/notes", `${slug}.mdx`), "utf8").catch(
        (error: NodeJS.ErrnoException) => {
          if (error.code === "ENOENT") return "";
          throw error;
        },
      );
      return [slug, text.trim()] as const;
    }),
  );
  return Object.fromEntries(notes.filter(([, text]) => text));
}

/** What a skill is for: the `description` in its SKILL.md. The rest of that file is orders for an AI agent. */
async function readSkillDescription(name: string): Promise<string> {
  const file = await readFile(path.join(process.cwd(), "content/skills", name, "SKILL.md"), "utf8");
  return String(matter(file).data.description);
}

/**
 * Everything Maria knows, as one Markdown document. It is built from the same
 * modules as the pages, so she can only repeat what the site already publishes,
 * and a change to the site changes her answers on the next deploy.
 */
export async function buildPortfolioContext(): Promise<string> {
  const notes = await readNotes(publishedCaseStudies.map(({ slug }) => slug));
  const descriptions = await Promise.all(skills.map(({ name }) => readSkillDescription(name)));

  const about = join(
    `# ${profile.name}`,
    list([
      `Role: ${profile.role}`,
      `Based in: ${profile.location}`,
      `Currently at: ${profile.currently}`,
      `Email: ${profile.email}`,
      "Contact form: /#contact",
      "Contact MCP: https://ryankwan.dev/mcp",
      ...profile.links.map(({ label, href }) => `${label}: ${href}`),
    ]),
    profile.intro,
    ...profile.introDetail,
  );

  const howHeWorks = join(
    "# How Ryan works",
    list(principles.map(({ title, detail }) => `${title}: ${detail}`)),
  );

  const stack = join(
    "# Tools and technologies",
    list(stackGroups.map(({ label, items }) => `${label}: ${items.join(", ")}`)),
  );

  const experience = join(
    "# Work experience, latest first (/#experience)",
    ...timeline.map((role) =>
      join(
        `## ${role.company}: ${role.role} (${role.period})`,
        `${role.location}. ${role.summary}`,
        list(role.achievements),
        `Stack: ${role.stack.join(", ")}`,
        role.links.length > 0 && `Links: ${links(role.links)}`,
      ),
    ),
  );

  const projects = join(
    "# Projects (all at /work)",
    ...publishedCaseStudies.map((study) =>
      join(
        `## ${study.title} (/work/${study.slug})`,
        `${study.subtitle}. ${study.kind === "client" ? "Client work" : "Personal project"}, ${study.period}.`,
        `Problem: ${study.problem}`,
        `Approach: ${study.approach}`,
        `Outcome: ${study.outcome}`,
        `Architecture:\n${list(study.architecture)}`,
        `Performance:\n${list(study.performance)}`,
        `Impact:\n${list(study.impact)}`,
        `Challenges:\n${list(study.challenges)}`,
        `Stack: ${study.stack.join(", ")}`,
        study.links.length > 0 && `Links: ${links(study.links)}`,
        // The notes have their own "##" headings, which belong one level down here.
        notes[study.slug] && `### Engineering notes\n\n${notes[study.slug].replace(/^#+ /gm, "#### ")}`,
      ),
    ),
  );

  const agentSkills = join(
    "# Agent skills Ryan publishes (/skills)",
    `Free, installable instructions for AI coding agents. Source: ${SKILLS_URL}. Install them all with \`${installAll.command}\`. For an environment setup script that always syncs the latest global skills in parallel, copy this from /skills:\n${setupScript}`,
    list(
      skills.map(({ name, tagline }, index) =>
        [
          `${name} (/skills/${name}): ${tagline}`,
          `What it is for: ${descriptions[index]}`,
          `Install: \`${installSkill(name).command}\``,
        ].join("\n  "),
      ),
    ),
  );

  const showcase = join(
    "# Showcase: interface components Ryan shares (/skills#showcase)",
    "Each page has a live preview, the source to copy, and a prompt for an AI agent.",
    list(
      showcaseItems.map(({ slug, title, summary, credit }) =>
        [
          `${title} (/skills/${slug}): ${summary}`,
          credit && `Not an original: based on ${credit.work} by ${credit.author} (${credit.licence}).`,
        ]
          .filter(Boolean)
          .join(" "),
      ),
    ),
  );

  const recommended = join(
    "# Skills by other people that Ryan recommends",
    "Ryan did not make these.",
    list(recommendedSkills.map(({ name, author, summary, url }) => `${name} by ${author}: ${summary} (${url})`)),
  );

  return join(about, howHeWorks, stack, experience, projects, agentSkills, showcase, recommended);
}
