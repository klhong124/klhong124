import type { Metadata, ResolvingMetadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SpotlightCard } from "@/components/showcase/items/spotlight-card";
import { InstallBox } from "@/components/skills/install-box";
import { SetupScript } from "@/components/skills/setup-script";
import { PreviewToggle } from "@/components/skills/preview-playback";
import { SkillCover } from "@/components/skills/skill-cover";
import { SkillName } from "@/components/skills/skill-name";
import { showcaseItems } from "@/data/showcase";
import { getSkill, installAll, recommendedSkills, workflowSkills } from "@/data/skills";
import { shareCard } from "@/lib/share-card";

const description =
  "Skills for AI coding agents, written by Ryan Kwan: how I work with AI, and UI components ready to install.";

export async function generateMetadata(_props: unknown, parent: ResolvingMetadata): Promise<Metadata> {
  return {
    title: "Skills",
    description,
    alternates: { canonical: "/skills" },
    ...(await shareCard(parent, { title: "Skills | Ryan Kwan", description, path: "/skills" })),
  };
}

/** The whole card is one link, so there is one tab stop per card. */
function SkillCard({ name, title, tagline }: { name: string; title: ReactNode; tagline: string }) {
  return (
    <li>
      <Link href={`/skills/${name}`} className="group block h-full rounded-2xl">
        <SkillCover
          name={name}
          className="transition duration-300 group-hover:-translate-y-1 group-hover:border-white/25 group-hover:shadow-2xl"
        />
        <h3 className="mt-3 break-words font-medium text-fg">{title}</h3>
        <p className="mt-1 text-pretty text-fluid-sm text-muted">{tagline}</p>
      </Link>
    </li>
  );
}

const cardGrid = "mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-8 md:gap-y-12";

export default function SkillsPage() {
  return (
    <div className="section-wrap py-10 md:py-16">
      <header className="grid gap-8 lg:grid-cols-2 lg:items-start lg:gap-16">
        <div>
          <h1 className="font-display text-fluid-4xl font-semibold text-fg">Skills</h1>
          <p className="mt-4 max-w-prose text-pretty text-fluid-lg text-muted">
            A skill is a guide your AI coding agent reads before it does a job. These are mine: the way I work with
            AI, and the components in my Showcase.
          </p>
        </div>
        <div className="min-w-0">
          <InstallBox install={installAll} />
          <p className="mt-3 text-fluid-sm text-muted">
            Adds every skill on this page to your project, the recommended ones too. They work in Claude Code, Codex,
            Cursor and any other agent that reads skills.
          </p>
          <SetupScript className="mt-6" />
          <p className="mt-3 text-fluid-sm text-muted">
            Paste this into an environment setup script. It syncs the latest global skills from klhong124/skills in
            parallel, so the rest of setup can keep going.
          </p>
        </div>
      </header>

      <section aria-labelledby="own-heading" className="mt-14 md:mt-20">
        <div className="flex min-h-11 items-center justify-between gap-4">
          <h2 id="own-heading" className="text-fluid-2xl font-semibold text-fg">
            My skills
          </h2>
          <PreviewToggle />
        </div>
        <ul className={cardGrid}>
          {workflowSkills.map(({ name, tagline }) => (
            <SkillCard key={name} name={name} title={<SkillName name={name} />} tagline={tagline} />
          ))}
        </ul>
      </section>

      <section id="showcase" aria-labelledby="showcase-heading" className="mt-20 scroll-mt-24 md:mt-28">
        <h2 id="showcase-heading" className="text-fluid-2xl font-semibold text-fg">
          Showcase
        </h2>
        <p className="mt-2 max-w-prose text-pretty text-muted">
          Components I built, each with a playground, the code and a prompt. The ones with a slash also install as
          skills.
        </p>
        <ul className={cardGrid}>
          {showcaseItems.map(({ slug, title, summary }) => {
            const skill = getSkill(slug);
            return (
              <SkillCard
                key={slug}
                name={slug}
                title={skill ? <SkillName name={slug} /> : title}
                tagline={skill?.tagline ?? summary}
              />
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="recommended-heading" className="mt-20 md:mt-28">
        <h2 id="recommended-heading" className="text-fluid-2xl font-semibold text-fg">
          Recommended
        </h2>
        <p className="mt-2 max-w-prose text-pretty text-muted">
          Skills by other people that I recommend. They stay with their authors: each card opens the original on
          GitHub.
        </p>
        <ul className="mt-6 grid gap-4 md:grid-cols-3 md:gap-8">
          {recommendedSkills.map(({ name, author, summary, url }) => (
            <li key={name}>
              <a href={url} target="_blank" rel="noreferrer noopener" className="group block h-full rounded-2xl">
                <SpotlightCard className="h-full">
                  <h3 className="flex items-baseline justify-between gap-3 font-medium text-fg">
                    <span>
                      <span className="text-muted">/</span>
                      {name}
                    </span>
                    <span aria-hidden="true" className="text-accent">
                      &#8599;
                    </span>
                  </h3>
                  <p className="mt-1 text-fluid-sm text-accent-soft">by {author}</p>
                  <p className="mt-3 text-pretty text-fluid-sm text-muted">{summary}</p>
                  <span className="sr-only">(opens in a new tab)</span>
                </SpotlightCard>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
