# Agent instructions

## Splatter stays a client-side-only, static single-page app

This is a firm project rule. Everything runs in the user's browser, and the deployment is static files only:

- **No server-side code.** No backend, API routes, server functions, SSR or SSG that needs a server at request time, and no code in the Cloudflare Worker. `wrangler.example.jsonc` (and the local `wrangler.jsonc` copied from it) serves `dist/` as assets and must keep having no `main` script.
- **No server-side data.** Roadmaps and preferences live in the browser (IndexedDB). There are no accounts, databases or storage owned by the project (KV, D1, R2, Durable Objects, Supabase, Firebase and the like).
- **Collaboration stays peer-to-peer.** Live sharing connects browsers directly over WebRTC, with codes swapped by hand or by QR. The public STUN server only helps peers find each other and never sees roadmap data. Don't add a signalling, relay or sync server.
- **Static hosting only.** `npm run build` must produce files that work on any static host. Server config is limited to static rules such as `public/_headers` and single-page-app fallback.
- **Build-time tooling is fine.** Vite plugins, code generation and the PWA service worker run at build time or in the browser, so they're allowed.

### Before building a feature

If a request would need any of the above (a backend, server-side storage or processing, user accounts or login, server-sent email or notifications, a hosted sync or relay service, secret API keys, scheduled jobs, or calling a third-party API that needs a secret or won't accept requests from a browser), **stop and warn the user before writing any code**. Explain which part conflicts with the static SPA rule and suggest a client-side alternative if there is one, for example:

- local storage or a file export instead of a database
- WebRTC peer-to-peer instead of a sync server
- the browser's Notifications API instead of server push
- a file the user downloads instead of a server-generated report

Only go ahead with the server-side approach if the user explicitly decides to change this rule, and then update this file to match.

## Security review before every pull request

Before creating a pull request, always do a security review of the code the pull request changes, and fix what it finds first:

1. **Run the review.** Use the `security-review` skill (`/security-review`) on the branch's changes. If it isn't available, review the diff (`git diff main...HEAD`) yourself against the checklist below.
2. **Fix real problems before opening the PR.** Don't open it with known issues. If a finding is a judgement call or can't be fixed in this change, don't hide it: list it in the PR description.
3. **Say what was covered.** Add a short "Security review" section to the PR description: what was reviewed, what was found and fixed, and anything left open. If nothing was found, say so.

Things to check in this project:

- **Untrusted data.** Imported files, anything read back from IndexedDB, invite and reply codes, `#join=` links, and every change a live-session guest sends are untrusted. They must be validated before use (see `src/exchange/validate.ts` and `src/persistence/storedDocument.ts`), bounded in size, and never trusted for keys such as `__proto__` or `constructor` (see `src/shared/ownKeys.ts`).
- **Injection.** No `dangerouslySetInnerHTML`, `innerHTML`, `eval` or `new Function`, and no building HTML or URLs from user text. Names and colours from imported or shared data are rendered as text or validated values only.
- **Secrets and privacy.** No keys, tokens or credentials in the code, config or tests. Roadmap data and join codes stay out of URLs sent to a server (the join code lives in the URL fragment), logs and third-party requests.
- **Network.** No new outbound requests or third-party scripts, fonts or analytics unless the user asked for them. WebRTC and the STUN server stay as described above.
- **Dependencies.** Each new package is needed, maintained and well known. Check `npm audit` and say in the PR what it reports.
- **Hosting and headers.** Don't loosen `public/_headers` (framing, content type sniffing, referrer policy). The service worker must not cache anything that is private or per-user.
