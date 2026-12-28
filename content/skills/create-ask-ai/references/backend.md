# Backend, models and tools

## Routes

Expose a small `/ai/*` surface. Names can follow the project. The split cannot:

| Route | Who calls it | What it does |
| --- | --- | --- |
| `GET /ai/.../status` | The matching frontend | `{ ready }` so the UI can hide or explain Ask AI |
| `POST /ai/.../chat` | The matching frontend | One question, with the conversation so far |
| Admin confirm, if the admin can change data | Admin frontend | Applies a waiting change only after the user confirms |

Public chat needs no sign-in, so bind it to the site origin, rate-limit it, and store nothing of the conversation unless the owner asked for logs. Dashboard and admin chat require the same session the rest of that app uses.

The browser calls these routes. Provider keys and repository tokens stay on the server that handles them.

## Keys

- `ANTHROPIC_API_KEY`, or the project's server-side provider key, is read only on the backend.
- Admin multi-provider or bring-your-own-key stores each secret on the server. Chat accepts a key id. A separate server secret, if the admin app has its own server, may open a stored key. That secret is still not a provider key, and it still does not go to the browser.
- A missing key makes status not ready, and makes chat return an unavailable error.
- Don't put provider keys, repository tokens, or service tokens in frontend repositories, public environment variables, or edge workers that ship to the browser.

## Models

- Public website and user dashboard: a fast, cost-effective model, Haiku-class unless the project names another default.
- Internal admin chat, and deeper analysis jobs: a stronger model, Sonnet-class unless the project names another default.
- Admin may let a signed-in operator pick a stored key and a model. The server still opens the secret, and still refuses a model that key cannot use.

## Chat reply

A finished reply is JSON the client already understands, for example `{ text, suggestions }`. Streaming is a sequence of the same fields, ending with the same suggestions. Strip the model's suggestion block from `text` before it leaves the server.

Suggested limits, unless the project already has tighter ones: question length, turns per chat, model timeout, and a daily cap on public traffic.

## Read-only tools

Give the model a short list of tools. For wiki and docs context, start with these three:

```json
{
  "name": "wiki_list_files",
  "description": "Lists files and folders in the project wiki. Optional prefix keeps one folder. Hidden folders are left out.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "prefix": { "type": "string", "description": "Only this folder and what is in it. Leave it out for the whole wiki." }
    },
    "additionalProperties": false
  }
}
```

```json
{
  "name": "wiki_search_files",
  "description": "Keyword search across wiki Markdown files. Case-insensitive. Returns matching paths and short line snippets.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "q": { "type": "string", "description": "The words to find." }
    },
    "required": ["q"],
    "additionalProperties": false
  }
}
```

```json
{
  "name": "wiki_read_file",
  "description": "Reads one Markdown file from the wiki by path, with its frontmatter and body.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "path": { "type": "string", "description": "The file path inside the wiki." }
    },
    "required": ["path"],
    "additionalProperties": false
  }
}
```

Mark each tool read-only. List wiki tools only for the surfaces that should see the wiki. A public website often needs no tools at all. A dashboard may get domain reads, such as the current account's own records. An admin may get wiki tools plus admin reads.

## Tool safety

- Paths are relative. Reject `..`, a leading slash, a backslash, a NUL, an empty segment, a hidden segment, and anything outside the allowed tree.
- Search is bounded: a maximum number of files, a maximum number of matching lines per file, and a maximum snippet length.
- Read from the branch the project treats as the live docs.
- A dedicated read-only token fetches those files. Scope it to the repositories the tools need. Keep it separate from issue tokens and write tokens. If it is unset, the tool returns unavailable. Don't fall back to a write token.
- The model loop has a maximum step count, a model timeout, and a tool timeout. When the cap is hit, stop and tell the user the assistant needs another turn, or that it could not finish.
- Run read-only tools on the server. If a tool would change data, return a card and wait for an explicit confirm. Confirm re-reads the current state. If the card would now say something else, show the new card and change nothing.

## Loop

1. Receive the question and the turns so far.
2. Call the model for this surface, with that surface's tools.
3. If the model asks for tools, run them, append the results, and call the model again.
4. If the model needs more context, it may call tools again, until the step cap.
5. When the model answers, strip suggestions, return the text, and stop.

A tool failure is a result, unless the failure is an auth error on the user's own session. If the whole loop fails, return a stable error code the UI already maps.

## Degradation

| Condition | Backend | Frontend |
| --- | --- | --- |
| No provider key | Status not ready. Chat unavailable. | Explain that Ask AI is not available. |
| Provider timeout | Timeout error | Offer retry. |
| Model refusal | Refusal error | Say it cannot answer that. |
| Rate limit | Rate-limit error | Say it is busy, or that the daily cap is reached. |
| No docs token | Tools unavailable | Say live docs cannot be read. |
| Step cap | Halt the loop | Offer to continue, or to start again. |
| Older server with no `suggestions` | Text only | Show no pills. |
