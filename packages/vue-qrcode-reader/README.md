# @vue-vapor-ports/vue-qrcode-reader

Vapor-mode port of [`vue-qrcode-reader`](https://github.com/gruhn/vue-qrcode-reader) **5.7.3**.

## Install

```bash
# download vue-vapor-ports-vue-qrcode-reader-1.0.0.tgz from the GitHub release
npm install ./vue-vapor-ports-vue-qrcode-reader-1.0.0.tgz vue
```

Runtime dependencies: `barcode-detector@2.2.2`, `webrtc-adapter@8.2.3`.

## Components

### QrcodeStream

```vue
<script setup vapor>
import { QrcodeStream } from '@vue-vapor-ports/vue-qrcode-reader'
</script>

<template>
  <QrcodeStream
    :constraints="{ facingMode: 'environment' }"
    :formats="['qr_code']"
    @detect="onDetect"
    @error="onError"
  />
</template>
```

Props:

| Prop | Type | Default |
|---|---|---|
| `constraints` | `MediaTrackConstraints` | `{ facingMode: 'environment' }` |
| `formats` | `BarcodeFormat[]` | `['qr_code']` |
| `paused` | `boolean` | `false` |
| `torch` | `boolean` | `false` |
| `track` | `(codes, ctx) => void` | `undefined` |

Events: `detect(detectedCodes)`, `camera-on(capabilities)`, `camera-off()`, `error(error)`.
Default slot: overlay rendered above the camera stream.

### QrcodeCapture

```vue
<QrcodeCapture :formats="['qr_code']" @detect="onDetect" />
```

Renders a file input (`accept="image/*"`, `capture="environment"`, `multiple`).

### QrcodeDropZone

```vue
<QrcodeDropZone :formats="['qr_code']" @detect="onDetect" @dragover="onDrag" @error="onError">
  <div>Drop a QR image here</div>
</QrcodeDropZone>
```

Accepts dropped files and `text/uri-list` URLs. Cross-origin URLs emit `DropImageFetchError`.

## Plugin

```js
import { createVaporApp } from 'vue'
import { VueQrcodeReader } from '@vue-vapor-ports/vue-qrcode-reader'

createVaporApp(App).use(VueQrcodeReader).mount('#app')
```

Registers `qrcode-stream`, `qrcode-capture` and `qrcode-drop-zone` globally.

## WASM hosting

`QrcodeStream` uses the upstream `barcode-detector`/`zxing-wasm` scanner. The package exports
`setZXingModuleOverrides` so the WASM file can be served locally:

```js
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'
import { setZXingModuleOverrides } from '@vue-vapor-ports/vue-qrcode-reader'

setZXingModuleOverrides({
  locateFile: (path, prefix) => path.endsWith('.wasm') ? wasmUrl : prefix + path,
})
```

## Browser requirements

Camera access requires a secure context (HTTPS or localhost) and browser permission.
`webrtc-adapter` shims are included, as in the upstream package.

## SSR

The package exports an SSR build via the `node` condition. Rendering the components on the server
produces the same video/canvas/input/drop-zone markup as upstream; camera startup only happens after
mount in the browser.

## Parity

Tested against `vue-qrcode-reader@5.7.3`: props/events/exports/plugin metadata, capture, drop zone
(file, multiple files, URL, cross-origin error), stream detection, pause/resume, constraints restart,
format changes, deduplication, track, torch, unmount, and all camera error classes, plus SSR.
See `tests/parity/reader.spec.js` and `tests/ssr/run-reader-ssr.mjs`.

## License

MIT. See the repository `NOTICE.md` and `LICENSE`.
