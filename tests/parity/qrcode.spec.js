import { test, expect } from '@playwright/test'
import pixelmatch from 'pixelmatch'
import { PNG } from 'pngjs'

const IMAGE_SRC =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jm1sAAAAASUVORK5CYII='

const CANVAS_CASES = [
  {},
  { size: 200, margin: 4, level: 'H', background: '#f0f0f0', foreground: '#333333' },
  { gradient: true, gradientType: 'linear', gradientStartColor: '#ff0000', gradientEndColor: '#00ff00' },
  { gradient: true, gradientType: 'radial', gradientStartColor: '#ff0000', gradientEndColor: '#00ff00' },
  { radius: 0.3 },
  { radius: 0.5, margin: 2, size: 180 },
  { imageSettings: { src: IMAGE_SRC, width: 30, height: 30 } },
  {
    imageSettings: {
      src: IMAGE_SRC,
      width: 30,
      height: 30,
      excavate: true,
      borderRadius: 5,
    },
  },
  { level: 'INVALID', margin: -4, renderAs: 'invalid' },
]

const SVG_CASES = [
  {},
  { size: 200, margin: 4, level: 'H', background: '#f0f0f0', foreground: '#333333' },
  {
    gradient: true,
    gradientType: 'linear',
    gradientStartColor: '#ff0000',
    gradientEndColor: '#00ff00',
    id: 'gradient-linear',
  },
  {
    gradient: true,
    gradientType: 'radial',
    gradientStartColor: '#ff0000',
    gradientEndColor: '#00ff00',
    id: 'gradient-radial',
  },
  { radius: 0.3 },
  { radius: 0.5, margin: 2 },
  {
    imageSettings: { src: IMAGE_SRC, width: 30, height: 30 },
    id: 'image',
  },
  {
    imageSettings: {
      src: IMAGE_SRC,
      width: 30,
      height: 30,
      excavate: true,
      borderRadius: 5,
    },
    id: 'image-rounded',
  },
  {
    imageSettings: {
      src: IMAGE_SRC,
      width: 30,
      height: 30,
      x: 10,
      y: 20,
      crossOrigin: 'anonymous',
    },
    id: 'image-positioned',
  },
  { gradient: true, gradientType: 'diagonal', id: 'gradient-invalid' },
  { imageSettings: { src: IMAGE_SRC }, id: 'image-default-size' },
  { imageSettings: { src: IMAGE_SRC, excavate: true, borderRadius: -5 }, id: 'image-negative-radius' },
  { renderAs: 'svg', gradient: true, gradientType: 'linear' },
  { value: 'QRCODE.VUE LOVE', level: 'M', id: 'path-m' },
  { value: 'QRCODE.VUE LOVE', level: 'H', id: 'path-h' },
  { value: '', id: 'empty' },
  { value: 'a'.repeat(500), id: 'long' },
  { level: 'INVALID', margin: -4, radius: 0.9, id: 'invalid' },
]

async function setCase(page, props) {
  await page.evaluate((value) => window.setQrCase(value), props)
}

async function patchCase(page, props) {
  await page.evaluate((value) => window.patchQrCase(value), props)
}

async function canonicalDataUrl(page, dataUrl) {
  return page.evaluate((url) => {
    const source = decodeURIComponent(url.split(',')[1]).replace(/^<\?xml[^>]*\?>/, '')
    const root = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_COMMENT)
    const comments = []
    while (walker.nextNode()) comments.push(walker.currentNode)
    comments.forEach((node) => node.remove())
    for (const element of [root, ...root.querySelectorAll('*')]) {
      const attrs = [...element.attributes].sort((a, b) => a.name.localeCompare(b.name))
      for (const attr of attrs) element.removeAttribute(attr.name)
      for (const attr of attrs) element.setAttribute(attr.name, attr.value)
    }
    return root.outerHTML
  }, dataUrl)
}

async function read(page) {
  return page.evaluate(() => window.readQr())
}

async function readCanonicalSvg(page) {
  return page.evaluate(() => {
    const normalize = (root) => {
      const clone = root.cloneNode(true)
      const walker = document.createTreeWalker(clone, NodeFilter.SHOW_COMMENT)
      const comments = []
      while (walker.nextNode()) comments.push(walker.currentNode)
      comments.forEach((node) => node.remove())

      for (const element of [clone, ...clone.querySelectorAll('*')]) {
        const attrs = [...element.attributes].sort((a, b) =>
          a.name.localeCompare(b.name),
        )
        for (const attr of attrs) element.removeAttribute(attr.name)
        for (const attr of attrs) element.setAttribute(attr.name, attr.value)
      }

      return clone.outerHTML
        .replace(/qrcode\.vue-(gradient|logo-clip-path)-v-\d+/g, 'qrcode.vue-$1-AUTO')
    }

    const ref = document.querySelector('#ref svg')
    const cand = document.querySelector('#cand svg')
    return {
      ref: ref ? normalize(ref) : null,
      cand: cand ? normalize(cand) : null,
    }
  })
}

async function compareSvgScreenshot(page) {
  const ref = await page.locator('#ref svg').screenshot()
  const cand = await page.locator('#cand svg').screenshot()
  const a = PNG.sync.read(ref)
  const b = PNG.sync.read(cand)
  expect(a.width).toBe(b.width)
  expect(a.height).toBe(b.height)
  const diff = new PNG({ width: a.width, height: a.height })
  const mismatched = pixelmatch(a.data, b.data, diff.data, a.width, a.height, {
    threshold: 0.1,
  })
  expect(mismatched, 'SVG pixels must match').toBe(0)
}

test.describe('qrcode.vue parity', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await page.waitForFunction(() => window.__refQr && window.__candQr)
  })

  test('component prop metadata matches', async ({ page }) => {
    const meta = await page.evaluate(() => window.__qrcodeMeta())
    expect(meta.cand).toEqual(meta.ref)
  })

  test('canvas rendering is pixel-identical for the full prop matrix', async ({ page }) => {
    for (const props of CANVAS_CASES) {
      await setCase(page, { ...props, renderAs: 'canvas' })
      const result = await read(page)
      expect(result.ref.canvas, JSON.stringify(props)).not.toBeNull()
      expect(result.cand.canvas, JSON.stringify(props)).not.toBeNull()
      expect(result.cand.canvas.dataURL, JSON.stringify(props)).toBe(
        result.ref.canvas.dataURL,
      )
      expect(result.cand.canvas.width).toBe(result.ref.canvas.width)
      expect(result.cand.canvas.height).toBe(result.ref.canvas.height)
      expect(result.cand.canvas.role).toBe('img')
    }
  })

  test('SVG rendering is semantically identical and pixel-identical', async ({ page }) => {
    for (const props of SVG_CASES) {
      await setCase(page, { ...props, renderAs: 'svg' })
      const result = await read(page)
      expect(result.ref.svg, JSON.stringify(props)).not.toBeNull()
      expect(result.cand.svg, JSON.stringify(props)).not.toBeNull()

      const canonical = await readCanonicalSvg(page)
      expect(canonical.cand, JSON.stringify(props)).toBe(canonical.ref)

      await compareSvgScreenshot(page)
    }
  })

  test('renderAs switches both ways and preserves props', async ({ page }) => {
    await setCase(page, { renderAs: 'canvas', size: 150, background: '#f0f0f0' })
    let result = await read(page)
    expect(result.ref.canvas).not.toBeNull()
    expect(result.cand.canvas).not.toBeNull()

    await patchCase(page, { renderAs: 'svg' })
    result = await read(page)
    expect(result.ref.svg).not.toBeNull()
    expect(result.cand.svg).not.toBeNull()
    expect(result.cand.svg.width).toBe('150')
    const canonical = await readCanonicalSvg(page)
    expect(canonical.cand).toBe(canonical.ref)

    await patchCase(page, { renderAs: 'canvas' })
    result = await read(page)
    expect(result.ref.canvas).not.toBeNull()
    expect(result.cand.canvas).not.toBeNull()
  })

  test('reactive value/level/size/radius updates match', async ({ page }) => {
    await setCase(page, { renderAs: 'svg', value: 'first', level: 'L', size: 100 })
    let first = await readCanonicalSvg(page)
    expect(first.cand).toBe(first.ref)

    await patchCase(page, { value: 'second', level: 'H', size: 180 })
    const second = await readCanonicalSvg(page)
    expect(second.cand).toBe(second.ref)
    expect(second.ref).not.toBe(first.ref)

    await patchCase(page, { radius: 0.3 })
    const rounded = await readCanonicalSvg(page)
    expect(rounded.cand).toBe(rounded.ref)
    expect(rounded.ref).not.toBe(second.ref)
  })

  test('class, style, data attribute and click fallthrough match', async ({ page }) => {
    await setCase(page, { renderAs: 'canvas', withAttrs: true, size: 150, value: 'attrs' })
    const canvas = await read(page)
    for (const side of ['ref', 'cand']) {
      expect(canvas[side].canvas.className).toBe('qr-extra')
      expect(canvas[side].canvas.dataTest).toBe('yes')
      expect(canvas[side].canvas.style).toContain('outline')
      expect(canvas[side].canvas.style).toContain('width: 150px')
    }
    await page.locator('#ref canvas').click()
    await page.locator('#cand canvas').click()
    expect(await page.evaluate(() => window.__qrClicks)).toBe(2)

    await patchCase(page, { renderAs: 'svg' })
    const svg = await read(page)
    for (const side of ['ref', 'cand']) {
      expect(svg[side].svg.className).toBe('qr-extra')
      expect(svg[side].svg.dataTest).toBe('yes')
      expect(svg[side].svg.style).toContain('outline')
      expect(svg[side].svg.width).toBe('150')
    }
    await page.locator('#ref svg').click()
    await page.locator('#cand svg').click()
    expect(await page.evaluate(() => window.__qrClicks)).toBe(4)
  })

  test('automatic SVG ids are unique per instance and keep the qrcode.vue prefix', async ({ page }) => {
    await setCase(page, { renderAs: 'svg', multi: true })
    const ids = await page.evaluate(() => ({
      ref: [...document.querySelectorAll('#ref #multi svg')].map((svg) =>
        svg.querySelector('linearGradient')?.getAttribute('id'),
      ),
      cand: [...document.querySelectorAll('#cand #multi svg')].map((svg) =>
        svg.querySelector('linearGradient')?.getAttribute('id'),
      ),
    }))
    for (const side of ['ref', 'cand']) {
      expect(ids[side]).toHaveLength(2)
      expect(new Set(ids[side]).size).toBe(2)
      for (const id of ids[side]) {
        expect(id).toMatch(/^qrcode\.vue-gradient-v-\d+$/)
      }
    }
  })

  test('exposed toDataURL and download methods match', async ({ page }) => {
    await setCase(page, { renderAs: 'canvas', value: 'download-test', id: 'dl-canvas' })
    const refCanvas = await page.evaluate(() => window.callQrToDataURL('ref', 'image/png', 0.8))
    const candCanvas = await page.evaluate(() => window.callQrToDataURL('cand', 'image/png', 0.8))
    expect(candCanvas).toBe(refCanvas)

    const refDownload = await page.evaluate(() => window.callQrDownload('ref', 'custom.png'))
    const candDownload = await page.evaluate(() => window.callQrDownload('cand', 'custom.png'))
    expect(candDownload).toEqual(refDownload)
    expect(candDownload[0].download).toBe('custom.png')

    await setCase(page, { renderAs: 'svg', value: 'download-test', id: 'dl-svg' })
    const refSvg = await page.evaluate(() => window.callQrToDataURL('ref'))
    const candSvg = await page.evaluate(() => window.callQrToDataURL('cand'))
    expect(await canonicalDataUrl(page, candSvg)).toBe(await canonicalDataUrl(page, refSvg))
    expect(candSvg).toMatch(/^data:image\/svg\+xml/)

    const refSvgDownload = await page.evaluate(() => window.callQrDownload('ref'))
    const candSvgDownload = await page.evaluate(() => window.callQrDownload('cand'))
    expect(candSvgDownload[0].download).toBe('qrcode.svg')
    expect(await canonicalDataUrl(page, candSvgDownload[0].href)).toBe(
      await canonicalDataUrl(page, refSvgDownload[0].href),
    )
  })
})
