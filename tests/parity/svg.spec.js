import { test, expect } from '@playwright/test'
import pixelmatch from 'pixelmatch'
import { PNG } from 'pngjs'

const REF = process.env.SVG_REF || 'http://127.0.0.1:5603'
const CAND = process.env.SVG_CAND || 'http://127.0.0.1:5604'

async function readPage(page, url) {
  await page.goto(url)
  await page.waitForFunction(() => window.__svgData)
}

async function canonicalSvg(page, selector) {
  return page.locator(selector).first().evaluate((root) => {
    const clone = root.cloneNode(true)
    const walker = document.createTreeWalker(clone, NodeFilter.SHOW_COMMENT)
    const comments = []
    while (walker.nextNode()) comments.push(walker.currentNode)
    comments.forEach((node) => node.remove())

    for (const element of [clone, ...clone.querySelectorAll('*')]) {
      if (element.tagName.toLowerCase() === 'style') {
        element.textContent = element.textContent.replace(/\s+/g, ' ').trim()
      }
      if (element.hasAttribute('style')) {
        const style = element.style
        const normalized = [...style]
          .sort()
          .map((property) => `${property}:${style.getPropertyValue(property)}`)
          .join(';')
        element.setAttribute('style', normalized)
      }
      const attrs = [...element.attributes].sort((a, b) => a.name.localeCompare(b.name))
      for (const attr of attrs) element.removeAttribute(attr.name)
      for (const attr of attrs) element.setAttribute(attr.name, attr.value)
    }
    return clone.outerHTML
  })
}

test.describe('vite-svg-loader parity', () => {
  test('raw and url imports are identical', async ({ page }) => {
    const results = {}
    for (const [impl, url] of [['ref', REF], ['cand', CAND]]) {
      await readPage(page, url)
      results[impl] = await page.evaluate(() => window.__svgData())
    }
    expect(results.cand.raw).toBe(results.ref.raw)
    expect(results.cand.url).toBe(results.ref.url)
  })

  test('default, ?component, ?skipsvgo, style, namespace and attributes match', async ({ page }) => {
    const results = {}
    for (const [impl, url] of [['ref', REF], ['cand', CAND]]) {
      await readPage(page, url)
      results[impl] = {
        default: await canonicalSvg(page, '#icon-wrap svg'),
        component: await canonicalSvg(page, '#component-wrap svg'),
        skip: await canonicalSvg(page, '#skip-wrap svg'),
        style: await canonicalSvg(page, '#style-wrap svg'),
        styleSkip: await canonicalSvg(page, '#style-skip-wrap svg'),
        multiStyle: await canonicalSvg(page, '#multi-style-wrap svg'),
        namespace: await canonicalSvg(page, '#ns-wrap svg'),
        styleTag: await page.locator('#style-skip-wrap svg style').count(),
        multiStyleTags: await page.locator('#multi-style-wrap svg style').count(),
        multiFill: await page.locator('#multi-style-rect').evaluate((el) => getComputedStyle(el).fill),
        multiStroke: await page.locator('#multi-style-path').evaluate((el) => getComputedStyle(el).stroke),
        skipId: await page.locator('#skip-wrap svg').getAttribute('id'),
        namespaceHref: await page.locator('#ns-wrap use').getAttribute('xlink:href'),
        styleFill: await page.locator('#style-skip-wrap rect').evaluate((el) => getComputedStyle(el).fill),
      }
    }
    expect(results.cand).toEqual(results.ref)
    expect(results.cand.styleTag).toBe(1)
    expect(results.cand.multiStyleTags).toBe(2)
    expect(results.cand.skipId).toBe('skip-root')
    expect(results.cand.namespaceHref).toBe('#a')
  })

  test('class, style, data attributes and click fallthrough match', async ({ page }) => {
    for (const [impl, url] of [['ref', REF], ['cand', CAND]]) {
      await readPage(page, url)
      const svg = page.locator('#icon-wrap svg')
      await expect(svg).toHaveClass(/parent-class/)
      await expect(svg).toHaveAttribute('data-animal', 'bird')
      await expect(svg).toHaveAttribute('aria-hidden', 'true')
      expect(await svg.evaluate((el) => getComputedStyle(el).color)).toBe('rgb(1, 2, 3)')
      expect(await svg.evaluate((el) => getComputedStyle(el).outlineColor)).toBe('rgb(255, 0, 0)')
      await svg.click()
      expect(await page.evaluate(() => window.__svgInteraction.clicks)).toBe(1)
    }
  })

  test('rendered SVG output is pixel-identical', async ({ page }) => {
    await readPage(page, REF)
    const refScreens = {}
    for (const selector of ['#icon-wrap svg', '#component-wrap svg', '#skip-wrap svg', '#style-wrap svg', '#style-skip-wrap svg', '#multi-style-wrap svg', '#ns-wrap svg']) {
      refScreens[selector] = await page.locator(selector).screenshot()
    }
    await readPage(page, CAND)
    for (const selector of Object.keys(refScreens)) {
      const cand = await page.locator(selector).screenshot()
      const a = PNG.sync.read(refScreens[selector])
      const b = PNG.sync.read(cand)
      expect(a.width).toBe(b.width)
      expect(a.height).toBe(b.height)
      const diff = new PNG({ width: a.width, height: a.height })
      const mismatched = pixelmatch(a.data, b.data, diff.data, a.width, a.height, {
        threshold: 0.1,
      })
      expect(mismatched, selector).toBe(0)
    }
  })
})
