import library from "@/content/skills/index.json";
import { getShowcaseItem, showcaseItems } from "@/data/showcase";

export type Skill = {
  name: string;
  /** One line, shown under the name. */
  tagline: string;
  /** The day the skill last changed, as YYYY-MM-DD. */
  updated: string;
};

/** Someone else's skill: linked at the version that was checked, never copied. */
export type RecommendedSkill = { name: string; author: string; summary: string; url: string };

/** What the install box offers: a command for a terminal, or a sentence for an AI agent. */
export type Install = { command: string; prompt: string };

const REPOSITORY = "klhong124/skills";
export const SKILLS_URL = `https://github.com/${REPOSITORY}`;

/**
 * The public skills library, in the order of its README. The files are in
 * `content/skills`, a copy that `npm run sync:skills` refreshes, so the pages
 * change only when someone syncs and deploys.
 */
export const skills: readonly Skill[] = library.skills;
export const recommendedSkills: readonly RecommendedSkill[] = library.recommended;

export const getSkill = (name: string) => skills.find((skill) => skill.name === name);

/** The skills for working with AI. The others package a Showcase component of the same name. */
export const workflowSkills = skills.filter(({ name }) => !getShowcaseItem(name));

/** Everything with a page at `/skills/<name>`: the skills, then the Showcase components that have no skill. */
export const skillPages: readonly string[] = [
  ...new Set([...skills.map(({ name }) => name), ...showcaseItems.map(({ slug }) => slug)]),
];

export const installAll: Install = {
  command: `npx -y github:${REPOSITORY}`,
  prompt: `Install every skill from ${SKILLS_URL}`,
};

/**
 * Environment setup snippet. Copied verbatim from the published script so a
 * visitor pasting it into a setup file gets the same commands, comments and
 * spacing.
 */
export const setupScript = `#  Always sync latest global skills from klhong124/skills in parallel
(npx -y github:${REPOSITORY} -g) > /tmp/setup-skills.log 2>&1 \\
  || echo "skills sync failed" &`;

export const installSkill = (name: string): Install => ({
  command: `npx skills@latest add ${REPOSITORY} --skill ${name}`,
  prompt: `Install the ${name} skill from ${SKILLS_URL}, then read its SKILL.md and follow it.`,
});

/** A file of a skill on GitHub, at the version these pages show, so the link never goes stale. */
export const skillFileUrl = (name: string, file: string) =>
  `${SKILLS_URL}/blob/${library.commit}/skills/${name}/${file}`;
