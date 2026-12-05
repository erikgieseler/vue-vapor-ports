# Test Report

**Date:** 2026-12-05  
**Node:** 24.14.1  
**npm:** 11.11.0  
**Vue:** 3.6.0-rc.18  
**Vite:** 8.4.1  
**TypeScript:** 7.0.2  
**Browser (local):** Microsoft Edge, headless, Playwright 1.65.2  
**CI browser:** Playwright Chromium (see `.github/workflows/ci.yml`)  
**Repository:** https://github.com/erikgieseler/vue-vapor-ports  
**Release:** not published yet; planned with Vue 3.6.0 stable

## Reference versions

| Package | Reference | Candidate |
|---|---|---|
| qrcode.vue | 3.11.1 | `@vue-vapor-ports/qrcode-vue` 1.0.0 |
| vue-qrcode-reader | 5.7.3 | `@vue-vapor-ports/vue-qrcode-reader` 1.0.0 |
| vite-svg-loader | 5.1.3 | `@vue-vapor-ports/vite-svg-loader` 1.0.0 |

## Dependency policy

The three upstream packages are already at their latest releases. Their runtime dependencies are
part of the tested behavior and therefore stay on the exact upstream versions:

| Dependency | Version | Why |
|---|---:|---|
| `barcode-detector` | 2.2.2 | exact dependency of `vue-qrcode-reader@5.7.3` |
| `webrtc-adapter` | 8.2.3 | exact dependency of `vue-qrcode-reader@5.7.3` |
| `zxing-wasm` | 1.1.3 | dependency of `barcode-detector@2.2.2` |
| `svgo` | 3.3.5 | `vite-svg-loader@5.1.3` uses SVGO 3; SVGO 4 changes SVG output |

Those pins are not arbitrary. Updating to the next majors was tested locally and breaks parity:
`svgo@4` emits an additional `viewBox`, and `barcode-detector@3` replaces the scanner stack that the
reference package uses. The port keeps the reference behavior instead.

Build and test tooling uses the latest releases:

| Tool | Version |
|---|---:|
| `vite` | 8.4.1 |
| `typescript` | 7.0.2 |
| `@types/node` | 26.6.11 |
| `@types/emscripten` | 1.41.6 |
| `@vitejs/plugin-vue` | 6.1.1 |
| `@playwright/test` | 1.65.2 |
| `linkedom` | 0.18.15 |
| `pixelmatch` | 8.0.0 |
| `debug` | 4.4.3 |

`vue` and `@vue/compiler-sfc` stay on `3.6.0-rc.18`, the newest Vapor-capable release. The npm
`latest` tag is still `3.5.47`, which has no Vapor mode.

Packaging uses `git archive HEAD` and `npm pack`; no archive library is needed. The source ZIP
therefore contains exactly the files tracked by Git, never untracked files or generated output.

## Commands

```bash
npm run typecheck
npm run check:release
npm test
npm run test:preview
npm run package
```

`npm test` runs package builds, type checking, fixture generation, unit tests, SSR parity and the
development-server browser suite. `npm run test:preview` rebuilds the test apps and repeats the
browser suite against `vite preview` production output.

## Results

| Check | Result |
|---|---|
| TypeScript consumer usage | pass |
| Release safety scan (tokens, keys, paths, emails, forbidden terms) | pass |
| Unit tests (`tests/unit`) | 10/10 pass |
| Packaged SSR entries load in plain Node ESM | pass |
| qrcode SSR parity | 6/6 cases pass |
| vue-qrcode-reader SSR parity | pass |
| vite-svg-loader SSR parity | pass |
| Browser parity, dev servers | **28/28 pass** |
| Browser parity, production preview | **28/28 pass** |
| Packed tarball consumer: install + typecheck | pass |
| Packed tarball consumer: Vite client build | pass |
| Packed tarball consumer: Vite SSR build + render | pass |
| Source ZIP and npm tarballs produced | pass |
| Source ZIP equals Git HEAD and is deterministic | pass |

Browser suite breakdown:

- qrcode.vue: 8 tests
- vue-qrcode-reader: 16 tests
- vite-svg-loader: 4 tests

The browser suite covers:

- qrcode: prop metadata, canvas data URL equality across the full prop matrix, SVG semantic DOM,
  SVG screenshot pixels, renderAs switching, reactive changes, attributes/class/style/click
  fallthrough, automatic ID uniqueness, exposed `toDataURL`/`download`, SSR;
- reader: prop/emits/exports/plugin metadata, capture, multiple capture files, format filters,
  drop zone with dragover/file/URL/cross-origin/multiple-file/file+URL, stream detection,
  pause/resume, startup paused, constraints restart, format change rescans, deduplication,
  tracking canvas equality, torch constraints, unmount, overconstrained/timeout/permission/API/
  insecure-context errors, slots, SSR;
- SVG loader: raw/url equality, default/`?component`/`?skipsvgo`, SVGO, single and multiple style
  tags, namespaces, class/style/data/click fallthrough, rendered SVG pixels, SSR, options;
- packed package consumer: Vapor app using all three packed tarballs passes type checking, builds
  for the browser, and builds and renders through Vite SSR.

## Build outputs

| Artifact | Size |
|---|---:|
| qrcode-vue client | 27.50 kB (gzip 8.17 kB) |
| qrcode-vue SSR | 37.50 kB |
| vue-qrcode-reader client | 12.39 kB (gzip 4.39 kB) |
| vue-qrcode-reader SSR | 17.23 kB |
| qrcode test app | 139.81 kB (gzip 48.08 kB) |
| reader test app | 249.24 kB (gzip 86.07 kB) + 952.01 kB WASM |
| SVG reference test app | 72.45 kB (gzip 27.95 kB) |
| SVG candidate test app | 55.29 kB (gzip 20.16 kB) |
| consumer client app built from tarballs | 136.06 kB (gzip 47.83 kB) |
| consumer SSR app built from tarballs | 616.68 kB (gzip 154.47 kB) |

## Comparison rules

Canvas output is compared as exact `canvas.toDataURL()` strings. SVG/HTML output is compared as
semantic DOM after removing runtime comment anchors, sorting attributes, and normalizing style
declaration order/whitespace. Rendered SVG output is additionally compared pixel-by-pixel with
`pixelmatch` (threshold 0.1, zero mismatches required).

These normalizations are not masking API differences: comment anchors are Vapor runtime
implementation details, and attribute order/style formatting are not part of the upstream API.
All observable elements, attributes, text, path data, styles, event results and exposed methods are
compared.

## Residual risk

- Automated browser coverage is Chromium/Edge. Physical Safari/iOS devices and real cameras are not
  part of CI. The camera implementation is a direct port of upstream 5.7.3 including its browser
  shims, but device-specific behavior cannot be proven by this test suite.
- `zxing-wasm` decoding quality depends on the upstream WASM engine; the tests use a generated,
  high-contrast QR image and a generated fake-camera video.
- The packages target Vue 3.6 Vapor Mode. They are not intended to be mounted as VDOM components in
  a Vue 3.5 application.
- `npm audit` reports zero vulnerabilities. Packaging uses `git archive HEAD` and `npm pack`, so
  the source ZIP contains exactly the tracked files and no untracked local files.

## Reproducing

```bash
npm install
npm test
npm run test:preview
```

On CI, install the browser first:

```bash
npx playwright install --with-deps chromium
```
