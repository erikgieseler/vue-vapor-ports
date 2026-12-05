import { computed } from 'vue'
import QR from './qrcodegen'

export const DEFAULT_QR_SIZE = 100
export const DEFAULT_MARGIN = 0
const DEFAULT_IMAGE_SIZE_RATIO = 0.1
const IMAGE_EXCAVATE_THICKNESS = 2
export const defaultErrorCorrectLevel = 'L'

const ErrorCorrectLevelMap = {
  L: QR.QrCode.Ecc.LOW,
  M: QR.QrCode.Ecc.MEDIUM,
  Q: QR.QrCode.Ecc.QUARTILE,
  H: QR.QrCode.Ecc.HIGH,
}

let _uid = 0

export function getUid(id) {
  if (id) return id
  return `v-${_uid++}`
}

export function validErrorCorrectLevel(level) {
  return level in ErrorCorrectLevelMap
}

// Thanks the `qrcode.react`
const SUPPORTS_PATH2D = (function () {
  try {
    new Path2D().addPath(new Path2D())
  } catch {
    return false
  }
  return true
})()

export { SUPPORTS_PATH2D }

function getNeighborFlags(modules, row, col) {
  const north = row > 0 ? modules[row - 1][col] : false
  const south = row < modules.length - 1 ? modules[row + 1][col] : false
  const west = col > 0 ? modules[row][col - 1] : false
  const east = col < modules[row].length - 1 ? modules[row][col + 1] : false

  return {
    nw: !north && !west,
    ne: !north && !east,
    se: !south && !east,
    sw: !south && !west,
  }
}

function generateRoundedPath(modules, margin = 0, radius = 0) {
  const pathSegments = []
  const r = Math.min(radius, 0.5)

  for (let row = 0; row < modules.length; row++) {
    for (let col = 0; col < modules[row].length; col++) {
      if (!modules[row][col]) continue

      const { nw, ne, se, sw } = getNeighborFlags(modules, row, col)
      const x = col + margin
      const y = row + margin

      pathSegments.push(
        `M${x + (nw ? r : 0)} ${y}`,
        `L${x + 1 - (ne ? r : 0)} ${y}`,
      )

      if (ne) {
        pathSegments.push(`A${r} ${r} 0 0 1 ${x + 1} ${y + r}`)
      }

      pathSegments.push(`L${x + 1} ${y + 1 - (se ? r : 0)}`)

      if (se) {
        pathSegments.push(`A${r} ${r} 0 0 1 ${x + 1 - r} ${y + 1}`)
      }

      pathSegments.push(`L${x + (sw ? r : 0)} ${y + 1}`)

      if (sw) {
        pathSegments.push(`A${r} ${r} 0 0 1 ${x} ${y + 1 - r}`)
      }

      pathSegments.push(`L${x} ${y + (nw ? r : 0)}`)

      if (nw) {
        pathSegments.push(`A${r} ${r} 0 0 1 ${x + r} ${y}`)
      }

      pathSegments.push('z')
    }
  }

  return pathSegments.join('')
}

function generatePath(modules, margin = 0) {
  const pathSegments = []

  for (let y = 0; y < modules.length; y++) {
    const row = modules[y]
    let start = null

    for (let x = 0; x < row.length; x++) {
      const cell = row[x]

      if (!cell && start !== null) {
        pathSegments.push(
          `M${start + margin} ${y + margin}h${x - start}v1H${start + margin}z`,
        )
        start = null
        continue
      }

      if (x === row.length - 1) {
        if (!cell) {
          continue
        }
        if (start === null) {
          pathSegments.push(`M${x + margin},${y + margin} h1v1H${x + margin}z`)
        } else {
          pathSegments.push(
            `M${start + margin},${y + margin} h${x + 1 - start}v1H${start + margin}z`,
          )
        }
        continue
      }

      if (cell && start === null) {
        start = x
      }
    }
  }

  return pathSegments.join('')
}

function getImageSettings(cells, size, margin, imageSettings) {
  const { width, height, x: imageX, y: imageY } = imageSettings
  const numCells = cells.length + margin * 2
  const defaultSize = Math.floor(size * DEFAULT_IMAGE_SIZE_RATIO)
  const scale = numCells / size
  const w = (width || defaultSize) * scale
  const h = (height || defaultSize) * scale
  const x = imageX == null ? cells.length / 2 - w / 2 : imageX * scale
  const y = imageY == null ? cells.length / 2 - h / 2 : imageY * scale
  const borderRadius = (imageSettings.borderRadius || 0) * scale

  return { x, y, h, w, borderRadius }
}

export function useQRCode(props) {
  // Clamp instead of `>>> 0`: validators are stripped in production builds,
  // and a negative margin would coerce to ~4294967291, blowing up numCells.
  const margin = computed(() => Math.max(0, props.margin ?? DEFAULT_MARGIN))
  const cells = computed(() => {
    const level = validErrorCorrectLevel(props.level)
      ? props.level
      : defaultErrorCorrectLevel
    return QR.QrCode.encodeText(
      props.value,
      ErrorCorrectLevelMap[level],
    ).getModules()
  })
  const numCells = computed(() => cells.value.length + margin.value * 2)
  const fgPath = computed(() => {
    if (props.radius > 0) {
      return generateRoundedPath(cells.value, margin.value, props.radius)
    }
    return generatePath(cells.value, margin.value)
  })
  const imageProps = computed(() => {
    if (!props.imageSettings.src) return null

    const settings = getImageSettings(
      cells.value,
      props.size,
      margin.value,
      props.imageSettings,
    )
    return {
      x: settings.x + margin.value,
      y: settings.y + margin.value,
      width: settings.w,
      height: settings.h,
      borderRadius: settings.borderRadius,
    }
  })

  const imageBorderProps = computed(() => {
    if (!props.imageSettings.excavate || !imageProps.value) return null
    const borderThickness =
      IMAGE_EXCAVATE_THICKNESS / (props.size / numCells.value)
    return {
      x: imageProps.value.x - borderThickness,
      y: imageProps.value.y - borderThickness,
      width: imageProps.value.width + borderThickness * 2,
      height: imageProps.value.height + borderThickness * 2,
      borderRadius: imageProps.value.borderRadius,
    }
  })

  return { margin, numCells, cells, fgPath, imageProps, imageBorderProps }
}

export function downloadDataURLAsFile(data, filename) {
  const link = document.createElement('a')
  link.download = filename
  link.href = data
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

const QRCodeProps = {
  value: {
    type: String,
    required: true,
    default: '',
  },
  size: {
    type: Number,
    default: DEFAULT_QR_SIZE,
  },
  level: {
    type: String,
    default: defaultErrorCorrectLevel,
    validator: (l) => validErrorCorrectLevel(l),
  },
  background: {
    type: String,
    default: '#fff',
  },
  foreground: {
    type: String,
    default: '#000',
  },
  margin: {
    type: Number,
    default: DEFAULT_MARGIN,
    validator: (m) => m >= 0,
  },
  imageSettings: {
    type: Object,
    default: () => ({}),
  },
  gradient: {
    type: Boolean,
    default: false,
  },
  gradientType: {
    type: String,
    default: 'linear',
    validator: (t) => ['linear', 'radial'].indexOf(t) > -1,
  },
  gradientStartColor: {
    type: String,
    default: '#000',
  },
  gradientEndColor: {
    type: String,
    default: '#fff',
  },
  radius: {
    type: Number,
    default: 0,
    validator: (r) => !isNaN(r) && r >= 0 && r <= 0.5,
  },
  id: {
    type: String,
    required: false,
  },
}

export const QRCodeVueProps = {
  ...QRCodeProps,
  renderAs: {
    type: String,
    required: false,
    default: 'canvas',
    validator: (as) => ['canvas', 'svg'].indexOf(as) > -1,
  },
}

export { QRCodeProps }
