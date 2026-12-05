import { h } from 'vue'
import QrcodeVue, {
  QrcodeCanvas,
  QrcodeSvg,
  type GradientType,
  type ImageSettings,
  type Level,
  type RenderAs,
} from '@vue-vapor-ports/qrcode-vue'
import {
  QrcodeCapture,
  QrcodeDropZone,
  QrcodeStream,
  VueQrcodeReader,
  setZXingModuleOverrides,
  type BarcodeFormat,
  type DetectedBarcode,
  type EmittedError,
  type QrcodeCaptureProps,
  type QrcodeDropZoneProps,
  type QrcodeStreamProps,
} from '@vue-vapor-ports/vue-qrcode-reader'
import svgLoader from '@vue-vapor-ports/vite-svg-loader'
import type { SVGAttributes } from 'vue'

const level: Level = 'H'
const renderAs: RenderAs = 'svg'
const gradientType: GradientType = 'linear'
const image: ImageSettings = {
  src: 'test.png',
  width: 30,
  height: 30,
  excavate: true,
  borderRadius: 5,
  crossOrigin: 'anonymous',
}

h(QrcodeVue, { value: 'test', size: 100, level, renderAs })
h(QrcodeCanvas, { value: 'test', gradient: true, gradientType, imageSettings: image })
h(QrcodeSvg, { value: 'test', radius: 0.3, id: 'svg-id' })

const formats: BarcodeFormat[] = ['qr_code']
const streamProps: QrcodeStreamProps = {
  constraints: { facingMode: 'environment' },
  formats,
  paused: true,
  torch: true,
  track: (codes: DetectedBarcode[], ctx: CanvasRenderingContext2D) => {
    void codes
    void ctx
  },
}
h(QrcodeStream, streamProps)
const captureProps: QrcodeCaptureProps = { formats }
h(QrcodeCapture, captureProps)
const dropProps: QrcodeDropZoneProps = { formats }
h(QrcodeDropZone, dropProps)

const emitted: EmittedError = new Error('test')
void emitted
setZXingModuleOverrides({ locateFile: (path) => path })
VueQrcodeReader.install

const plugin = svgLoader({ svgo: true, defaultImport: 'component' })
void plugin

const attributes: SVGAttributes = { class: 'icon', 'aria-hidden': 'true' }
void attributes
