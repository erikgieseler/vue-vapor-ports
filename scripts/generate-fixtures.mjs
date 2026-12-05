import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import QRCode from 'qrcode'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const fixtures = path.join(root, 'tests', 'fixtures')
const publicDir = path.join(root, 'tests', 'apps', 'reader-parity', 'public')
await mkdir(fixtures, { recursive: true })
await mkdir(publicDir, { recursive: true })

const value = 'PARITY-QR-42'
const qr = QRCode.create(value, { errorCorrectionLevel: 'H' })
const modules = qr.modules
const size = modules.size

const pngPath = path.join(publicDir, 'qr.png')
await QRCode.toFile(pngPath, value, {
  width: 400,
  margin: 4,
  errorCorrectionLevel: 'H',
})

const width = 640
const height = 480
const scale = 14
const quiet = 40
const qrPixels = size * scale
const left = Math.floor((width - qrPixels) / 2)
const top = Math.floor((height - qrPixels) / 2)

const isDark = (x, y) => {
  const qx = Math.floor((x - left) / scale)
  const qy = Math.floor((y - top) / scale)
  if (qx < 0 || qy < 0 || qx >= size || qy >= size) return false
  return Boolean(modules.data[qy * size + qx])
}

const yPlane = new Uint8Array(width * height)
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const inQuiet =
      x >= left - quiet &&
      x < left + qrPixels + quiet &&
      y >= top - quiet &&
      y < top + qrPixels + quiet
    const dark = inQuiet && isDark(x, y)
    yPlane[y * width + x] = dark ? 16 : 235
  }
}

const chroma = new Uint8Array((width / 2) * (height / 2)).fill(128)
const frame = Buffer.concat([
  Buffer.from(yPlane),
  Buffer.from(chroma),
  Buffer.from(chroma),
])

const header = Buffer.from(
  `YUV4MPEG2 W${width} H${height} F30:1 Ip A1:1 C420jpeg\n`,
)
const frameHeader = Buffer.from('FRAME\n')
const frames = []
for (let i = 0; i < 30; i++) frames.push(frameHeader, frame)
await writeFile(
  path.join(fixtures, 'qr-camera.y4m'),
  Buffer.concat([header, ...frames]),
)

console.log(`fixtures written: ${pngPath}`)
console.log(`fixtures written: ${path.join(fixtures, 'qr-camera.y4m')}`)
