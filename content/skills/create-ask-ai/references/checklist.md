# Verification checklist

Run this on the real app, not only in unit tests. Tick a line only after you have seen it.

## Key isolation

- [ ] Search the frontend repository, the built assets, and any edge or Cloudflare Worker for provider keys, repository tokens, and service tokens. There are none.
- [ ] Public environment variables contain no AI key and no repository token.
- [ ] The browser calls only this project's `/ai/*` routes for Ask AI.
- [ ] Admin key pickers send a key id and a model name. The secret stays on the server.
- [ ] The docs token is read-only, scoped to the needed repositories, and separate from issue or write tokens.

## Layout and behaviour

- [ ] Public website: corner trigger, floating card on a wide screen, bottom sheet on a phone.
- [ ] Dashboard and admin: nav, header, or row trigger. Full-screen overlay on a phone, side overlay on a tablet, docked side column on a wide desktop.
- [ ] Escape closes the panel. Focus returns to the trigger.
- [ ] A streamed reply appears as it arrives, or a single JSON reply keeps a waiting state until it arrives.
- [ ] Markdown is rendered safely: no raw HTML, no off-site links, images shown as alt text.
- [ ] Starter questions send. Enter sends. Shift+Enter does not.

## Follow-up pills

- [ ] After a finished answer, at most three pills sit above the composer.
- [ ] Pills are hidden while a reply is in flight, before the first answer, when the chat is full, and when an error is showing.
- [ ] A pill click sends that text as the next question.
- [ ] A missing or malformed `suggestions` field shows no pills and does not break the chat.

## Errors

- [ ] Missing key, timeout, refusal, rate limit, offline, and tool failure each show a clear message.
- [ ] Retry appears only when retrying can help. The draft comes back.
- [ ] A panel load failure can be retried. It does not leave a blank overlay.

## Models and tools

- [ ] Public and dashboard chat use the fast model.
- [ ] Admin chat uses the stronger model, or the operator's chosen stored model.
- [ ] The model can list, search and read wiki files when the question needs them, then answer from what it read.
- [ ] Tools reject path traversal and reads outside the allowed tree.
- [ ] The loop stops at the step cap and the timeouts, and the user sees a graceful fallback.
- [ ] With the docs token unset, tools report unavailable, and the UI says live docs cannot be read.
- [ ] No vector database, embedding job, or RAG index was added for Ask AI.
