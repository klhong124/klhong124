import { describe, expect, it } from "vitest";
import { metadata as layout } from "@/app/showcase/layout";
import { generateMetadata } from "@/app/showcase/[slug]/page";
import { showcaseItems } from "@/data/showcase";
import type { ResolvedMetadata } from "next";

/**
 * A layout with a plain string title drops the root layout's template for the
 * pages below it, so Showcase tabs once left out the site's name.
 */
describe("Showcase tab titles", () => {
  it.each(showcaseItems)("ends $slug's title with the site's name, once", async ({ slug, title: name }) => {
    const { title } = await generateMetadata(
      { params: Promise.resolve({ slug }) },
      Promise.resolve({} as ResolvedMetadata),
    );

    expect(layout.title).toHaveProperty("template");
    const { template } = layout.title as { template: string };
    expect(template.replace("%s", String(title))).toBe(`${name} · Showcase | Ryan Kwan`);
  });
});
