# Splatter

A simple, high-level roadmap planner that runs entirely in the browser. There is no backend: roadmaps are stored in the browser's IndexedDB, and live collaboration connects browsers directly with WebRTC.

## Running

```sh
npm install
npm run dev        # start the app at http://localhost:5173
npm test           # unit and component tests
npm run lint
npm run build      # production build in dist/ (static files, host anywhere)
```

## Deploying

`npm run build` writes plain static files to `dist/`. Any static host works, as long as unknown paths fall back to `index.html` and the rules in `public/_headers` (or their equivalent) are applied.

To deploy to Cloudflare Workers with `npm run deploy`, first copy the example config and set it up for your account:

```sh
cp wrangler.example.jsonc wrangler.jsonc   # git ignores wrangler.jsonc
```

By default it serves the app on `workers.dev`. The comments in the file show how to use a custom domain instead.

## Concepts

- **Chunks**: the timeline is split into weekly or fortnightly sprints. There are no start/end dates; a roadmap only has a starting month, used to draw an approximate month header and place milestones.
- **Epic > Feature > Activity**: each activity belongs to one team and spans one or more sprints. Its points are split evenly across those sprints unless you override the split.
- **Capacity**: story points per sprint per team (set it to the team's velocity). A team default applies unless overridden for a single sprint. Each cell turns amber above 80% and red above 100%.
- **Order**: activities under a feature (or in the ungrouped section) are listed in the order you give them. Drag the ⋮⋮ handle on a row up or down, or focus it and use the arrow keys (Home and End jump to the top and bottom). The order is shared by both groupings: grouped by team, it applies within each team. New activities go last, and activities saved before this existed keep their start-sprint order until you move one.
- **Dependencies**: an activity that starts before its predecessor finishes gets a red outline and a dashed red arrow.
- **Branches**: fork main to try a plan out, then commit it back. Items changed on both sides are shown as conflicts for you to resolve.
- **History**: every change is logged with author and time. Undo/redo (Ctrl+Z / Ctrl+Shift+Z) survive reloads.
- **Export / import**: a versioned JSON file (`schemaVersion`). Old files are upgraded through `src/exchange/migrations.ts`.
- **Offline and installable**: a service worker (`vite-plugin-pwa`) caches the built app, so it opens without a network and can be installed from the browser. Everything except live sharing works offline. A new version is downloaded in the background and only takes over when you click Reload in the prompt. App icons are made from `public/favicon.svg` at build time (`pwa-assets.config.ts`). Test it with `npm run build` and `npm run preview`: the dev server does not register the service worker.
- **Live sharing**: the host creates an invite code, the guest replies with a code, and the host pastes it. The host's copy is the source of truth. A public STUN server (Cloudflare by default, configurable in Preferences) helps peers find each other; it never sees roadmap data.

## Code layout

| Folder | Responsibility |
|---|---|
| `src/domain` | Types and pure rules: allocation, capacity, dependencies, sprint conversion, entity operations. No React. |
| `src/history` | Changes as entity diffs, plus undo/redo and the audit log. |
| `src/branching` | Fork/commit and the three-way merge. |
| `src/document` | The stored document: branches plus their history. |
| `src/persistence` | Repository interfaces and their IndexedDB implementations. |
| `src/exchange` | JSON export, import, validation and migrations. |
| `src/collaboration` | Connection codes, the WebRTC link, and the host/guest session protocol. |
| `src/state` | React providers and hooks that connect the UI to everything above. |
| `src/ui` | Components, grouped by screen or feature. |

Every edit goes through `perform(description, operation)`. The operation is a pure function from `src/domain/operations`. The provider diffs the roadmap before and after it to make a history entry. Undo, merge and live sharing all reuse that same change format.

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) to get started, and [SECURITY.md](SECURITY.md) to report a vulnerability. Splatter stays a client-side-only static app: please read [AGENTS.md](AGENTS.md) before proposing anything that would need a server.

## License

[MIT](LICENSE)
