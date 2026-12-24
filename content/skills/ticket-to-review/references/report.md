# The report

The whole reply is this, in this order:

```
[ABC-124](ticket-link) · Size: S · Parent [ABC-120](ticket-link): 4/10 done
Status: In Review
Result: <one line: what changed, plus any limitation>
Checks: ✅ build · ✅ tests · ⚠️ lint blocked (<reason>) · ⏭ e2e not run
Commit: `abc1234` pushed to `<branch>`
Review: <what the owner should look at>
Blockers: None
Wiki: [Page name](page-link) updated

---
Next: ⭐ [ABC-125](ticket-link) (S) · [ABC-131](ticket-link) (M)
```

- **Tickets** appear only as links. Don't retell what they say.
- **Parent:** its finished sub-tickets out of all of them. Leave the part out when there is no parent.
- **Size:** XS, S, M, L or XL. No estimates of hours or tokens.
- **Checks:** every check the project has. ✅ passed, ❌ failed, ⚠️ blocked, ⏭ not run. ✅ only for one you ran and saw pass.
- **Blockers:** the ticket or the question that holds it up, or "None".
- **Wiki:** the page you changed, or "No change".
- **Next:** one to three tickets worth doing now, going by what you found, with ⭐ on the one to do first. If a suggestion has no ticket, create one so it has a link. Then wait for the owner's "next".
