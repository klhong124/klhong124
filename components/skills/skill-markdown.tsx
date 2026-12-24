import Markdown, { defaultUrlTransform, type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { SITE_URL } from "@/app/sitemap";
import { skillFileUrl } from "@/data/skills";
import { components as prose } from "@/mdx-components";

/**
 * Styles for a rendered SKILL.md, on top of the ones the case-study notes use.
 * Headings sit two levels lower than in the file, because on the page the file
 * comes under a heading of its own.
 */
const components: Components = {
  ...prose,
  h1: ({ children }) => <h3 className="text-balance text-fluid-2xl font-semibold text-fg">{children}</h3>,
  h2: ({ children }) => <h4 className="mt-10 text-balance text-fluid-xl font-semibold text-fg">{children}</h4>,
  h3: ({ children }) => <h5 className="mt-8 text-fluid-lg font-semibold text-fg">{children}</h5>,
  ul: ({ children }) => <ul className="mt-4 list-disc space-y-2 pl-5 marker:text-accent">{children}</ul>,
  ol: ({ children }) => <ol className="mt-4 list-decimal space-y-3 pl-5 marker:text-accent">{children}</ol>,
  li: ({ children }) => <li className="text-pretty pl-1 text-muted [&>:first-child]:mt-0">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="mt-4 border-l-2 border-accent/60 pl-4 [&>:first-child]:mt-0">{children}</blockquote>
  ),
  // Focusable so keyboard users can scroll a long line.
  pre: ({ children }) => (
    <pre
      tabIndex={0}
      className="mt-4 overflow-x-auto rounded-lg border border-white/10 bg-black/40 p-4 font-mono text-sm leading-relaxed text-fg/90 [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-inherit"
    >
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div className="mt-6 overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border-b border-white/20 py-2 pr-4 font-medium text-fg last:pr-0">{children}</th>,
  td: ({ children }) => <td className="border-b border-white/10 py-2.5 pr-4 align-top text-muted last:pr-0">{children}</td>,
};

/** Links to the skill's own files go to GitHub; links to this site stay on it. */
function resolveUrl(name: string, url: string) {
  if (url.startsWith(`${SITE_URL}/`)) return url.slice(SITE_URL.length);
  const isAbsolute = /^[a-z]+:|^[/#]/i.test(url);
  return isAbsolute ? defaultUrlTransform(url) : skillFileUrl(name, url);
}

export function SkillMarkdown({ name, children }: { name: string; children: string }) {
  return (
    <Markdown remarkPlugins={[remarkGfm]} components={components} urlTransform={(url) => resolveUrl(name, url)}>
      {children}
    </Markdown>
  );
}
