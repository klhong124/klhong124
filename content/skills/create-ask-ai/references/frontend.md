# Frontend layout and behaviour

Match the product's existing components, spacing and copy. The shapes below are the contract, not a visual design.

## Public website

- Mount the assistant once, in the site layout, so every page can open it.
- The trigger is a floating button in a bottom corner, clear of the safe area. Hide it until client code has loaded, so the server HTML does not flash a dead control.
- On a wide screen, open a floating card above the button. The page stays usable.
- On a phone, open a bottom sheet, full width, with a backdrop. Lock page scroll. Keep the sheet above the on-screen keyboard.
- A tap on the backdrop closes the sheet. Escape closes the panel, unless an input method is composing.

## Dashboard and admin

- The trigger lives in the chrome: a nav or menu row, a header control, or a row action. On a phone it may be a round button at the top of the page. It is not a public-site corner button.
- Phone: the panel covers the screen. The composer stays above the keyboard. A back control closes the panel first.
- Tablet: a side overlay, with a scrim. The page underneath is not usable until the panel closes.
- Wide desktop: a docked side column. The page and the chat are both usable.
- Use one panel element in every shape. Open state may follow the current path, so following a link inside the panel can close it.
- Load the panel only when it is needed. If the chunk fails, say that Ask AI could not be opened, and offer to load it again.

## Transcript

- Empty state: a short welcome and a few starter questions. A starter is a button that sends that question.
- Waiting: a visible in-flight state for the whole turn. If the reply streams, show the text as it arrives. If the reply is one JSON payload, keep the waiting state until it arrives.
- Answers: GitHub-flavoured Markdown on every surface that can render it. Allow headings, lists, tables, code and emphasis. Disallow raw HTML. Turn images into their alt text. Turn a link into a real link only when it points at this app. Leave every other URL as text. Tables scroll inside their own region.
- Composer: Enter sends, Shift+Enter inserts a newline, and composition from an input method does not send. Show a character counter only when the limit is near.

## Follow-up pills

The server returns `suggestions` beside the answer. The client keeps only non-empty strings, trims them, drops duplicates, and caps the list at three.

Show the pills above the composer only when all of these are true:

- a reply has finished
- no reply is in flight
- the chat can take another question
- no error or halt is showing

Hide them otherwise. A missing `suggestions` field means no pills, and it isn't an error.

## Errors

Map each backend code to one short message. Typical cases:

| Condition | What the user sees | Retry |
| --- | --- | --- |
| Rate limited, or busy | The assistant is busy | Yes |
| Daily cap reached | Come back later | No |
| Question too long | Shorten the question | No |
| Chat too long | Start a new chat | No |
| Model refused | It cannot answer that | No |
| Not configured | Ask AI is not available | No |
| Timeout | The answer took too long | Yes |
| Offline, or request failed | Could not reach Ask AI | Yes |
| Docs tools unavailable | It cannot read the live docs | Yes, after saying so |

Put the error on the turn that failed, restore the draft, and keep the rest of the transcript. A load failure for the panel itself is a separate state, with a control to try again. Don't leave a blank overlay.

## What the client may send

Send the turns, the locale, and any page or subject the panel already knows. For admin bring-your-own-key, send the stored key id and the chosen model name. Never send a provider secret, a repository token, or a tool definition.
