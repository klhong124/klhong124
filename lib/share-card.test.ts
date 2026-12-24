import type { ResolvedMetadata } from "next";
import { describe, expect, it } from "vitest";
import { generateMetadata as showcaseMetadata } from "@/app/showcase/[slug]/page";
import { generateMetadata as workMetadata } from "@/app/work/[slug]/page";
import { getPublishedCaseStudySlugs } from "@/data/portfolio-content";
import { showcaseItems } from "@/data/showcase";

const images = [{ url: "https://ryankwan.dev/opengraph-image", width: 1200, height: 630 }];

/** What the root layout and `app/opengraph-image.tsx` hand down to every page. */
const site = {
  openGraph: {
    type: "website",
    locale: "en_GB",
    siteName: "Ryan Kwan",
    title: { absolute: "Home title", template: null },
    description: "Home description",
    url: "https://ryankwan.dev",
    images,
  },
  twitter: {
    card: "summary_large_image",
    creator: "ryankwan",
    title: { absolute: "Home title", template: null },
    description: "Home description",
  },
} as ResolvedMetadata;

const pages = [
  ...getPublishedCaseStudySlugs().map((slug) => ({
    slug,
    path: `/work/${slug}`,
    type: "article",
    generateMetadata: workMetadata,
  })),
  ...showcaseItems.map(({ slug }) => ({
    slug,
    path: `/showcase/${slug}`,
    type: "website",
    generateMetadata: showcaseMetadata,
  })),
];

/**
 * Next replaces `openGraph` as a whole. These pages once set only their own
 * title and description, so they were shared without a picture, and X showed the
 * home page's words.
 */
describe("share cards", () => {
  it.each(pages)(
    "gives $path the site's image with its own title, description and address",
    async ({ slug, path, type, generateMetadata }) => {
      const { title, description, alternates, openGraph, twitter } = await generateMetadata(
        { params: Promise.resolve({ slug }) },
        Promise.resolve(site),
      );
      const words = { title: `${title} | Ryan Kwan`, description };

      expect(openGraph).toMatchObject({ ...words, url: path, type, images, siteName: "Ryan Kwan", locale: "en_GB" });
      expect(twitter).toMatchObject({ ...words, card: "summary_large_image" });
      expect(alternates?.canonical).toBe(path);
    },
  );
});
