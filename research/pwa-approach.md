# PWA approach for Vite 8 on GitHub Pages

Resolves [#3](https://github.com/jrga03/flip7/issues/3). Researched 2026-12-05.

## Recommendation

Use `vite-plugin-pwa@^2.0.0` with `generateSW` and `registerType: 'autoUpdate'`, set Vite `base: '/flip7/'`, deploy with the Vite docs' GitHub Pages workflow, and store the Session as JSON in `localStorage` (call `navigator.storage.persist()` once). A hand-written manifest plus service worker is possible but means hand-maintaining a precache list of hashed asset filenames and cache versioning; the plugin removes that for about 10 lines of config.

## 1. Is vite-plugin-pwa maintained and compatible with Vite 8?

Yes.

- Latest is `2.0.0`, published 2026-10-03; previous `1.3.0` on 2026-05-05 (`npm view vite-plugin-pwa time --json`). The repo is not archived and was last pushed 2026-12-01 (`gh api repos/vite-pwa/vite-plugin-pwa`).
- Peer deps of 2.0.0: `vite: ^3.1.0 || ^4.0.0 || ^5.0.0 || ^6.0.0 || ^7.0.0 || ^8.0.0`, `workbox-build: ^7.4.1`, `workbox-window: ^7.4.1`, `@vite-pwa/assets-generator: ^1.0.0 || ^2.0.0` (`npm view vite-plugin-pwa peerDependencies`).
- Vite 8 support was added in 1.3.0 ("Add vite 8 peer dependency support", [v1.3.0 release](https://github.com/vite-pwa/vite-plugin-pwa/releases/tag/v1.3.0)); 1.2.0 only allowed up to `^7.0.0`. The only breaking change in 2.0.0 is allowing `@vite-pwa/assets-generator ^2.0.0` as a peer ([v2.0.0 release](https://github.com/vite-pwa/vite-plugin-pwa/releases/tag/v2.0.0)).
- Vite latest is 8.4.1; 8.4.0 shipped 2026-11-26 (`npm view vite`).
- Verified locally: copying this repo's scaffold to a scratch directory, installing `vite-plugin-pwa@2.0.0` and running `vite build` with Vite 8.4.1 succeeded and printed `PWA v2.0.0 / mode generateSW / precache 5 entries`, emitting `dist/sw.js` and `dist/manifest.webmanifest`.
- Open issues to know about, none blocking for a plain SPA: [#912](https://github.com/vite-pwa/vite-plugin-pwa/issues/912) (Rolldown deprecation warning for `inlineDynamicImports`), [#940](https://github.com/vite-pwa/vite-plugin-pwa/issues/940) (only with `builder.sharedConfigBuild`, i.e. multi-environment builds), [#933](https://github.com/vite-pwa/vite-plugin-pwa/issues/933) (maintainers preparing a Workbox fork; `workbox-build` itself was last published 2026-05-04 at 7.4.1). The Workbox fork is a long-term watch item, not a reason to avoid the plugin today.

## 2. Config for the `/flip7/` base path

Only Vite `base` needs setting. The plugin derives the rest from it:

- `src/options.ts` sets `scope = options.scope || basePath` and the default manifest `start_url: basePath, scope` ([source](https://github.com/vite-pwa/vite-plugin-pwa/blob/main/src/options.ts)). The docs say the same: "a scope: ... the `vite-plugin-pwa` plugin will use the `Vite` base option to configure it" ([PWA Minimal Requirements](https://vite-pwa-org.netlify.app/guide/pwa-minimal-requirements.html)).
- Vite docs: deploying to `https://<USERNAME>.github.io/<REPO>/` means `base: '/<REPO>/'` ([Vite static deploy guide](https://vite.dev/guide/static-deploy.html#github-pages)).

Verified output of the scratch build with `base: '/flip7/'`:

```
manifest.webmanifest: {"name":"Flip 7 Scorer","short_name":"Flip 7","start_url":"/flip7/","display":"standalone",...,"scope":"/flip7/"}
registerSW.js: navigator.serviceWorker.register('/flip7/sw.js', { scope: '/flip7/' })
index.html: <link rel="manifest" href="/flip7/manifest.webmanifest">
```

Minimal config:

```ts
base: '/flip7/',
plugins: [
  react(),
  babel({ presets: [reactCompilerPreset()] }),
  VitePWA({
    registerType: 'autoUpdate',
    manifest: {
      name: 'Flip 7 Scorer',
      short_name: 'Flip 7',
      theme_color: '#ffffff',
      icons: [
        { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
      ],
    },
  }),
],
```

To be installable the manifest needs 192x192 and 512x512 icons, and `index.html` needs a description, `apple-touch-icon` and a `theme-color` meta matching the manifest ([PWA Minimal Requirements](https://vite-pwa-org.netlify.app/guide/pwa-minimal-requirements.html)). The scratch build had no icons, so it was not installable as-is.

## 3. Official GitHub Actions workflow

Vite's docs ship a maintained sample at [`docs/guide/static-deploy-github-pages.yaml`](https://github.com/vitejs/vite/blob/main/docs/guide/static-deploy-github-pages.yaml) (kept current by Renovate, per the file header). Set **Settings > Pages > Source** to **GitHub Actions** first. The workflow, at time of reading:

- triggers on push to `main` and `workflow_dispatch`
- permissions `contents: read`, `pages: write`, `id-token: write`; concurrency group `pages`
- one `deploy` job in environment `github-pages`: `actions/checkout@v7`, `actions/setup-node@v7` (`node-version: lts/*`, `cache: npm`), `npm ci`, `npm run build`, `actions/configure-pages@v6`, `actions/upload-pages-artifact@v5` with `path: ./dist`, `actions/deploy-pages@v5`
- actions are pinned by commit SHA with the major version in a comment

Latest releases checked with `gh release view`: checkout v7.0.1, setup-node v7.2.0, configure-pages v6.0.0, upload-pages-artifact v5.0.0, deploy-pages v5.0.1, which match the sample's majors. Copy the file verbatim into `.github/workflows/deploy.yml`.

## 4. Storage for one small Session object, and iOS eviction

`localStorage` fits. One small JSON object is far under the 5 MiB per-origin Web Storage limit, the API is synchronous, and it needs no library ([MDN: Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)). IndexedDB adds async code or a wrapper library for no gain at this size. Wrap writes in `try/catch` for `QuotaExceededError` (same MDN page).

iOS Safari eviction:

- Safari's 7-day cap deletes all script-writable storage (IndexedDB, LocalStorage, SessionStorage, service worker registrations and cache) after seven days of Safari use without user interaction on the site. But "Web applications added to the home screen are not part of Safari and thus have their own counter of days of use" and "We do not expect the first-party in such a web application to have its website data deleted" ([WebKit, 2020-03-24](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)). The counter counts days the app is used, so an installed app that sits unused does not lose data from this rule.
- The cap applies equally to localStorage and IndexedDB, so switching to IndexedDB gives no extra safety.
- Under storage pressure, best-effort data can still be evicted. `navigator.storage.persist()` exempts the origin, and WebKit "grants a request based on heuristics like whether the website is opened as a Home Screen Web App" ([WebKit, Updates to Storage Policy, 2023-08-10](https://webkit.org/blog/14403/updates-to-storage-policy/)). MDN's eviction section names IndexedDB and Cache but does not say explicitly whether `persist()` covers localStorage. WebKit evicts "on an origin basis: the data of an origin will be deleted as a whole" (same WebKit post), which suggests localStorage is covered too. UNCONFIRMED.
- UNCONFIRMED: whether the 2020 "not expected to be deleted" statement for home screen apps still holds exactly on current iOS. No newer WebKit post contradicting it was found, but none restating it either. MDN's Safari notes describe the 7-day rule and home screen quota without mentioning an exemption.
- UNCONFIRMED (not researched from a primary source): whether a home screen app shares storage with the same site opened in Safari. Assume it does not, so a session started in Safari will not appear in the installed app.

## Not verified

- Install and offline behaviour on a real iOS or Android device, and on the live GitHub Pages URL.
- The 2.0.0 package installed without peer warnings in the scratch build, but `npm i` output was only skimmed (tail).
- Context7 was not used; all facts came from npm, GitHub releases and source, Vite docs source, WebKit blog and MDN directly.
