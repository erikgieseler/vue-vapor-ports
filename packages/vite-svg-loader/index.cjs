const fs = require('fs').promises
const { compileTemplate } = require('vue/compiler-sfc')
const { optimize: optimizeSvg } = require('svgo')
const _debug = require('debug')

const debug = _debug('vite-svg-loader')
const SVG_NS = 'http://www.w3.org/2000/svg'

const stylePattern = /<style\b([^>]*)>([\s\S]*?)<\/style>/gi

function parseAttributes(source) {
  const attrs = {}
  const pattern = /([^\s=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g
  let match
  while ((match = pattern.exec(source))) {
    attrs[match[1]] = match[2] ?? match[3] ?? match[4] ?? ''
  }
  return attrs
}

function extractStyles(svg) {
  const styles = []
  const source = svg.replace(stylePattern, (_match, rawAttrs, content) => {
    const index = styles.length
    styles.push({ attrs: parseAttributes(rawAttrs.trim()), content })
    return `<g data-vapor-svg-style="${index}"></g>`
  })
  return { source, styles }
}

function clientStyleRuntime(styles) {
  return `const __svgStyles = ${JSON.stringify(styles)}\n` +
    `function __applySvgStyles(root) {\n` +
    `  for (let i = 0; i < __svgStyles.length; i++) {\n` +
    `    const marker = root.querySelector('[data-vapor-svg-style="' + i + '"]')\n` +
    `    if (!marker) continue\n` +
    `    const style = document.createElementNS(${JSON.stringify(SVG_NS)}, 'style')\n` +
    `    for (const [name, value] of Object.entries(__svgStyles[i].attrs)) style.setAttribute(name, value)\n` +
    `    style.textContent = __svgStyles[i].content\n` +
    `    marker.replaceWith(style)\n` +
    `  }\n` +
    `}\n`
}

function ssrStyleRuntime(styles) {
  const escape = (value) => String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')

  const styleHtml = styles.map(({ attrs, content }) => {
    const attributes = Object.entries(attrs)
      .map(([name, value]) => ` ${name}="${escape(value)}"`)
      .join('')
    return `<style${attributes}>${content}</style>`
  })

  return `const __svgStyles = ${JSON.stringify(styles)}\n` +
    `const __svgStyleHtml = ${JSON.stringify(styleHtml)}\n` +
    `function __svgSsrRender(_ctx, _push, _parent, _attrs) {\n` +
    `  const chunks = []\n` +
    `  ssrRender(_ctx, (chunk) => chunks.push(chunk), _parent, _attrs)\n` +
    `  let html = chunks.join('')\n` +
    `  for (let i = 0; i < __svgStyleHtml.length; i++) {\n` +
    `    html = html.replace('<g data-vapor-svg-style="' + i + '"></g>', __svgStyleHtml[i])\n` +
    `  }\n` +
    `  _push(html)\n` +
    `}\n`
}

module.exports = function svgVaporLoader(options = {}) {
  const { svgoConfig, svgo, defaultImport } = options
  const svgRegex = /\.svg(\?(raw|component|skipsvgo))?$/

  return {
    name: 'svg-loader',
    enforce: 'pre',

    async load(id, loadOptions) {
      if (!id.match(svgRegex)) {
        return
      }

      const [path, query] = id.split('?', 2)
      const importType = query || defaultImport

      if (importType === 'url') {
        return
      }

      let svg
      try {
        svg = await fs.readFile(path, 'utf-8')
      } catch (ex) {
        debug(
          '\n',
          `${id} couldn't be loaded by vite-svg-loader, fallback to default loader`,
        )
        return
      }

      if (importType === 'raw') {
        return `export default ${JSON.stringify(svg)}`
      }

      if (svgo !== false && query !== 'skipsvgo') {
        svg = optimizeSvg(svg, {
          ...svgoConfig,
          path,
        }).data
      }

      const { source, styles } = extractStyles(svg)
      const ssr = Boolean(loadOptions?.ssr)

      const { code, errors } = compileTemplate({
        id: JSON.stringify(id),
        source,
        filename: path,
        transformAssetUrls: false,
        vapor: true,
        ssr,
        compilerOptions: ssr ? { ssr: true, cssVars: [] } : undefined,
      })

      if (errors.length) {
        throw new Error(
          `vite-svg-loader: failed to compile ${id}: ${errors
            .map((error) =>
              error instanceof Error ? error.message : String(error),
            )
            .join(', ')}`,
        )
      }

      if (ssr) {
        if (!styles.length) {
          return `${code}\n` +
            `export default {\n` +
            `  __vapor: true,\n` +
            `  __ssrInlineRender: true,\n` +
            `  setup() { return ssrRender }\n` +
            `}\n`
        }
        return `${code}\n${ssrStyleRuntime(styles)}` +
          `export default {\n` +
          `  __vapor: true,\n` +
          `  __ssrInlineRender: true,\n` +
          `  setup() { return __svgSsrRender }\n` +
          `}\n`
      }

      return `${code}\n${clientStyleRuntime(styles)}` +
        `export default {\n` +
        `  __vapor: true,\n` +
        `  setup() {\n` +
        `    const root = render({}, {}, () => {}, {}, {})\n` +
        `    __applySvgStyles(root)\n` +
        `    return root\n` +
        `  }\n` +
        `}\n`
    },
  }
}

module.exports.default = module.exports
