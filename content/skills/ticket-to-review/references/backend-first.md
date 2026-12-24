# When the API or the schema has to change first

A screen built on a guessed field breaks when the real one arrives with another name or shape. So the contract comes first, and the client follows.

## If you can change the backend, and it's in scope

1. Change the API or the schema first, and release it the way the project releases it.
2. Check that the deployed contract has it: query it, or read the published schema. Merged isn't deployed.
3. Then write the client.

## If someone else owns it, or it's out of scope

1. Find the backend ticket or create one, with the contract below filled in.
2. Link it from the client ticket, comment why you stopped, and move the client ticket to Blocked. If the board has no such column, leave it In Progress with the comment.
3. Commit and push what you changed on the board and in the wiki.
4. Report it under Blockers.

### The contract

Fill in every line. Where you don't know, write "to decide" and who decides.

```
Problem: <what people can't do today>
Why it's the backend's: <why the client can't solve it correctly>
Contract: <endpoint or query; field name, type and format; an example; what comes back when there is no value>
Permissions: <who may read it, who may change it>
Errors: <what the client gets when it fails>
Client change once it's live: <which screen, and what changes>
Done when: <how to see it in the deployed API>
```

## A stand-in only when the owner asks for one

A deadline or a demo isn't that request. Offer the choice in your report, and build a mock or a temporary version only after the owner says so. Then label it where people can see it, record it in the wiki as temporary, and open a ticket to remove it.
