---
name: create-ask-ai
description: Use when adding an Ask AI assistant to a website, dashboard or admin app, when a chat panel must call a backend, or when model keys and repository tokens must stay off the client. Also when follow-up suggestions, streaming answers, or live wiki or docs context are part of that work.
license: MIT
---

# Create Ask AI

An Ask AI assistant sits in the product, answers from live project context, and never holds a provider key or a repository token in the browser or on an edge worker. The model fetches what it needs through read-only tools. There is no vector store and no RAG pipeline.

The project's own rules win wherever they differ from this page. Match the stack already in the repository. Don't add a second AI provider, a second chat store, or a search index unless the owner asked for one.

## Surfaces

Build one pattern, then fit the chrome to the surface.

| Surface | Trigger | Layout |
| --- | --- | --- |
| Public website | Floating button in a corner | Floating card on a wide screen. Bottom sheet on a phone. |
| User dashboard | Nav, header, or row control | Full-screen overlay on a phone. Side overlay on a tablet. Docked side column on a wide desktop. |
| Internal admin | The same nav, header, or row control | The same three layouts as the dashboard. |

Keep one chat panel in every shape, so a resize does not drop the conversation. Details are in [references/frontend.md](references/frontend.md).

## Frontend

The browser talks only to this project's backend, on `/ai/*` routes. It never receives an AI API key, a repository token, or any other service token. Those values don't belong in frontend source, public environment variables, or edge and Cloudflare Workers that serve the UI.

1. **Open and close.** The trigger is a real button, with `aria-expanded` and `aria-controls`. Escape closes the panel. Focus moves into the panel on open, and back to the trigger on close. On a touch screen, don't autofocus the composer: the keyboard would cover the starter questions.
2. **Answers.** Prefer a streamed reply. Where the stack is simpler, a single JSON reply is enough, with a clear waiting state until it arrives. Render Markdown safely: GitHub-flavoured Markdown, no raw HTML, images reduced to their alt text, and links only to this app's own pages. Other URLs stay plain text.
3. **Follow-up pills.** Every Ask AI chatbox shows contextual follow-up suggestions above the composer. Cap them at three. Hide them while a reply is in flight, before the first answer, when the chat cannot take another question, and when an error is showing. A click sends that text as the next question. Ignore a missing or malformed list, so an older server still works.
4. **Errors.** When the backend or a tool is unavailable, say so in the panel, in words the user can act on. Offer retry when retrying can help. Restore the draft so the question isn't lost. Don't dump a stack trace or a provider error into the transcript.
5. **Limits.** Cap question length, cap turns per chat, and time out a stuck request. Show the waiting state for the whole in-flight turn.

## Backend

Provider credentials live only on the backend.

- Public and dashboard Ask AI use a server-side `ANTHROPIC_API_KEY`, or the project's equivalent server-side provider key.
- Internal admin Ask AI may use that same key, or server-side stored provider credentials when the admin needs multi-provider or bring-your-own-key selection. The browser may send a key id and a model name. It never sends or receives the secret.
- If no key is configured, status reports not ready, and chat returns a clear unavailable error. The UI shows that state. It doesn't pretend the assistant is live.

Route models by surface:

| Surface | Model |
| --- | --- |
| Public website and user dashboard | A fast, cost-effective model, Haiku-class or the project's equivalent |
| Internal admin, and deeper analysis | A stronger model, Sonnet-class or the project's equivalent |

Keep the system prompt, the tool list, and the model choice on the server. The client sends the conversation turns, and any page or subject the panel already knows. It doesn't send tools.

## Context loop

When a question arrives, the model decides whether it needs live context from the project's wiki, docs, or domain data. If it does, it calls lightweight read-only tools, inspects the results, decides whether more context is needed, and then answers with grounded facts.

Typical wiki tools:

- `wiki_list_files` — list files and folders, optionally under a prefix
- `wiki_search_files` — keyword search, with short snippets
- `wiki_read_file` — read one file by path

Mark every one of these tools read-only. Reject path traversal, absolute paths, hidden segments, and reads outside the allowed tree. Bound search hits and snippet length. Domain tools, when the surface needs them, follow the same read-only rule unless a later confirm step applies a change the user has approved.

This is on-demand file and record access. Don't add embeddings, a vector database, or a background indexer for Ask AI.

Safeguards:

- A dedicated read-only token, scoped only to the repositories the tools need, kept on the backend, and separate from any issue or write token.
- A maximum number of tool steps, a timeout on the model call, and a timeout on each tool.
- A tool error becomes a tool result the model can see. The user still gets a graceful fallback if the loop cannot finish.
- If the docs token is missing, the tools report unavailable. The assistant says it cannot read the live docs, and answers only from the conversation and any other context it still has.

The loop, the token, and the tool schemas are in [references/backend.md](references/backend.md).

## Follow-up suggestions

Ask the model to end a finished answer with a short list of next questions. Strip that list on the server before the text reaches the client, and return it as `suggestions: string[]` beside the answer. Keep at most three non-empty strings. Drop the list on a tool turn, a confirm turn, or a failed turn.

## Check

Work through [references/checklist.md](references/checklist.md) before you hand the work over. At a minimum, confirm:

- No AI key or repository token is present in the frontend, the public env, or an edge worker. The UI calls only `/ai/*`.
- Public, dashboard and admin layouts match the table above, including phone, tablet and wide desktop.
- Every chatbox shows at most three follow-up pills, hidden while a reply is in flight.
- Unavailable backend, missing key, timeout, refusal and tool failure each have a clear user-facing state.
- Public and dashboard use the fast model. Admin uses the stronger model, or the admin's chosen stored model.
- Wiki and docs tools are read-only, path-safe, step-bounded, and backed by a dedicated read-only token.
