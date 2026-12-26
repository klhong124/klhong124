# Contact MCP

A public Model Context Protocol server so any AI assistant can leave Ryan a message. The code is the how; this is the why.

## What it is for

A visitor talking to Claude, ChatGPT, Cursor or another MCP client can say they want to get in touch. The assistant connects to `https://ryankwan.dev/mcp`, collects a name, an email and a message, shows the draft, and calls `leave_message` only after the person confirms. The same Resend path as the contact form delivers it.

Maria, the assistant on this site, uses the same tools. She collects a name, an email and a message, waits for the visitor to confirm, then calls `leave_message`.

## Connecting

- Streamable HTTP: `https://ryankwan.dev/mcp`
- Server Card: `https://ryankwan.dev/mcp/server-card`
- AI Catalog: `https://ryankwan.dev/.well-known/ai-catalog.json`
- Registry-style manifest: `https://ryankwan.dev/.well-known/mcp.json`

No sign-in. Desktop clients send no `Origin` and are accepted. A browser client must send a real `http` or `https` origin.

## Tools

- `get_contact_details` — public email, contact form, MCP URL. Read-only.
- `leave_message` — `name`, `email`, `message`, and `confirmed: true`. Same length rules as the form.

The prompt `leave_a_message` repeats the confirmation rule.

## What stops abuse

- Host must be this site, a Vercel preview, or local development.
- `Origin`, when present, must be a parseable `http` or `https` URL. `null` is refused.
- 30 MCP requests a minute and 200 a day per visitor; 3 confirmed messages a minute and 8 a day.
- Counts live in memory, the same compromise as Maria's chat. See `docs/maria-chatbox.md`.

## Going live

The MCP uses `RESEND_API_KEY`, already required for the contact form. Without it, `leave_message` fails and points at `hello@ryankwan.dev`.
