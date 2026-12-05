# @vue-vapor-ports/vite-svg-loader

Vapor-mode port of [`vite-svg-loader`](https://github.com/jpkleemans/vite-svg-loader) **5.1.3**.

Loads SVG files as Vapor components.

## Install

```bash
# download vue-vapor-ports-vite-svg-loader-1.0.0.tgz from the GitHub release
npm install -D ./vue-vapor-ports-vite-svg-loader-1.0.0.tgz
npm install vue
```

## Setup

```js
// vite.config.js
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import svgLoader from '@vue-vapor-ports/vite-svg-loader'

export default defineConfig({
  plugins: [vue(), svgLoader()],
})
```

## Imports

```js
import Icon from './icon.svg'              // Vapor component (or defaultImport)
import Icon2 from './icon.svg?component'   // explicitly a component
import raw from './icon.svg?raw'           // raw file contents
import url from './icon.svg?url'           // URL/data URL handled by Vite
import Unoptimized from './icon.svg?skipsvgo'
```

Component usage:

```vue
<Icon class="icon" style="color: red" data-test="icon" @click="onClick" />
```

Fallthrough attributes, class/style merging and listeners are applied to the root `<svg>`.

## Options

```ts
type Options = {
  svgo?: boolean
  svgoConfig?: import('svgo').Config
  defaultImport?: 'url' | 'raw' | 'component'
}
```

The SVGO behavior and query handling match upstream 5.1.3. The loader preserves `<style>` elements
in both client and SSR output.

## SSR

When Vite builds with `--ssr`, the loader emits components with `ssrRender` and
`__ssrInlineRender`, so they can be rendered with `createVaporSSRApp` and `renderToString`.
No DOM access occurs during SSR.

## TypeScript

The package ships the upstream-style module declarations for `*.svg?component`, `*.svg?url`,
`*.svg?raw` and `*.svg?skipsvgo`.

## Parity

Tested against `vite-svg-loader@5.1.3`: raw/url output, default/`?component`/`?skipsvgo`, SVGO,
style tags, namespaces, class/style/data/listener fallthrough, rendered SVG pixels, plugin options,
client builds, preview builds and SSR.
See `tests/parity/svg.spec.js`, `tests/unit/loader.test.mjs` and `tests/ssr/run-svg-ssr.mjs`.

## License

MIT. See the repository `NOTICE.md` and `LICENSE`.
