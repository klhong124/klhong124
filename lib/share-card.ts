import type { Metadata, ResolvingMetadata } from "next";

/**
 * The card a page shows when it is shared: the site's own, with this page's
 * title, description and address. Next replaces `openGraph` and `twitter` as a
 * whole, so a page that sets only its title would lose the image.
 */
export async function shareCard(
  parent: ResolvingMetadata,
  { title, description, path }: { title: string; description: string; path: string },
): Promise<Pick<Metadata, "openGraph" | "twitter">> {
  const { openGraph, twitter } = await parent;
  return {
    openGraph: { ...openGraph, title, description, url: path },
    twitter: { ...twitter, title, description },
  };
}
