import type { Metadata, ResolvingMetadata } from "next";
import { readFile } from "node:fs/promises";
import path from "node:path";
import Link from "next/link";
import { notFound } from "next/navigation";
import matter from "gray-matter";
import { CopyMenu, Playground } from "@/components/showcase/playground";
import { InstallBox } from "@/components/skills/install-box";
import { PreviewToggle } from "@/components/skills/preview-playback";
import { SkillCover } from "@/components/skills/skill-cover";
import { SkillMarkdown } from "@/components/skills/skill-markdown";
import { SkillName } from "@/components/skills/skill-name";
import { CopyButton } from "@/components/ui/copy-button";
import { Pills } from "@/components/ui/pills";
import { getShowcaseItem, type ShowcaseItem } from "@/data/showcase";
import { getSkill, installSkill, skillFileUrl, skillPages, type Skill } from "@/data/skills";
import { shareCard } from "@/lib/share-card";
import { readSkillFiles } from "@/lib/skill-files";

export function generateStaticParams() {
  return skillPages.map((name) => ({ name }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ name: string }> },
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { name } = await params;
  const skill = getSkill(name);
  const item = getShowcaseItem(name);
  const description = skill?.tagline ?? item?.summary;
  if (!description) return {};

  const title = `${skill ? `/${name}` : item?.title} · Skills`;
  const canonical = `/skills/${name}`;
  return {
    title,
    description,
    alternates: { canonical },
    ...(await shareCard(parent, { title: `${title} | Ryan Kwan`, description, path: canonical })),
  };
}

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(date));

const inlineLink = "text-fg underline decoration-accent/60 underline-offset-4 transition-colors hover:decoration-accent";

export default async function SkillPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const skill = getSkill(name);
  const item = getShowcaseItem(name);
  if (!skill && !item) notFound();

  return (
    <article className="section-wrap py-6 md:py-10">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/skills"
            className="inline-flex min-h-11 items-center gap-2 text-fluid-sm text-muted transition-colors hover:text-fg"
          >
            <span aria-hidden="true">&larr;</span> Skills
          </Link>
          <PreviewToggle />
        </div>

        <SkillCover name={name} className="mt-2" />

        <header className="mt-8">
          <h1 className="break-words font-display text-fluid-3xl font-semibold text-fg">
            {skill ? <SkillName name={name} /> : item?.title}
          </h1>
          <p className="mt-3 text-pretty text-fluid-lg text-muted">{skill?.tagline ?? item?.summary}</p>
          {item?.credit && (
            <p className="mt-3 text-fluid-sm text-muted">
              Based on{" "}
              <a href={item.credit.url} target="_blank" rel="noreferrer noopener" className={inlineLink}>
                {item.credit.work}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>{" "}
              by {item.credit.author}, under the {item.credit.licence} licence.
            </p>
          )}
        </header>

        {skill && (
          <>
            <InstallBox install={installSkill(name)} className="mt-8" />
            <p className="mt-4 text-fluid-sm text-muted">
              By Ryan Kwan · Updated <time dateTime={skill.updated}>{formatDate(skill.updated)}</time>
            </p>
          </>
        )}
      </div>

      {item && <PlaygroundSection item={item} />}
      {skill && <SkillFiles skill={skill} />}
    </article>
  );
}

/** Try the component, tune its props, and copy the code or a prompt. Wider than the text: the props sit beside the preview. */
async function PlaygroundSection({ item }: { item: ShowcaseItem }) {
  // Read at build time, so the Code tab is always the file that renders the
  // preview. The slug comes from the registry, so it is never raw URL input, and
  // the folder is a literal so the build only traces that folder.
  const fileName = `${item.slug}.tsx`;
  const source = await readFile(path.join(process.cwd(), "components/showcase/items", fileName), "utf8");

  return (
    <section aria-labelledby="playground-heading" className="mx-auto mt-12 max-w-5xl">
      <div className="flex items-center justify-between gap-4">
        <h2 id="playground-heading" className="text-fluid-xl font-semibold text-fg">
          Playground
        </h2>
        <CopyMenu prompt={item.prompt} source={source} />
      </div>
      <Playground className="mt-4" slug={item.slug} fileName={fileName} source={source} prompt={item.prompt} />
      <Pills className="mt-4" items={item.deps} label={`Dependencies for ${item.title}`} />
    </section>
  );
}

async function SkillFiles({ skill: { name } }: { skill: Skill }) {
  const files = await readSkillFiles(name);
  const source = new TextDecoder().decode(files[0].bytes);

  return (
    <div className="mx-auto max-w-3xl">
    <section aria-labelledby="file-heading" className="mt-12 rounded-2xl border border-white/10 bg-surface/60">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 py-1.5 pl-4 pr-1.5 md:pl-8">
        <h2 id="file-heading" className="font-mono text-sm text-muted">
          SKILL.md
        </h2>
        <div className="flex items-center gap-1">
          <CopyButton text={source} label="Copy file" className="border-0 text-fluid-sm" />
          <a
            href={skillFileUrl(name, "SKILL.md")}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-4 text-fluid-sm text-fg transition-colors hover:bg-white/5"
          >
            GitHub
            <span aria-hidden="true" className="text-accent">
              &#8599;
            </span>
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>
      </div>
      <div className="p-4 pb-8 pt-6 md:p-8 md:pb-10">
        <SkillMarkdown name={name}>{matter(source).content}</SkillMarkdown>
      </div>
    </section>

    <section aria-labelledby="files-heading" className="mt-12">
      <h2 id="files-heading" className="text-fluid-xl font-semibold text-fg">
        Files
      </h2>
      <ul className="mt-3 grid gap-x-8 sm:grid-cols-2">
        {files.map((file) => (
          <li key={file.path}>
            <a
              href={skillFileUrl(name, file.path)}
              target="_blank"
              rel="noreferrer noopener"
              className="flex min-h-11 items-center break-all font-mono text-sm text-muted transition-colors hover:text-fg"
            >
              {file.path}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-pretty text-muted">
        Or{" "}
        <a href={`/skills/${name}/${name}.skill`} download className={inlineLink}>
          download {name}.skill
        </a>
        , the whole folder in one file, for apps that install a skill from a file.
      </p>
    </section>
    </div>
  );
}
