import { createApp, createVaporApp, nextTick } from 'vue'
import RefHarness from './RefHarness.vue'
import CandHarness from './CandHarness.vue'
import { setReaderState, state } from './state'
import {
  QrcodeCapture as RefCapture,
  QrcodeDropZone as RefDropZone,
  QrcodeStream as RefStream,
} from 'vue-qrcode-reader'
import {
  QrcodeCapture as CandCapture,
  QrcodeDropZone as CandDropZone,
  QrcodeStream as CandStream,
  VueQrcodeReader as CandPlugin,
  setZXingModuleOverrides as setCandZXingModuleOverrides,
} from '@vue-vapor-ports/vue-qrcode-reader'
import {
  VueQrcodeReader as RefPlugin,
  setZXingModuleOverrides as setRefZXingModuleOverrides,
} from 'vue-qrcode-reader'
import * as RefExports from 'vue-qrcode-reader'
import * as CandExports from '@vue-vapor-ports/vue-qrcode-reader'
import zxingReaderWasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'

const locateFile = (path, prefix) =>
  path.endsWith('.wasm') ? zxingReaderWasmUrl : prefix + path
setRefZXingModuleOverrides({ locateFile })
setCandZXingModuleOverrides({ locateFile })

const impl = new URLSearchParams(location.search).get('impl') === 'ref' ? 'ref' : 'cand'
window.__impl = impl
window.__events = []

const harness = impl === 'ref' ? RefHarness : CandHarness
if (impl === 'ref') createApp(harness).mount('#app')
else createVaporApp(harness).mount('#app')

window.__setState = async (next) => {
  setReaderState(next)
  await nextTick()
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
}
window.__clearEvents = () => { window.__events.length = 0; window.__trackCalls = 0 }
window.__getEvents = () => window.__events.slice()

window.__exports = () => ({
  ref: Object.keys(RefExports).sort(),
  cand: Object.keys(CandExports).sort(),
})

window.__installCheck = () => {
  const plugin = impl === 'ref' ? RefPlugin : CandPlugin
  const app = impl === 'ref' ? createApp({}) : createVaporApp({})
  plugin.install(app)
  return ['qrcode-stream', 'qrcode-capture', 'qrcode-drop-zone']
    .map((name) => Boolean(app.component(name)))
}

window.__componentMeta = () => {
  const inspect = (component) => {
    const props = component.props || {}
    return {
      propKeys: Object.keys(props).sort(),
      props: Object.fromEntries(Object.entries(props).map(([key, value]) => [key, {
        type: typeof value?.type === 'function' ? value.type.name : String(value?.type),
        required: Boolean(value?.required),
        hasDefault: Object.prototype.hasOwnProperty.call(value || {}, 'default'),
        default: typeof value?.default === 'function' ? '[function]' : value?.default,
        hasValidator: typeof value?.validator === 'function',
      }])),
      emits: component.emits || [],
    }
  }
  return {
    ref: {
      stream: inspect(RefStream),
      capture: inspect(RefCapture),
      dropzone: inspect(RefDropZone),
    },
    cand: {
      stream: inspect(CandStream),
      capture: inspect(CandCapture),
      dropzone: inspect(CandDropZone),
    },
  }
}

window.__dom = () => ({
  capture: document.querySelector('input[type=file]')?.outerHTML,
  dropzone: document.querySelector('.drop-surface')?.parentElement?.outerHTML,
  stream: document.querySelector('.stream')?.outerHTML,
  streamRect: (() => {
    const el = document.querySelector('.stream')
    if (!el) return null
    const rect = el.getBoundingClientRect()
    return { width: rect.width, height: rect.height }
  })(),
  pauseFrame: (() => {
    const el = document.querySelector('#qrcode-stream-pause-frame')
    return el ? { width: el.width, height: el.height, display: getComputedStyle(el).display } : null
  })(),
  tracking: (() => {
    const el = document.querySelector('#qrcode-stream-tracking-layer')
    return el ? { width: el.width, height: el.height } : null
  })(),
})

window.__dropFile = async (count = 1) => {
  const response = await fetch('/qr.png')
  const blob = await response.blob()
  const dataTransfer = new DataTransfer()
  for (let index = 0; index < count; index++) {
    const file = new File([blob], `qr-${index}.png`, { type: 'image/png' })
    dataTransfer.items.add(file)
  }
  const target = document.querySelector('.drop-surface').parentElement
  target.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }))
}

window.__dropBoth = async (url) => {
  const response = await fetch('/qr.png')
  const blob = await response.blob()
  const file = new File([blob], 'qr-both.png', { type: 'image/png' })
  const dataTransfer = new DataTransfer()
  dataTransfer.items.add(file)
  dataTransfer.setData('text/uri-list', URL.createObjectURL(blob))
  const target = document.querySelector('.drop-surface').parentElement
  target.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }))
}

window.__dropUrl = (url) => {
  const dataTransfer = new DataTransfer()
  dataTransfer.setData('text/uri-list', url)
  const target = document.querySelector('.drop-surface').parentElement
  target.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }))
}

window.__drag = (type) => {
  const dataTransfer = new DataTransfer()
  const target = document.querySelector('.drop-surface').parentElement
  target.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer }))
}

window.__setStreamState = async (next) => {
  await window.__setState(next)
}
