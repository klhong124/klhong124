import { fileURLToPath } from 'url';
import path, { dirname } from 'path';
import createMDX from "@next/mdx";

/** @type {import('next').NextConfig} */

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const nextConfig = {
    pageExtensions: ["js", "jsx", "md", "mdx", "ts", "tsx"],
    sassOptions: {
        includePaths: [path.join(__dirname, 'styles')],
    },
    images: {
        formats: ['image/avif', 'image/webp'],
    },
    // Maria's chat route reads these files when it runs, so they have to ship with it.
    outputFileTracingIncludes: {
        '/api/chat': ['./content/notes/*.mdx', './content/skills/*/SKILL.md'],
    },
    async redirects() {
        return [
            // Retired case study that search engines still have indexed.
            { source: '/work/oasis-infinite', destination: '/work', permanent: true },
            // The Showcase moved into the skills pages. Installed skills link to the old addresses.
            { source: '/showcase', destination: '/skills#showcase', permanent: true },
            { source: '/showcase/:slug', destination: '/skills/:slug', permanent: true },
            // clear-report was renamed to pretty-report.
            { source: '/skills/clear-report', destination: '/skills/pretty-report', permanent: true },
            {
                source: '/skills/clear-report/clear-report.skill',
                destination: '/skills/pretty-report/pretty-report.skill',
                permanent: true,
            },
        ];
    },
    async rewrites() {
        return [
            {
                source: '/ingest/static/:path*',
                destination: 'https://eu-assets.i.posthog.com/static/:path*',
            },
            {
                source: '/ingest/:path*',
                destination: 'https://eu.i.posthog.com/:path*',
            },
            {
                source: '/ingest/decide',
                destination: 'https://eu.i.posthog.com/decide',
            },
        ];
    },
    // This is required to support PostHog trailing slash API requests
    skipTrailingSlashRedirect: true,
};

const withMDX = createMDX({});

export default withMDX(nextConfig);
