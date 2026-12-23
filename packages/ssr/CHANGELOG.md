# @gyral/ssr

## 0.3.11

### Patch Changes

- @gyral/core@0.3.11

## 0.3.10

### Patch Changes

- 65a7dd5: Browser bundles built without Vite get no development code (gyral-gpr). Core's development
  checks were guarded by a flag that only Rollup-based bundlers (Vite) resolve across modules, so
  esbuild, webpack, Rspack, Parcel and Bun kept every check and the modules only they use as dead code in
  production: 17 to 19 KB minified in a small app, the template rule 15 element list, the
  undefined-tag watch and the skipped-view recheck included. `@gyral/core` now also ships a
  production build, `dist/prod/`, with that code removed when Gyral is built, and its exports send
  the `browser` condition there unless `development` is set. An esbuild bundle of gyral-rs's
  Askama client goes from 86,958 to 69,151 bytes. Development builds, Vite's output, and Node,
  Deno and Bun (which always load the full build, as before) are unchanged. For development
  checks in a non-Vite browser build, pass the `development` condition (esbuild:
  `conditions: ['development']`).

  `@gyral/ssr` finds core's hydration chunk in the production build too, so `clientAssets` and
  `renderPage` keep preloading it.

- a942b63: `@gyral/ssr` exports `SSR_PROTOCOL` (`1`), the embedded SSR protocol this release implements
  (gyral-uvj.1, ADR 0034). Nothing changes for apps that serve pages from Node, Deno, Bun or a
  worker. A server bundle run by an embedded host such as gyral-rs declares it with
  `globalThis.gyralBundleVersion = SSR_PROTOCOL`, and its build writes the same number to the
  manifest's `abi`, so a host that doesn't support the protocol refuses the bundle at startup.
  Protocol 1 is the bundle ABI 1 that Gyral 0.3.8 and later implement: from gyral-rs 0.8.0, a
  Gyral release that keeps the protocol (this one does) needs no new gyral-rs release, and only a
  protocol change, in a Gyral minor with an upgrade note, does.
- Updated dependencies [5cb7e66]
- Updated dependencies [467f293]
- Updated dependencies [87a29dd]
- Updated dependencies [65a7dd5]
- Updated dependencies [9ab416d]
  - @gyral/core@0.3.10

## 0.3.9

### Patch Changes

- 2bdaed3: `gyralDevServer` and `gyralDevMiddleware` now server-render an edited component on the next
  request (gyral-ejc). Before, an edit to a component module, or to a module it imports (a labels
  file), showed only after a restart: Vite ran the module again, but the server kept the first
  `define()` of each tag. The dev server now lets a later definition replace the spec, and the
  server renderer rebuilds that component, with its styles and CSP hashes. Production servers,
  tests and scripts keep the first definition, as before.
- Updated dependencies [7547000]
- Updated dependencies [4e9f962]
- Updated dependencies [9f424b5]
- Updated dependencies [2bdaed3]
- Updated dependencies [1c8ef8c]
- Updated dependencies [26b3782]
- Updated dependencies [74b5c5a]
- Updated dependencies [b2c15d1]
- Updated dependencies [014eec6]
  - @gyral/core@0.3.9

## 0.3.8

### Patch Changes

- 3e3200b: Gyral's packages take `@gyral/core` as a peer at their exact version (gyral-337.5, ADR 0033),
  so a package manager never installs a second core for them: the app's copy is used, and a
  mismatch shows at install time (pnpm reports the unmet peer, npm stops with ERESOLVE). Give
  every `@gyral/*` package the same version.

  Each package also checks core's version when it loads: another release throws G0016 in
  development, naming both versions, and logs the coded warning in production. A new guide,
  "Publishing a component library", says how third-party libraries list core: a caret peer, and
  public entry points only.

- fd34041: `gyral()` from `@gyral/core/vite` is Gyral's Vite plugin list: `plugins: [gyral(), mine()]`,
  with nothing to spread or merge (gyral-337.3). `gyralVitePreset()` still works through 0.3.x.
  In dev, the app's direct dependencies that use Gyral (a design system, a widget library) are
  pre-bundled with core, and `optimize: 'auto'` points Vite's startup scan at the modules that
  define components and at a Vitest browser project's tests, so Vite stops discovering their
  imports mid-run; it is on by default when Vite runs as a custom server.

  `gyralDevServer` builds the app once per server-module version, not per request, and
  `gyralDevMiddleware` (`@gyral/ssr/node`) runs the dev server inside an Express, Connect or
  Fastify server of your own (gyral-337.12).

- Updated dependencies [3e3200b]
- Updated dependencies [fd34041]
- Updated dependencies [8d5ebb4]
- Updated dependencies [6fa91db]
- Updated dependencies [44eba98]
- Updated dependencies [c765366]
- Updated dependencies [29bcfb1]
  - @gyral/core@0.3.8

## 0.3.7

### Patch Changes

- Updated dependencies [295c705]
- Updated dependencies [2c1f071]
- Updated dependencies [16ef016]
- Updated dependencies [3d21a73]
- Updated dependencies [1454ffe]
  - @gyral/core@0.3.7

## 0.3.6

### Patch Changes

- 1768b9d: Removed the empty `@gyral/ssr/hydrate` entry point. It exported nothing and was kept only so 0.2's `import '@gyral/ssr/hydrate'` still resolved; hydration is built into `@gyral/core`. Delete that import if an app still has it.
- Updated dependencies [893c4e7]
- Updated dependencies [820577b]
  - @gyral/core@0.3.6

## 0.3.5

### Patch Changes

- Updated dependencies [be8f8d1]
  - @gyral/core@0.3.5

## 0.3.4

### Patch Changes

- 449be68: `renderPage({ components })` no longer links a module twice. The components loader can import
  the client entry, so a component bundled into the entry preloaded the entry's whole graph after
  the body, repeating every `<link rel="modulepreload">` the head already wrote from
  `modulepreload`. The tail after the body now leaves out each module, stylesheet and script the
  page's head links (`modulepreload`, `stylesheets`, `scripts`), never links one of its own URLs
  twice, and keeps the order otherwise. This holds for `renderPage` (streamed or rendered to a
  string first), `renderToString` of a `page()`, and so for `prerender`, `productionServer` and
  `gyralDevServer` apps. Apps that filtered `components` against `modulepreload` to avoid the
  duplicates can pass both lists unchanged.
- Updated dependencies [340eae6]
  - @gyral/core@0.3.4

## 0.3.3

### Patch Changes

- Update the `@gyral/core` dependency to 0.3.3.

## 0.3.2

### Patch Changes

- Add `writeComponentStyleManifest({ root, clientDir, outFile, vite? })` to `@gyral/ssr/static`.
  It runs after the client build, imports the app's component modules in a separate build-time
  Node process, and writes their real `<style>` hashes to a JSON file.
- Add `componentStyleHashes` to `CspOptions`. A server that only builds the
  `Content-Security-Policy` header can pass the hashes from that JSON file instead of importing
  every component module, and keep a strict CSP.
- Update the `@gyral/core` dependency to 0.3.2.

## 0.3.1

### Patch Changes

- `renderPage` produces pull-based chunks from synchronous rendering. Load data before
  rendering; status and headers are final before the first byte. Component failures can
  render a fallback without a seed, or fail the response under `onError: 'throw'`.
- Automatic components load only the modules a page renders, including folded/entry-owned
  modules. Client assets include hashed stylesheets and preloads; shared head data supports
  canonical URLs, JSON-LD, media-qualified metadata and pre-stylesheet head scripts.
- CSP supports hashed server style attributes and invalidates cached policies when component
  registration changes. Forms redact secrets and support validation/refilling and JSON-only
  rejection responses.
- `@gyral/ssr/node` supplies `toNodeListener` with request context and `gyralDevServer`.
  Node request bodies, response cancellation and keep-alive paths are handled correctly.
- Production serving handles HEAD, malformed asset escapes, content types, cache headers,
  immutable hashed assets, response hooks and server-rendered fallback routes.
- Use `renderPage`, `clientAssetsFromManifest` and the production/static helpers; redundant
  low-level public APIs are removed. Update core to 0.3.1 and read the
  [migration guide](https://github.com/gyraljs/gyral/blob/main/docs/references/migrating-0.3.0-to-0.3.1.md).

## 0.3.0

### Minor Changes

- 595e1c4: `renderPage({ csp })` also takes `contentSecurityPolicy()`'s options (`{ directives, styles? }`)
  and builds the `Content-Security-Policy` header when the page renders, so components whose
  modules were imported after startup get their `<style>` hashes too (a policy built earlier
  silently lacked them, and the browser blocked those styles). `styles` defaults to the page's
  own; the header is cached per options object until another component registers.
  `contentSecurityPolicy()` stays for static use; in development `renderPage` warns when a header
  it is given lacks a registered component's hash. `@gyral/core/server` adds `styleHashSync()`
  (the CSP hash, synchronously: a small SHA-256 in JavaScript), `componentStyles()` and
  `development`. The `create-gyral` ssr template uses `csp: {}`.
- 7d5b529: Server-rendered pages preload what hydration needs. `clientAssetsFromManifest(manifest, entry)`
  (`@gyral/ssr/static`) reads Vite's build manifest and returns the entry URL plus `modulepreload`:
  the entry's static imports and `@gyral/core`'s lazily loaded hydration chunk (the app's own lazy
  chunks stay lazy). `page()`/`renderPage({ modulepreload })` writes a `<link rel="modulepreload">`
  for each before the module scripts, and `productionServer` passes `modulepreload` to
  `createApp` next to `clientEntry`. The `ssr` template of `create-gyral` uses it.
- 1432983: Route chunks can be preloaded too. `clientAssets(manifest, entry, also)` and
  `clientAssetsFromManifest(path, entry, also)` take manifest keys of modules a page imports lazily
  (a route's `src/routes/product.ts`) and add them, with their static imports, to `modulepreload`;
  `productionServer` gives `createApp` a `preload(modules)` that returns the page's list with them
  (cached per list).
- d3f540a: Gyral's own view layer replaces Lit (ADR 0018). No Gyral package depends on Lit any more, and
  `@gyral/core` has no runtime dependencies. Upgrade guide with before/after code:
  [docs/references/migrating-0.2-to-0.3.md](https://github.com/gyraljs/gyral/blob/main/docs/references/migrating-0.2-to-0.3.md).

  - **`@gyral/core`:** `define()` returns a plain `HTMLElement` subclass rendered by one global
    scheduler; `await settled()` replaces `el.updateComplete`. `html`, `css` and `nothing` are
    Gyral's own; new are `each(items, key, row, pick?)` (keyed lists with pure rows),
    `intents<Msg>()`, `raw()`, `defineHook()` (the hooks `invalid` and `labelledBy` keep their call
    sites) and `HydrationMismatch`. Props are declared with `prop.string/number/boolean/json/value`
    over Standard Schema: attributes are kebab-case by default and always validated. Form state
    uses plain bindings (`value=${v}`, `?checked=${v}`, `<textarea>${v}</textarea>`), written
    only when the model's value changes, so other renders keep the user's edits. Removed:
    `svg`, `classMap`, `styleMap`, `unsafeCSS` (interpolate in `css`), `repeat`, `keyed`, `live`,
    `liveBoolean`, `textarea()`, `textareaMarkup`, `directive`/`ElementDirective`,
    `defineStoresProvider`, `HIDDEN_MARKER`, `HYDRATE_KEY`, `CSSStyleSheet` in `styles`, and
    `LIT_PACKAGES`/`LIT_PREBUNDLE` from `@gyral/core/vite`. `gyralVitePreset()` now runs the
    template compiler in `vite build` (rule errors fail the build). Server rendering is
    `@gyral/core/server`; hydration is built in: each server-rendered component adopts its DOM in
    place on its own, mismatches throw `HydrationMismatch` in development and re-render just that
    component in production, and islands may sit anywhere.
  - **`@gyral/ssr`:** renders with `@gyral/core/server` (synchronous, no DOM shim). `serverHtml` is
    gone (use core's `html`); `contentSecurityPolicy()` allows components' `<style>` by hash, so
    `style-src` needs no `'unsafe-inline'`. A template that writes children inside a light
    component's tag is an error. `@gyral/ssr/hydrate` is kept as an empty entry; remove the import.
  - **`@gyral/testing`:** `hydrated()` waits for `settled()` and takes `{ releaseIslands }`; it no
    longer awaits other elements' `updateComplete`, and `mountSsr` no longer ignores Lit's console
    banner.
  - **`@gyral/devtools`:** the panel renders with the new view layer; no Lit peer.
  - **`create-gyral`:** the templates install no Lit packages and no `lit-html` override.

### Patch Changes

- 2cc2704: `clientAssets()` and `clientAssetsFromManifest()` list the entry chunk first in `modulepreload`
  whenever anything else is preloaded, so route chunks added with `also` (or `productionServer`'s
  `preload()`) can no longer delay the entry on HTTP/1.1. Pages that preload nothing are unchanged.
- Updated dependencies [fe849f8]
- Updated dependencies [595e1c4]
- Updated dependencies [49ff2ad]
- Updated dependencies [9c6c8bd]
- Updated dependencies [ca68fe8]
- Updated dependencies [784bd2f]
- Updated dependencies [8803ef3]
- Updated dependencies [6971fbe]
- Updated dependencies [b2ae8e5]
- Updated dependencies [d3f540a]
  - @gyral/core@0.3.0

## 0.2.0

### Minor Changes

- 74054b3: Smaller and faster, with no public API change:

  - **No Effect.** The command interpreter is now plain TypeScript with no runtime dependencies,
    so `@gyral/core` depends only on Lit. An empty app drops from about 49 KiB to about 11 KiB
    gzipped, starts faster and uses less memory; rendering speed is unchanged (ADR 0015).
  - **Template whitespace minification.** `html` and `svg` remove indentation whitespace between
    tags (once per template, on server and client alike), so lists build far fewer DOM nodes and
    bulk list updates are 9–22% faster. Inline spacing is kept as one space; `<pre>`,
    `<textarea>`, `<script>`, `<style>`, attributes and comments are unchanged. For exact
    whitespace under CSS `white-space: pre*`, use `html` from `lit`.
  - **lit-html leak guidance.** lit-html 3.3.1 and later leak a comment node per removed
    `repeat()` item (lit/lit#5298). Development builds warn once when an affected version is
    loaded; pin lit-html to 3.3.0 with an override until it is fixed upstream
    (docs/references/consumer-setup.md). New `create-gyral` apps are pinned.

### Patch Changes

- a7275e8: Copyright and package author are Mike Zupper.
- Updated dependencies [a7275e8]
- Updated dependencies [fa0156a]
- Updated dependencies [74054b3]
  - @gyral/core@0.2.0

## 0.1.0

### Minor Changes

- 8b5f5ca: First public release.

### Patch Changes

- Updated dependencies [8b5f5ca]
  - @gyral/core@0.1.0
