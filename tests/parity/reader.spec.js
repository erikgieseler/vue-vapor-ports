import { test, expect } from '@playwright/test'
import { fileURLToPath } from 'node:url'

const QR_FILE = fileURLToPath(new URL('../apps/reader-parity/public/qr.png', import.meta.url))
const BASE = process.env.READER_BASE || 'http://127.0.0.1:5602'

function normalizeCapabilities(capabilities) {
  if (!capabilities) return capabilities
  const clone = JSON.parse(JSON.stringify(capabilities))
  delete clone.deviceId
  delete clone.groupId
  return clone
}

function normalizeEvents(events) {
  return events.map((event) => {
    if (event.type !== 'camera-on') return event
    return { ...event, capabilities: normalizeCapabilities(event.capabilities) }
  })
}

async function openImpl(page, impl) {
  if (!page.__readerDiagnostics) {
    page.__readerDiagnostics = []
    page.on('console', (message) => {
      if (message.type() === 'error') page.__readerDiagnostics.push(`console: ${message.text()}`)
    })
    page.on('pageerror', (error) => page.__readerDiagnostics.push(`pageerror: ${error.stack || error.message}`))
    page.on('requestfailed', (request) => {
      page.__readerDiagnostics.push(`requestfailed: ${request.url()} ${request.failure()?.errorText || ''}`)
    })
  }
  await page.goto(`${BASE}/?impl=${impl}`)
  try {
    await page.waitForFunction((value) => window.__impl === value, impl, { timeout: 20000 })
  } catch (error) {
    const body = await page.locator('body').innerText().catch(() => '')
    console.error('READER_OPEN_FAILED', JSON.stringify({
      impl,
      url: page.url(),
      body: body.slice(0, 800),
      diagnostics: page.__readerDiagnostics,
    }, null, 2))
    throw error
  }
  await page.waitForTimeout(200)
}

async function collect(page, action, wait = 1500) {
  await page.evaluate(() => window.__clearEvents())
  await action()
  await page.waitForTimeout(wait)
  return page.evaluate(() => window.__getEvents())
}

test.describe('vue-qrcode-reader parity', () => {
  test('component prop/event metadata, exports and install registration match', async ({ page }) => {
    await openImpl(page, 'ref')
    const refMeta = await page.evaluate(() => window.__componentMeta().ref)
    const refExports = await page.evaluate(() => window.__exports().ref)
    const refInstall = await page.evaluate(() => window.__installCheck())
    await openImpl(page, 'cand')
    const candMeta = await page.evaluate(() => window.__componentMeta().cand)
    const candExports = await page.evaluate(() => window.__exports().cand)
    const candInstall = await page.evaluate(() => window.__installCheck())
    expect(candMeta).toEqual(refMeta)
    expect(candExports).toEqual(refExports)
    expect(candInstall).toEqual(refInstall)
    expect(candInstall).toEqual([true, true, true])
  })

  test('QrcodeCapture detects the same barcode', async ({ page }) => {
    const results = {}
    for (const impl of ['ref', 'cand']) {
      await openImpl(page, impl)
      await page.setInputFiles('input[type=file]', QR_FILE)
      await expect.poll(async () => page.evaluate(() =>
        window.__getEvents().some((event) => event.type === 'detect'),
      )).toBe(true)
      results[impl] = await page.evaluate(() => window.__getEvents())
    }
    expect(results.cand).toEqual(results.ref)
  })

  test('QrcodeDropZone handles dragover, file, URL and cross-origin errors identically', async ({ page }) => {
    const results = {}
    for (const impl of ['ref', 'cand']) {
      await openImpl(page, impl)
      const dragover = await collect(page, async () => {
        await page.evaluate(() => window.__drag('dragenter'))
        await page.evaluate(() => window.__drag('dragleave'))
      }, 100)
      const file = await collect(page, () => page.evaluate(() => window.__dropFile()), 2500)
      const url = await collect(page, () => page.evaluate(() =>
        window.__dropUrl('http://127.0.0.1:5602/qr.png')), 2500)
      const cross = await collect(page, () => page.evaluate(() =>
        window.__dropUrl('https://example.com/qr.png')), 300)
      results[impl] = { dragover, file, url, cross }
    }
    expect(results.cand).toEqual(results.ref)
  })

  test('QrcodeStream starts, detects, pauses and resumes identically', async ({ page }) => {
    const results = {}
    for (const impl of ['ref', 'cand']) {
      await openImpl(page, impl)
      await page.evaluate(() => window.__setState({ stream: true }))
      await expect.poll(async () => page.evaluate(() =>
        window.__getEvents().some((event) => event.type === 'detect'),
      ), { timeout: 10000 }).toBe(true)
      const initial = await page.evaluate(() => window.__getEvents())
      const initialDom = await page.evaluate(() => window.__dom())

      await page.evaluate(() => window.__clearEvents())
      await page.evaluate(() => window.__setState({ paused: true }))
      await expect.poll(async () => page.evaluate(() =>
        window.__getEvents().some((event) => event.type === 'camera-off'),
      )).toBe(true)
      const paused = await page.evaluate(() => window.__getEvents())
      const pausedDom = await page.evaluate(() => window.__dom())

      await page.evaluate(() => window.__clearEvents())
      await page.evaluate(() => window.__setState({ paused: false }))
      await expect.poll(async () => page.evaluate(() =>
        window.__getEvents().some((event) => event.type === 'camera-on'),
      )).toBe(true)
      const resumed = await page.evaluate(() => window.__getEvents())
      results[impl] = { initial, initialDom, paused, pausedDom, resumed }
    }
    expect(normalizeEvents(results.cand.initial)).toEqual(normalizeEvents(results.ref.initial))
    expect(normalizeEvents(results.cand.paused)).toEqual(normalizeEvents(results.ref.paused))
    expect(normalizeEvents(results.cand.resumed)).toEqual(normalizeEvents(results.ref.resumed))
    expect(results.cand.pausedDom.pauseFrame).toEqual(results.ref.pausedDom.pauseFrame)
    expect(results.cand.initialDom.streamRect).toEqual(results.ref.initialDom.streamRect)
  })

  test('QrcodeStream track callback paints the same tracking layer', async ({ page }) => {
    const results = {}
    for (const impl of ['ref', 'cand']) {
      await openImpl(page, impl)
      await page.evaluate(() => window.__setState({ stream: true, track: true }))
      await expect.poll(async () => page.evaluate(() =>
        (window.__trackCalls || 0) > 0,
      ), { timeout: 10000 }).toBe(true)
      results[impl] = await page.evaluate(() => ({
        trackCalls: window.__trackCalls,
        trackingDataURL: document.querySelector('#qrcode-stream-tracking-layer').toDataURL(),
      }))
    }
    expect(results.ref.trackCalls).toBeGreaterThan(0)
    expect(results.cand.trackCalls).toBeGreaterThan(0)
    expect(results.cand.trackingDataURL).toBe(results.ref.trackingDataURL)
  })

  test('QrcodeStream torch path calls the same constraints', async ({ browser }) => {
    const results = {}
    for (const impl of ['ref', 'cand']) {
      const context = await browser.newContext()
      const page = await context.newPage()
      await page.addInitScript(() => {
        window.__torchCalls = []
        const originalGetCapabilities = MediaStreamTrack.prototype.getCapabilities
        MediaStreamTrack.prototype.getCapabilities = function () {
          return { ...(originalGetCapabilities?.call(this) || {}), torch: true }
        }
        MediaStreamTrack.prototype.applyConstraints = async function (constraints) {
          window.__torchCalls.push(constraints)
        }
      })
      await openImpl(page, impl)
      await page.evaluate(() => window.__setState({ stream: true, torch: true }))
      await expect.poll(async () => page.evaluate(() =>
        window.__getEvents().some((event) => event.type === 'camera-on'),
      ), { timeout: 10000 }).toBe(true)
      await page.evaluate(() => window.__setState({ paused: true }))
      await page.waitForTimeout(800)
      results[impl] = await page.evaluate(() => window.__torchCalls)
      await context.close()
    }
    expect(results.cand).toEqual(results.ref)
    expect(results.cand).toContainEqual({ advanced: [{ torch: true }] })
  })

  test('QrcodeCapture respects format filters and emits empty results', async ({ page }) => {
    const results = {}
    for (const impl of ['ref', 'cand']) {
      await openImpl(page, impl)
      await page.evaluate(() => window.__setState({ formats: ['ean_13'] }))
      await page.setInputFiles('input[type=file]', QR_FILE)
      await expect.poll(async () => page.evaluate(() =>
        window.__getEvents().some((event) => event.type === 'detect'),
      )).toBe(true)
      results[impl] = await page.evaluate(() => window.__getEvents())
    }
    expect(results.cand).toEqual(results.ref)
    expect(results.cand[0].codes).toEqual([])
  })

  test('QrcodeDropZone processes multiple dropped files in order', async ({ page }) => {
    const results = {}
    for (const impl of ['ref', 'cand']) {
      await openImpl(page, impl)
      await page.evaluate(() => window.__clearEvents())
      await page.evaluate(() => window.__dropFile(2))
      await expect.poll(async () => page.evaluate(() =>
        window.__getEvents().filter((event) => event.type === 'detect').length,
      ), { timeout: 12000 }).toBe(2)
      results[impl] = await page.evaluate(() => window.__getEvents())
    }
    expect(results.cand).toEqual(results.ref)
  })

  test('QrcodeCapture processes multiple files', async ({ page }) => {
    const results = {}
    for (const impl of ['ref', 'cand']) {
      await openImpl(page, impl)
      await page.setInputFiles('input[type=file]', [QR_FILE, QR_FILE])
      await expect.poll(async () => page.evaluate(() =>
        window.__getEvents().filter((event) => event.type === 'detect').length,
      ), { timeout: 12000 }).toBe(2)
      results[impl] = await page.evaluate(() => window.__getEvents())
    }
    expect(results.cand).toEqual(results.ref)
  })

  test('QrcodeDropZone processes a file and a URL from the same drop', async ({ page }) => {
    const results = {}
    for (const impl of ['ref', 'cand']) {
      await openImpl(page, impl)
      await page.evaluate(() => window.__dropBoth('IGNORED'))
      await expect.poll(async () => page.evaluate(() =>
        window.__getEvents().filter((event) => event.type === 'detect').length,
      ), { timeout: 12000 }).toBe(2)
      results[impl] = await page.evaluate(() => window.__getEvents())
    }
    expect(results.cand).toEqual(results.ref)
  })

  test('QrcodeStream starts paused without requesting the camera and resumes on demand', async ({ page }) => {
    const results = {}
    for (const impl of ['ref', 'cand']) {
      await openImpl(page, impl)
      await page.evaluate(() => window.__setState({ stream: true, paused: true }))
      await page.waitForTimeout(1200)
      const paused = await page.evaluate(() => window.__getEvents())
      const pausedDom = await page.evaluate(() => window.__dom())
      await page.evaluate(() => window.__clearEvents())
      await page.evaluate(() => window.__setState({ paused: false }))
      await expect.poll(async () => page.evaluate(() =>
        window.__getEvents().some((event) => event.type === 'camera-on'),
      ), { timeout: 8000 }).toBe(true)
      results[impl] = {
        paused,
        pauseFrame: pausedDom.pauseFrame,
        streamRect: pausedDom.streamRect,
        resumed: await page.evaluate(() => window.__getEvents()),
      }
    }
    expect(normalizeEvents(results.cand.paused)).toEqual(normalizeEvents(results.ref.paused))
    expect(normalizeEvents(results.cand.resumed)).toEqual(normalizeEvents(results.ref.resumed))
    expect(results.cand.pauseFrame).toEqual(results.ref.pauseFrame)
    expect(results.cand.streamRect).toEqual(results.ref.streamRect)
  })

  test('QrcodeStream deduplicates identical detections and exposes its slot', async ({ page }) => {
    const results = {}
    for (const impl of ['ref', 'cand']) {
      await openImpl(page, impl)
      await page.evaluate(() => window.__setState({ stream: true }))
      await expect.poll(async () => page.evaluate(() =>
        window.__getEvents().some((event) => event.type === 'detect'),
      ), { timeout: 10000 }).toBe(true)
      const slot = await page.locator('.stream-slot').innerText()
      await page.evaluate(() => window.__clearEvents())
      await page.waitForTimeout(2500)
      results[impl] = {
        slot,
        events: await page.evaluate(() => window.__getEvents()),
      }
    }
    expect(results.cand).toEqual(results.ref)
    expect(results.cand.slot).toBe('slot-content')
    expect(results.cand.events.filter((event) => event.type === 'detect')).toEqual([])
  })

  test('QrcodeStream restarts on constraints changes and rescans after format changes', async ({ page }) => {
    const results = {}
    for (const impl of ['ref', 'cand']) {
      await openImpl(page, impl)
      await page.evaluate(() => window.__setState({ stream: true }))
      await expect.poll(async () => page.evaluate(() =>
        window.__getEvents().some((event) => event.type === 'detect'),
      ), { timeout: 10000 }).toBe(true)

      await page.evaluate(() => window.__clearEvents())
      await page.evaluate(() => window.__setState({ constraints: { facingMode: 'user', width: 320 } }))
      await expect.poll(async () => page.evaluate(() =>
        window.__getEvents().some((event) => event.type === 'camera-on'),
      ), { timeout: 10000 }).toBe(true)
      const restarted = await page.evaluate(() => window.__getEvents())

      await page.evaluate(() => window.__clearEvents())
      await page.evaluate(() => window.__setState({ formats: ['ean_13'] }))
      await page.waitForTimeout(1200)
      const filtered = await page.evaluate(() => window.__getEvents())

      await page.evaluate(() => window.__clearEvents())
      await page.evaluate(() => window.__setState({ formats: ['qr_code'] }))
      await expect.poll(async () => page.evaluate(() =>
        window.__getEvents().some((event) => event.type === 'detect'),
      ), { timeout: 6000 }).toBe(true)
      const restored = await page.evaluate(() => window.__getEvents())

      results[impl] = { restarted, filtered, restored }
    }
    expect(normalizeEvents(results.cand.restarted)).toEqual(normalizeEvents(results.ref.restarted))
    expect(results.cand.filtered).toEqual(results.ref.filtered)
    expect(normalizeEvents(results.cand.restored)).toEqual(normalizeEvents(results.ref.restored))
  })

  test('QrcodeStream unmounts without emitting a synthetic camera-off event', async ({ page }) => {
    const results = {}
    for (const impl of ['ref', 'cand']) {
      await openImpl(page, impl)
      await page.evaluate(() => window.__setState({ stream: true }))
      await expect.poll(async () => page.evaluate(() =>
        window.__getEvents().some((event) => event.type === 'detect'),
      ), { timeout: 10000 }).toBe(true)
      await page.evaluate(() => window.__clearEvents())
      await page.evaluate(() => window.__setState({ stream: false }))
      await page.waitForTimeout(1000)
      results[impl] = {
        events: await page.evaluate(() => window.__getEvents()),
        stream: await page.evaluate(() => window.__dom().stream),
      }
    }
    expect(results.cand).toEqual(results.ref)
    expect(results.cand.events).toEqual([])
    expect(results.cand.stream).toBeUndefined()
  })

  test('QrcodeStream reports overconstrained and timeout errors like the reference', async ({ browser }) => {
    const scenarios = [
      {
        name: 'OverconstrainedError',
        script: () => {
          navigator.mediaDevices.getUserMedia = () =>
            Promise.reject(new DOMException('Constraints not satisfied', 'OverconstrainedError'))
        },
        timeout: 5000,
      },
      {
        name: 'StreamLoadTimeoutError',
        script: () => {
          const originalAddEventListener = HTMLMediaElement.prototype.addEventListener
          HTMLMediaElement.prototype.addEventListener = function (type, listener, options) {
            if (this.tagName === 'VIDEO' && (type === 'loadeddata' || type === 'error')) return
            return originalAddEventListener.call(this, type, listener, options)
          }
          HTMLMediaElement.prototype.play = () => Promise.resolve()
          Object.defineProperty(Object.getPrototypeOf(navigator.mediaDevices), 'getUserMedia', {
            configurable: true,
            get: () => async () => new MediaStream(),
            set: () => {},
          })
        },
        timeout: 9000,
      },
    ]

    for (const scenario of scenarios) {
      const results = {}
      for (const impl of ['ref', 'cand']) {
        const context = await browser.newContext()
        const page = await context.newPage()
        await openImpl(page, impl)
        await page.evaluate(scenario.script)
        await page.evaluate(() => window.__setState({ stream: true }))
        await expect.poll(async () => page.evaluate(() =>
          window.__getEvents().some((event) => event.type === 'error'),
        ), { timeout: scenario.timeout }).toBe(true)
        results[impl] = await page.evaluate(() =>
          window.__getEvents().find((event) => event.type === 'error'),
        )
        await context.close()
      }
      expect(results.cand, scenario.name).toEqual(results.ref)
      if (scenario.name === 'StreamLoadTimeoutError') {
        expect(results.cand.name).toBe('StreamLoadTimeoutError')
      }
    }
  })

  test('QrcodeStream camera errors match', async ({ browser }) => {
    const cases = [
      {
        name: 'NotAllowedError',
        script: () => {
          Object.defineProperty(Object.getPrototypeOf(navigator.mediaDevices), 'getUserMedia', {
            configurable: true,
            get: () => () =>
              Promise.reject(new DOMException('Permission denied', 'NotAllowedError')),
            set: () => {},
          })
        },
      },
      {
        name: 'StreamApiNotSupportedError',
        script: () => {
          Object.defineProperty(navigator, 'mediaDevices', {
            configurable: true,
            value: undefined,
          })
        },
      },
      {
        name: 'InsecureContextError',
        script: () => {
          Object.defineProperty(window, 'isSecureContext', {
            configurable: true,
            value: false,
          })
        },
      },
    ]

    for (const errorCase of cases) {
      const results = {}
      for (const impl of ['ref', 'cand']) {
        const context = await browser.newContext()
        const page = await context.newPage()
        await page.addInitScript(errorCase.script)
        await openImpl(page, impl)
        await page.evaluate(() => window.__setState({ stream: true }))
        await expect.poll(async () => page.evaluate(() =>
          window.__getEvents().some((event) => event.type === 'error'),
        ), { timeout: 5000 }).toBe(true)
        results[impl] = await page.evaluate(() =>
          window.__getEvents().find((event) => event.type === 'error'),
        )
        await context.close()
      }
      expect(results.cand, errorCase.name).toEqual(results.ref)
    }
  })
})
