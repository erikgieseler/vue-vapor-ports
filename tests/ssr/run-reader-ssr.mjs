import assert from 'node:assert/strict'
import { parseHTML } from 'linkedom'
import { renderBoth } from './dist-reader/reader-ssr.js'

function canonical(html) {
  const { document } = parseHTML(`<div id="root">${html}</div>`)
  const root = document.querySelector('#root')

  const walker = document.createTreeWalker(root, 128)
  const comments = []
  while (walker.nextNode()) comments.push(walker.currentNode)
  comments.forEach((node) => node.remove())

  for (const element of [root, ...root.querySelectorAll('*')]) {
    if (element.hasAttribute('muted')) element.removeAttribute('muted')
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

const { ref, cand } = await renderBoth()
assert.equal(canonical(cand), canonical(ref))
console.log('QR reader SSR parity passed')
