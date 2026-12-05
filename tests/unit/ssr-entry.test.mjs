import test from 'node:test'
import assert from 'node:assert/strict'
import * as qrcode from '../../packages/qrcode-vue/dist/index.ssr.js'
import * as reader from '../../packages/vue-qrcode-reader/dist/index.ssr.js'

test('packaged SSR entries load in plain Node ESM', () => {
  assert.equal(typeof qrcode.default, 'object')
  assert.equal(typeof qrcode.QrcodeCanvas, 'object')
  assert.equal(typeof qrcode.QrcodeSvg, 'object')
  assert.equal(typeof reader.QrcodeStream, 'object')
  assert.equal(typeof reader.QrcodeCapture, 'object')
  assert.equal(typeof reader.QrcodeDropZone, 'object')
  assert.equal(typeof reader.VueQrcodeReader, 'object')
  assert.equal(typeof reader.setZXingModuleOverrides, 'function')
})
