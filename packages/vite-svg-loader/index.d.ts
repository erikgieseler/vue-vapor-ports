declare module '@vue-vapor-ports/vite-svg-loader' {
  import type { Plugin } from 'vite'
  import type { Config } from 'svgo'
  function svgLoader(options?: {
    svgoConfig?: Config
    svgo?: boolean
    defaultImport?: 'url' | 'raw' | 'component'
  }): Plugin
  export default svgLoader
}

declare module '*.svg?component' {
  import type { FunctionalComponent, SVGAttributes } from 'vue'
  const src: FunctionalComponent<SVGAttributes>
  export default src
}

declare module '*.svg?url' {
  const src: string
  export default src
}

declare module '*.svg?raw' {
  const src: string
  export default src
}

declare module '*.svg?skipsvgo' {
  import type { FunctionalComponent, SVGAttributes } from 'vue'
  const src: FunctionalComponent<SVGAttributes>
  export default src
}
