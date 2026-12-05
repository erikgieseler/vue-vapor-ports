import assert from 'node:assert/strict'
import { parseHTML } from 'linkedom'
import { renderBoth } from './dist/qrcode-ssr.js'

function canonical(html) {
  const { document } = parseHTML(`<div id="root">${html}</div>`)
  const root = document.querySelector('#root')

  const walker = document.createTreeWalker(root, 128)
  const comments = []
  while (walker.nextNode()) comments.push(walker.currentNode)
  comments.forEach((node) => node.remove())

  for (const element of [root, ...root.querySelectorAll('*')]) {
    if (element.hasAttribute('style')) {
      const declarations = element
        .getAttribute('style')
        .split(';')
        .map((part) => part.trim())
        .filter(Boolean)
        .sort()
      element.setAttribute('style', declarations.join(';'))
    }
    const attrs = [...element.attributes].sort((a, b) => a.name.localeCompare(b.name))
    for (const attr of attrs) element.removeAttribute(attr.name)
    for (const attr of attrs) element.setAttribute(attr.name, attr.value)
  }

  return root.innerHTML
}

const image =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jm1sAAAAASUVORK5CYII='

const cases = [
  { renderAs: 'svg', value: 'SSR-CANVAS', id: 'ssr-default' },
  { renderAs: 'svg', value: 'SSR-CANVAS', id: 'ssr-gradient', gradient: true, gradientType: 'linear' },
  { renderAs: 'svg', value: 'SSR-CANVAS', id: 'ssr-radius', radius: 0.3, margin: 2 },
  { renderAs: 'svg', value: 'SSR-CANVAS', id: 'ssr-image', imageSettings: { src: image, width: 30, height: 30 } },
  {
    renderAs: 'svg',
    value: 'SSR-CANVAS',
    id: 'ssr-image-rounded',
    imageSettings: { src: image, width: 30, height: 30, excavate: true, borderRadius: 5 },
  },
  { renderAs: 'canvas', value: 'SSR-CANVAS', id: 'ssr-canvas' },
]

for (const props of cases) {
  const { ref, cand } = await renderBoth(props)
  assert.equal(canonical(cand), canonical(ref), JSON.stringify(props))
}

console.log(`SSR parity passed for ${cases.length} cases`)
