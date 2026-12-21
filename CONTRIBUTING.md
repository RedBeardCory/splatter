# Contributing to Splatter

Thanks for your interest in improving Splatter. Bug reports, ideas and pull requests are all welcome.

## Getting set up

You need Node.js 22 or later.

```sh
npm install
npm run dev        # http://localhost:5173
```

Before you open a pull request, make sure these all pass (CI runs them too):

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

The [README](README.md) explains the main concepts and how the code is laid out.

## The one firm rule: no servers

Splatter is a client-side-only, static single-page app. Everything runs in the browser, roadmaps are stored in IndexedDB, and live sharing is peer-to-peer over WebRTC. That means **no backend, no accounts, no hosted database, and no signalling, relay or sync server**. [AGENTS.md](AGENTS.md) has the details.

If your idea seems to need a server, open an issue first so we can look for a client-side way to do it (a file export instead of a database, WebRTC instead of a sync server, and so on).

## Pull requests

- Keep each PR focused on one change, and explain what it does and why.
- Add or update tests for behaviour you change.
- Update the README if you change how a feature works.
- Changes to the export format need a `schemaVersion` bump and a migration in `src/exchange/migrations.ts`, so old files still import.
- Fill in the **Security review** section of the PR template. Treat imported files, IndexedDB contents, invite and reply codes, `#join=` links and live-session messages as untrusted input. Don't add new third-party requests, scripts or fonts without discussing them first.
- New dependencies should be needed, well known and maintained. Say what `npm audit` reports.

## Reporting bugs and asking for features

Use the issue templates. For anything security-related, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
