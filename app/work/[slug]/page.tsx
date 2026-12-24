import type { Metadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getCaseStudy, getPublishedCaseStudySlugs } from "@/data/portfolio-content";
import type { CaseStudy } from "@/lib/content/schema";
import { shareCard } from "@/lib/share-card";
import { CoverImage } from "@/components/ui/cover-image";
import { ExternalLinkList } from "@/components/ui/external-link-list";
import { Pills } from "@/components/ui/pills";
import { MariaSystem } from "@/components/work/maria-system";
import { TechBackdrop } from "@/components/work/tech-backdrop";

/**
 * Optional long-form prose, appended after the structured sections. Only a few
 * case studies have more to say than the sections cover, so this map is sparse
 * on purpose and kept explicit rather than resolved from the filesystem.
 */
const notes: Record<string, () => Promise<{ default: React.ComponentType }>> = {
  immich: () => import("@/content/notes/immich.mdx"),
  "experiments-lab": () => import("@/content/notes/experiments-lab.mdx"),
};

/**
 * Published slugs only. A draft is unfinished writing, and an unfinished case
 * study reachable by URL is worse than no case study — `noindex` alone still
 * leaves it one guessed URL away from a reader.
 */
export function generateStaticParams() {
  return getPublishedCaseStudySlugs().map((slug) => ({ slug }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { slug } = await params;
  const study = getCaseStudy(slug);
  if (!study || study.status === "draft") return {};

  const canonical = `/work/${study.slug}`;
  const card = await shareCard(parent, {
    title: `${study.title} | Ryan Kwan`,
    description: study.subtitle,
    path: canonical,
  });

  return {
    title: study.title,
    description: study.subtitle,
    alternates: { canonical },
    ...card,
    openGraph: { ...card.openGraph, type: "article" },
  };
}

const detailSections = [
  { key: "architecture", heading: "Architecture moves" },
  { key: "performance", heading: "Performance levers" },
  { key: "impact", heading: "Engineering impact" },
  { key: "challenges", heading: "Challenges conquered" },
] as const satisfies ReadonlyArray<{ key: keyof CaseStudy; heading: string }>;

export default async function WorkDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const study = getCaseStudy(slug);
  if (!study || study.status === "draft") notFound();

  const loadNotes = notes[study.slug];
  const Notes = loadNotes ? (await loadNotes()).default : null;

  return (
    <article className="relative section-wrap py-16 md:py-24">
      <TechBackdrop stack={study.stack} />
      <Link
        href="/#work"
        className="inline-flex min-h-11 items-center gap-2 text-fluid-sm text-muted transition-colors hover:text-fg"
      >
        <span aria-hidden="true">&larr;</span> Back to work
      </Link>

      <header className="mt-8 max-w-prose">
        <p className="text-sm uppercase tracking-[0.14em] text-muted">
          {study.kind === "client" ? "Client work" : "Personal project"} · {study.period}
        </p>
        <h1 className="mt-3 text-balance text-fluid-3xl font-semibold text-fg">{study.title}</h1>
        <p className="mt-3 text-fluid-lg text-muted">{study.subtitle}</p>
        <Pills className="mt-6" items={study.stack} label={`Technologies used on ${study.title}`} />
        {study.links.length > 0 && (
          <ExternalLinkList className="mt-6" links={study.links} />
        )}
      </header>

      {study.slug === "maria" ? (
        <MariaSystem />
      ) : (
        study.coverImage && (
          <div className="group relative mt-12 md:w-2/3">
            {/* Ambient accent wash behind the cover, so it sits in a pool of
                light instead of floating on flat black. It reaches as far
                sideways as section-wrap's padding; any further and the page
                gets wider than a phone's screen. */}
            <div
              aria-hidden="true"
              className="absolute -inset-x-4 -inset-y-10 -z-10 rounded-[3rem] bg-accent/10 blur-3xl sm:-inset-x-8"
            />
            <CoverImage
              src={study.coverImage}
              sizes="(max-width: 1200px) 100vw, 1024px"
              priority
              fit="contain"
              className="aspect-[16/10] rounded-3xl shadow-glow"
            />
          </div>
        )
      )}

      {/* Problem / approach / outcome sits above the detail so the whole story is
          readable without scrolling into the bullets. */}
      <div className="mt-14 grid gap-8 md:grid-cols-3">
        {(
          [
            ["The problem", study.problem],
            ["The approach", study.approach],
            ["The outcome", study.outcome],
          ] as const
        ).map(([heading, body]) => (
          <section key={heading}>
            <h2 className="text-sm uppercase tracking-[0.14em] text-accent">{heading}</h2>
            <p className="mt-3 text-pretty text-muted">{body}</p>
          </section>
        ))}
      </div>

      <div className="mt-16 grid gap-x-12 gap-y-12 md:grid-cols-2">
        {detailSections.map(({ key, heading }) => (
          <section key={key}>
            <h2 className="text-fluid-xl font-semibold text-fg">{heading}</h2>
            <ul className="mt-4 space-y-3">
              {(study[key] as string[]).map((item) => (
                <li key={item} className="flex gap-3 text-muted">
                  <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                  <span className="text-pretty">{item}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {Notes && (
        // Styled by mdx-components.tsx; the `prose` classes that used to sit here
        // had no typography plugin behind them.
        <div className="mt-16 max-w-prose">
          <Notes />
        </div>
      )}

      <footer className="mt-20 border-t border-white/10 pt-8">
        <Link
          href="/#contact"
          className="inline-flex min-h-11 items-center text-fg underline decoration-accent/60 underline-offset-4"
        >
          Get in touch about work like this
        </Link>
      </footer>
    </article>
  );
}
