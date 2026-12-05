import { h } from 'vue'
import { createSSRApp, createVaporSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import {
  QrcodeCapture as RefCapture,
  QrcodeDropZone as RefDropZone,
  QrcodeStream as RefStream,
} from 'vue-qrcode-reader'
import ReaderCand from './ReaderCand.vue'

const RefRoot = {
  render() {
    return h('div', [
      h(RefCapture),
      h(RefDropZone, null, {
        default: () => h('span', { class: 'drop-slot' }, 'drop-slot'),
      }),
      h(RefStream, null, {
        default: () => h('span', { class: 'stream-slot' }, 'stream-slot'),
      }),
    ])
  },
}

export async function renderBoth() {
  const ref = await renderToString(createSSRApp(RefRoot))
  const cand = await renderToString(createVaporSSRApp(ReaderCand))
  return { ref, cand }
}
