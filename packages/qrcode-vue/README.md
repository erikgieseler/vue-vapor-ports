# @vue-vapor-ports/qrcode-vue

Vapor-mode port of [`qrcode.vue`](https://github.com/scopewu/qrcode.vue) **3.11.1**.

## Install

```bash
# download vue-vapor-ports-qrcode-vue-1.0.0.tgz from the GitHub release
npm install ./vue-vapor-ports-qrcode-vue-1.0.0.tgz vue
```

Peer dependency: `vue@^3.6.0-0` (Vapor-capable).

## Usage

```vue
<script setup vapor>
import { ref } from 'vue'
import QrcodeVue from '@vue-vapor-ports/qrcode-vue'

const value = ref('https://example.com')
</script>

<template>
  <QrcodeVue :value="value" :size="220" level="H" render-as="svg" />
</template>
```

Named components:

```js
import QrcodeVue, { QrcodeCanvas, QrcodeSvg } from '@vue-vapor-ports/qrcode-vue'
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `value` | `string` | required | QR content |
| `size` | `number` | `100` | rendered size in px |
| `level` | `'L' \| 'M' \| 'Q' \| 'H'` | `'L'` | error correction |
| `background` | `string` | `'#fff'` | |
| `foreground` | `string` | `'#000'` | |
| `margin` | `number` | `0` | quiet zone, clamped to >= 0 |
| `imageSettings` | `ImageSettings` | `{}` | logo/image settings |
| `gradient` | `boolean` | `false` | |
| `gradientType` | `'linear' \| 'radial'` | `'linear'` | invalid falls back to radial, matching upstream |
| `gradientStartColor` | `string` | `'#000'` | |
| `gradientEndColor` | `string` | `'#fff'` | |
| `radius` | `number` | `0` | `0..0.5`, rounded modules |
| `id` | `string` | auto | custom SVG gradient/clip-path id |
| `renderAs` | `'canvas' \| 'svg'` | `'canvas'` | invalid falls back to canvas |

`ImageSettings`:

```ts
type ImageSettings = {
  src: string
  x?: number
  y?: number
  height?: number
  width?: number
  excavate?: boolean
  borderRadius?: number
  crossOrigin?: 'anonymous' | 'use-credentials' | ''
}
```

## Exposed methods

`QrcodeCanvas`, `QrcodeSvg` and the default wrapper expose:

```ts
toDataURL(type?: string, quality?: number): string | undefined
download(filename?: string): void
```

## SSR

The package exports a Node/SSR build via the `node` condition. In an SSR build, server-render the
component with `createVaporSSRApp` and `renderToString` from `vue/server-renderer`.

## Parity

Tested against `qrcode.vue@3.11.1`: prop metadata, canvas data URLs, SVG semantic DOM, SVG pixels,
reactive updates, exposed methods and SSR. See the repository root `README.md` and `tests/parity/qrcode.spec.js`.

## License

MIT. The QR encoder is Project Nayuki's QR Code generator library (MIT). See the repository
`NOTICE.md` and `LICENSE`.
