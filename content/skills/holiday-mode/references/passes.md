# The seven passes

Do them in this order. After each one, write what you found in `HOLIDAY-REPORT.md`. Dig into the code, the tests and the running app where you can. A skim isn't a pass.

## 1. Improvements and architecture

Dead code, duplication, slow paths, bundle and query hotspots, maintainability, and how easy the project is to work on.

## 2. Security check

Auth and authorisation gaps, injection, XSS and SSRF, exposed secrets, dependency vulnerabilities, CORS and headers, insecure defaults.

Don't print a secret you find. Name the file and the kind of secret, and say it has to be changed.

## 3. Code review

Type safety, unhandled errors, race conditions, state bugs, brittle logic, naming and clarity.

## 4. Compact info and docs hygiene

Trim bloated READMEs, wikis, comments and agent notes. Remove stale information. Make the docs match the code.

## 5. Test user flows

Walk the critical journeys end to end: broken states, loading, empty and error states, responsive and mobile behaviour, and accessibility.

## 6. Edge cases

Boundary values, null, empty and Unicode input, network timeouts, retries, concurrency, offline and partial failures, timezone and locale traps.

## 7. Laws and compliance check

Privacy and GDPR data handling, cookie and consent notices, data retention and deletion, terms and refund disclosures, WCAG accessibility basics, third-party licence compliance.

Flag these for a person, or for legal review. This pass is not legal advice. Don't rewrite legal, privacy or terms copy.
