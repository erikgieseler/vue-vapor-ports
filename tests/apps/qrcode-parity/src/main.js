import { createApp, createVaporApp, nextTick } from 'vue'
import RefHarness from './RefHarness.vue'
import CandHarness from './CandHarness.vue'
import RefQrcodeVue from 'qrcode.vue'
import CandQrcodeVue from '@vue-vapor-ports/qrcode-vue'
import { setQrCase, state } from './state'

createApp(RefHarness).mount('#ref')
createVaporApp(CandHarness).mount('#cand')

const inspectProps = (component) => {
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
  }
}
window.__qrcodeMeta = () => ({
  ref: inspectProps(RefQrcodeVue),
  cand: inspectProps(CandQrcodeVue),
})

const wait = () => new Promise((resolve) =>
  requestAnimationFrame(() => requestAnimationFrame(resolve)),
)

const settle = async () => {
  await nextTick()
  await Promise.all([...document.images].map((img) =>
    img.complete
      ? Promise.resolve()
      : new Promise((resolve) => {
          img.addEventListener('load', resolve, { once: true })
          img.addEventListener('error', resolve, { once: true })
        }),
  ))
  await wait()
}

window.setQrCase = async (props) => {
  setQrCase(props)
  await settle()
}

window.patchQrCase = async (props) => {
  Object.assign(state, props)
  await settle()
}

window.getQrCase = () => JSON.parse(JSON.stringify(state))

window.readQr = () => {
  const read = (root) => {
    const container = document.querySelector(root)
    const canvas = container.querySelector('canvas')
    const svg = container.querySelector('svg')
    const img = container.querySelector('img')
    return {
      canvas: canvas ? {
        dataURL: canvas.toDataURL(),
        width: canvas.width,
        height: canvas.height,
        style: canvas.getAttribute('style'),
        className: canvas.getAttribute('class'),
        dataTest: canvas.getAttribute('data-test'),
        role: canvas.getAttribute('role'),
      } : null,
      svg: svg ? {
        outerHTML: svg.outerHTML,
        width: svg.getAttribute('width'),
        height: svg.getAttribute('height'),
        viewBox: svg.getAttribute('viewBox'),
        style: svg.getAttribute('style'),
        className: svg.getAttribute('class'),
        dataTest: svg.getAttribute('data-test'),
        role: svg.getAttribute('role'),
      } : null,
      img: img ? {
        src: img.getAttribute('src'),
        crossorigin: img.getAttribute('crossorigin'),
        style: img.getAttribute('style'),
      } : null,
      exposed: {
        toDataURL: typeof (root === '#ref' ? window.__refQr : window.__candQr)?.toDataURL,
        download: typeof (root === '#ref' ? window.__refQr : window.__candQr)?.download,
      },
    }
  }
  return { ref: read('#ref'), cand: read('#cand') }
}

window.callQrToDataURL = (which, type, quality) => {
  const target = which === 'ref' ? window.__refQr : window.__candQr
  return target?.toDataURL(type, quality)
}

window.callQrDownload = (which, filename) => {
  const calls = []
  const original = HTMLAnchorElement.prototype.click
  HTMLAnchorElement.prototype.click = function () {
    calls.push({ href: this.href, download: this.download })
  }
  try {
    const target = which === 'ref' ? window.__refQr : window.__candQr
    target?.download(filename)
  } finally {
    HTMLAnchorElement.prototype.click = original
  }
  return calls
}
