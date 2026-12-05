# Vue Vapor Ports

**Repository:** https://github.com/erikgieseler/vue-vapor-ports  
**Release:** not published yet; planned with Vue 3.6.0 stable

Vapor-mode ports of three Vue libraries, with automated parity tests against the exact upstream releases.

| Upstream | Pinned version | Vapor package |
|---|---|---|
| [`qrcode.vue`](https://github.com/scopewu/qrcode.vue) | `3.11.1` | `@vue-vapor-ports/qrcode-vue` |
| [`vue-qrcode-reader`](https://github.com/gruhn/vue-qrcode-reader) | `5.7.3` | `@vue-vapor-ports/vue-qrcode-reader` |
| [`vite-svg-loader`](https://github.com/jpkleemans/vite-svg-loader) | `5.1.3` | `@vue-vapor-ports/vite-svg-loader` |

The ports target **Vue 3.6 Vapor Mode**. They are not drop-in replacements for VDOM applications:
qrcode.vue and vue-qrcode-reader components are Vapor components, and the SVG loader emits Vapor components.
Every package ships a Node/SSR build selected through the `node` export condition.

## What “parity” means here

Parity is measured against the pinned upstream versions above:

- full public API of those versions: components, named exports, props, events, slots, exposed methods, plugin installation and query parameters;
- browser behaviour under Chromium/Edge, including a fake-camera QR stream, file uploads, drag-and-drop, URL drops and camera errors;
- pixel-identical canvas/QR output and pixel-identical rendered SVG output;
- semantic DOM equality for SVG/HTML (comments inserted by Vapor's runtime and attribute order are not part of the public API and are ignored);
- server-side rendering equality through dedicated SSR builds.

The test suite uses the real upstream packages as the reference. It does not use snapshots copied from
the ports; both implementations are rendered next to each other and compared live.

### Known non-API differences

- Vapor inserts comment anchors (`<!--if-->`, slot anchors, SSR range markers) into the DOM. They are inert and are stripped by the semantic comparison.
- Attribute serialization order is browser/Vapor-dependent and is normalized in DOM comparisons.
- `qrcode.vue`'s canvas/image rendering is compared by canvas data URL; SVG rendering by semantic DOM and screenshot pixels.
- Browser coverage is automated Chromium/Edge coverage. Physical iOS/Safari devices are not part of CI; the camera code is a direct port of upstream including its browser shims.

## Download

The GitHub release will be created once Vue 3.6.0 is stable. It will contain:

- `vue-vapor-ports-source.zip` - complete source archive
- `vue-vapor-ports.bundle` - complete git repository (`git clone vue-vapor-ports.bundle vue-vapor-ports`)
- `vue-vapor-ports-qrcode-vue-1.0.0.tgz`
- `vue-vapor-ports-vue-qrcode-reader-1.0.0.tgz`
- `vue-vapor-ports-vite-svg-loader-1.0.0.tgz`
- `SHA256SUMS.txt`

The source ZIP is generated with `git archive HEAD` and contains exactly the Git-tracked files.
`npm run package` also runs `npm run check:release`, which rejects tokens, private keys, absolute
home paths and e-mail addresses in tracked files. A comma-separated `FORBIDDEN_TERMS` environment
variable adds project-specific terms to the same check.

## Packages

### `@vue-vapor-ports/qrcode-vue`

Full port of `qrcode.vue@3.11.1`:

- canvas and SVG rendering;
- `value`, `size`, `level`, `background`, `foreground`, `margin`, `imageSettings`, `gradient`, `gradientType`, `gradientStartColor`, `gradientEndColor`, `radius`, `id`, `renderAs`;
- logo/image clipping and excavation, gradients, rounded modules, custom SVG IDs;
- `QrcodeCanvas` and `QrcodeSvg` named exports and the default `QrcodeVue`;
- exposed `toDataURL()` and `download()`;
- SSR via a generated `index.ssr.js` and the `node` export condition.

```js
import { createVaporApp } from 'vue'
import QrcodeVue from '@vue-vapor-ports/qrcode-vue'

createVaporApp({
  render: () => h(QrcodeVue, { value: 'hello', size: 200 }),
}).mount('#app')
```

See [`packages/qrcode-vue/README.md`](packages/qrcode-vue/README.md).

### `@vue-vapor-ports/vue-qrcode-reader`

Full port of `vue-qrcode-reader@5.7.3`:

- `QrcodeStream`, `QrcodeCapture`, `QrcodeDropZone`;
- `QrcodeStream` props `constraints`, `formats`, `paused`, `torch`, `track` and events `detect`, `camera-on`, `camera-off`, `error`;
- the upstream camera task queue, per-browser `webrtc-adapter` shims, scanner deduplication, tracking layer and pause frame;
- file, drag-and-drop and URL scanning;
- the `VueQrcodeReader` plugin, `install`, `setZXingModuleOverrides`, `BarcodeFormat`, `DetectedBarcode` and error types;
- SSR via a generated `index.ssr.js` and the `node` export condition.

```js
import { createVaporApp } from 'vue'
import { VueQrcodeReader } from '@vue-vapor-ports/vue-qrcode-reader'

const app = createVaporApp(App)
app.use(VueQrcodeReader)
app.mount('#app')
```

Camera access requires a secure context (HTTPS or localhost). The package uses the upstream
`barcode-detector` + `zxing-wasm` stack and exports `setZXingModuleOverrides` so applications can
host the WASM asset themselves.

See [`packages/vue-qrcode-reader/README.md`](packages/vue-qrcode-reader/README.md).

### `@vue-vapor-ports/vite-svg-loader`

Port of `vite-svg-loader@5.1.3` that compiles SVGs to Vapor components.

```js
// vite.config.js
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import svgLoader from '@vue-vapor-ports/vite-svg-loader'

export default defineConfig({
  plugins: [vue(), svgLoader()],
})
```

Supports default imports, `?component`, `?skipsvgo`, `?raw`, `?url`, `svgo`/`svgoConfig` and
`defaultImport`. Style tags are preserved in client and SSR output. In SSR builds (`vite build --ssr`)
the loader emits `ssrRender` components automatically.

See [`packages/vite-svg-loader/README.md`](packages/vite-svg-loader/README.md).

## Repository layout

```text
packages/
  qrcode-vue/             Vapor QR renderer + qrcodegen
  vue-qrcode-reader/      Vapor camera/file/drop components
  vite-svg-loader/        Vite plugin (CJS + ESM)
tests/
  parity/                 Playwright parity tests against upstream
  unit/                   Node tests for the SVG loader
  ssr/                    SSR parity bundles and assertions
  apps/                   Browser fixtures (qrcode, reader, SVG)
  fixtures/               Generated QR image and fake-camera Y4M
scripts/                  Build, fixture and packaging helpers
```

## Test and build

Requirements: Node `>=22.17.0`, npm `>=11`, and Playwright's Chromium (installed in CI).

```bash
npm install
npm run typecheck
npm run check:release # tokens, keys, local paths, e-mails and forbidden terms
npm test              # builds packages, unit tests, SSR parity, browser parity
npm run test:preview  # rebuilds the test apps and repeats parity against vite preview
npm run test:all      # test + test:preview
```

On Windows the Playwright config uses the installed Edge channel. In CI (`CI=1`) it uses
Playwright's bundled Chromium; install it with `npx playwright install --with-deps chromium`.

The browser test suite generates a QR image and a 30-frame Y4M fake-camera video at runtime from
`scripts/generate-fixtures.mjs`; no large binary is committed.

## Evidence

The test suite compares:

- qrcode.vue: prop metadata, canvas data URLs over the complete prop matrix, SVG semantic DOM,
  SVG screenshots, reactive switching, exposed methods and downloads;
- vue-qrcode-reader: prop/emits/export/plugin metadata, capture, drop zone (file, multiple files, URL,
  cross-origin error), stream detection, pause/resume, restart, format changes, deduplication, track,
  torch, unmount and every camera error class;
- vite-svg-loader: raw/url output, default/`?component`/`?skipsvgo`, style tags, namespaces,
  class/style/data/click fallthrough, rendered SVG pixels, plugin options and SSR;
- all three packages: SSR output against the original packages.

See `playwright.config.js`, `playwright.preview.config.js`, `tests/ssr/run-and-assert.mjs`,
`tests/ssr/run-reader-ssr.mjs` and `tests/ssr/run-svg-ssr.mjs` for the exact cases.

## License and attribution

MIT. See [`LICENSE`](LICENSE) and [`NOTICE.md`](NOTICE.md). The ports are derived from the MIT-licensed
upstream projects listed above; the QR encoder in `packages/qrcode-vue/src/qrcodegen.ts` is
Project Nayuki's QR Code generator library.
