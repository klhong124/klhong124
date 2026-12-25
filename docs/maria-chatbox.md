# Maria, the chat assistant

Decisions behind the "Ask AI" chat (issue #9, 2026-12-25). The code says how; this says why.

## The button

- **It says "Ask AI", with a sparkle icon, on every screen size** (Ryan, 2026-12-25). It used to say "Ask Maria" with her initial, and only the initial on phones. A visitor doesn't know Maria yet, so she introduces herself inside the chat instead.
- **It asks for attention once**, three seconds after the page has loaded: a hop, a ring and a twinkle, twice, in under three seconds. It doesn't for visitors who prefer reduced motion or who have opened the chat already.

## Going live

1. Create a key at <https://platform.claude.com/keys/api-keys>, in a workspace of its own with a monthly spend limit.
2. Add it to Vercel as `ANTHROPIC_API_KEY`, for the environments that should have Maria, and redeploy.
3. Ask her a few questions, including one the site doesn't answer and one that tells her to ignore her rules.

Without the key she says she isn't available and points to the contact form.

## What she knows

`lib/maria/context.ts` builds one document from the modules the pages use, so a change to the site changes her answers on the next deploy. Case studies come from `publishedCaseStudies`, and notes are only read for those, so a draft can't get in. Skills come in as their tagline and description. The rest of a `SKILL.md` is orders for an AI agent, which don't belong in her prompt.

The whole portfolio fits in one prompt (about 38,000 characters), so there is no search step to get wrong.

She doesn't know that Ryan is open to work. That line is only in `components/sections/contact.tsx`, not in the content modules, so she sends questions about availability to the contact form.

## What stops abuse

- **Limits** are in `lib/maria/limits.ts`: 8 questions a minute and 60 a day for each visitor, 800 characters a question, 12 questions a chat.
- **Origin check**: other sites can't use her from their visitors' browsers. A script can forge the header.
- **Visitor address**: ryankwan.dev is on Vercel behind Cloudflare, and Vercel reports the address that connected to it, which is Cloudflare's. `getVisitorId` takes the visitor's own from `cf-connecting-ip`, and only when the connection came from [Cloudflare's published ranges](https://www.cloudflare.com/ips-v4). Those rarely change. If one is missing, its visitors share a limit.

**Temporary compromise (2026-12-25):** the counts live in memory, for each server instance, because the site has no store to share them in. A cold start forgets them, so the daily cap is a speed bump. Replace it with a rate-limit rule for `/api/chat` in Cloudflare or Vercel's firewall, or with a shared store, if the bill or the logs show abuse. Until then the spend limit on the key is the real ceiling.

## Privacy

- Messages go to Anthropic to be answered. The panel says so.
- This site doesn't store or log them. Server logs hold the error and its request ID only.
- The chat lives in the page's memory. A reload forgets it.
- `ph-no-capture` keeps the panel out of PostHog.
