import QrcodeStream from './components/QrcodeStream.vue'
import QrcodeCapture from './components/QrcodeCapture.vue'
import QrcodeDropZone from './components/QrcodeDropZone.vue'

export function install(app) {
  app.component('qrcode-stream', QrcodeStream)
  app.component('qrcode-capture', QrcodeCapture)
  app.component('qrcode-drop-zone', QrcodeDropZone)
}

export { QrcodeStream, QrcodeCapture, QrcodeDropZone }

export { setZXingModuleOverrides } from 'barcode-detector/pure'

const plugin = { install }

export { plugin as VueQrcodeReader }
