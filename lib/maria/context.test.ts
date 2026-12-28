import { describe, expect, it } from "vitest";
import { caseStudies, principles, profile, publishedCaseStudies, stackGroups, timeline } from "@/data/portfolio-content";
import { showcaseItems } from "@/data/showcase";
import { recommendedSkills, setupScript, skills } from "@/data/skills";
import nextConfig from "@/next.config.mjs";
import { buildPortfolioContext, readNotes } from "./context";
import { buildSystemPrompt } from "./system-prompt";

const context = await buildPortfolioContext();

describe("Maria's portfolio context", () => {
  it("holds the profile, principles and stack", () => {
    for (const text of [profile.role, profile.location, profile.currently, profile.intro, ...profile.introDetail]) {
      expect(context).toContain(text);
    }
    for (const { title, detail } of principles) {
      expect(context).toContain(title);
      expect(context).toContain(detail);
    }
    for (const { label, items } of stackGroups) expect(context).toContain(`${label}: ${items.join(", ")}`);
  });

  it("holds every way to contact Ryan", () => {
    expect(context).toContain(profile.email);
    expect(context).toContain("/#contact");
    expect(context).toContain("https://ryankwan.dev/mcp");
    for (const { href } of profile.links) expect(context).toContain(href);
  });

  it("holds every role with its dates and achievements", () => {
    for (const role of timeline) {
      expect(context).toContain(`${role.company}: ${role.role} (${role.period})`);
      for (const achievement of role.achievements) expect(context).toContain(achievement);
    }
  });

  it("holds every published case study with a link to its page", () => {
    expect(publishedCaseStudies.length).toBeGreaterThan(0);
    for (const study of publishedCaseStudies) {
      expect(context).toContain(study.title);
      expect(context).toContain(`/work/${study.slug}`);
      expect(context).toContain(study.outcome);
    }
  });

  it("leaves every draft out", () => {
    const drafts = caseStudies.filter(({ status }) => status === "draft");
    expect(drafts.map(({ slug }) => slug)).toContain("ui-component-systems");
    for (const draft of drafts) {
      const texts = [draft.slug, draft.title, draft.subtitle, draft.problem, draft.approach, draft.outcome];
      for (const text of [...texts, ...draft.architecture, ...draft.performance, ...draft.impact, ...draft.challenges]) {
        expect(context, `draft text: ${text}`).not.toContain(text);
      }
    }
  });

  it("holds the notes of published case studies, and never reads a draft's", async () => {
    expect(context).toContain("Why not just forward a port");
    expect(context).toContain("From lab to showcase");
    expect(Object.keys(await readNotes(["immich"]))).toEqual(["immich"]);
    expect(await readNotes(["ui-component-systems"])).toEqual({});
  });

  it("holds the skills and the Showcase, and says whose work each one is", () => {
    for (const { name, tagline } of skills) {
      expect(context).toContain(`/skills/${name}`);
      expect(context).toContain(tagline);
    }
    for (const { slug, title, summary, credit } of showcaseItems) {
      expect(context).toContain(`${title} (/skills/${slug})`);
      expect(context).toContain(summary);
      if (credit) expect(context).toContain(`based on ${credit.work} by ${credit.author}`);
    }
    for (const { name, author } of recommendedSkills) expect(context).toContain(`${name} by ${author}`);
    expect(context).toContain(setupScript);
  });

  it("leaves out what is only for the code: to-do comments, image paths and agent prompts", () => {
    expect(context).not.toContain("TODO");
    expect(context).not.toMatch(/\/images\//);
    for (const { prompt } of showcaseItems) expect(context).not.toContain(prompt.slice(0, 80));
  });

  it("is the same on every build, so the prompt cache keeps working", async () => {
    expect(await buildPortfolioContext()).toBe(context);
  });

  it("ships the files it reads with the deployed route", () => {
    expect(nextConfig.outputFileTracingIncludes).toEqual({
      "/api/chat": ["./content/notes/*.mdx", "./content/skills/*/SKILL.md"],
    });
  });
});

describe("Maria's system prompt", () => {
  const prompt = buildSystemPrompt(context);

  it("sets the persona and carries the portfolio", () => {
    expect(prompt).toContain("You are Maria, Ryan Kwan's personal assistant");
    expect(prompt).toContain(`<portfolio>\n${context}\n</portfolio>`);
  });

  it("tells her apart from the private assistant Ryan built, which has the same name", () => {
    expect(prompt).toMatch(/project.* also called Maria/i);
  });

  it("points visitors to the contact form, the public address and the Contact MCP", () => {
    expect(prompt).toContain("(/#contact)");
    expect(prompt).toContain(`(mailto:${profile.email})`);
    expect(prompt).toContain("/mcp");
  });

  it("lets her leave a confirmed message for Ryan through the Contact MCP tools", () => {
    expect(prompt).toMatch(/leave a message/i);
    expect(prompt).toMatch(/name, email and message/i);
    expect(prompt).toMatch(/confirm/i);
    expect(prompt).toContain("leave_message");
    expect(prompt).not.toMatch(/you can't send anything/i);
  });
});
