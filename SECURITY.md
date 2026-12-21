# Security policy

## Reporting a vulnerability

Please **don't open a public issue** for security problems. Report them privately through GitHub instead: go to the repository's **Security** tab and choose **Report a vulnerability**.

Include what you found, how to reproduce it, and what an attacker could do with it. You should get a reply within a week. Once a fix is released, you'll be credited in it unless you'd rather not be.

## Scope

Splatter runs entirely in the browser and has no backend, so the main risks are in how it handles untrusted data:

- imported roadmap files
- invite and reply codes, and `#join=` links
- changes sent by the other side of a live session
- data read back from IndexedDB

Examples of things worth reporting: script injection, prototype pollution, a malformed file or code that crashes or corrupts a roadmap, roadmap data or join codes leaking to a third party, and weaknesses in the security headers or the service worker cache.

Only the latest version on the `main` branch is supported.
