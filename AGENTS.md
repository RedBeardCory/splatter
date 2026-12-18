# Agent instructions

## Splatter stays a client-side-only, static single-page app

This is a firm project rule. Everything runs in the user's browser, and the deployment is static files only:

- **No server-side code.** No backend, API routes, server functions, SSR or SSG that needs a server at request time, and no code in the Cloudflare Worker. `wrangler.jsonc` serves `dist/` as assets and must keep having no `main` script.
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
