<template>
  <canvas v-bind="canvasAttrs" ref="canvasEl" role="img"></canvas>
  <img
    v-if="imageSettings.src"
    ref="imageEl"
    :src="imageSettings.src"
    :crossorigin="imageSettings.crossOrigin"
    style="display: none"
    @load="generate"
  />
</template>

<script setup vapor>
import { computed, ref, useAttrs, watchEffect } from 'vue'
import {
  QRCodeProps,
  SUPPORTS_PATH2D,
  downloadDataURLAsFile,
  useQRCode,
} from './core'

const props = defineProps(QRCodeProps)
const attrs = useAttrs()

const { margin, cells, numCells, fgPath, imageProps, imageBorderProps } =
  useQRCode(props)

const canvasEl = ref(null)
const imageEl = ref(null)

const canvasAttrs = computed(() => ({
  ...attrs,
  style: [
    attrs.style,
    { width: `${props.size}px`, height: `${props.size}px` },
  ],
}))

const drawRoundedRect = (ctx, x, y, width, height, radius) => {
  ctx.beginPath()
  if (ctx.roundRect) {
    ctx.roundRect(x, y, width, height, radius)
  } else {
    ctx.rect(x, y, width, height)
  }
}

const generate = () => {
  const {
    size,
    background,
    foreground,
    gradient,
    gradientType,
    gradientStartColor,
    gradientEndColor,
  } = props

  const canvas = canvasEl.value

  if (!canvas) {
    return
  }

  const canvasCtx = canvas.getContext('2d')

  if (!canvasCtx) {
    return
  }

  const image = imageEl.value

  const devicePixelRatio =
    typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
  const scale = (size / numCells.value) * devicePixelRatio
  canvas.height = canvas.width = size * devicePixelRatio
  canvasCtx.setTransform(scale, 0, 0, scale, 0, 0)

  canvasCtx.fillStyle = background
  canvasCtx.fillRect(0, 0, numCells.value, numCells.value)

  if (gradient) {
    let grad
    if (gradientType === 'linear') {
      grad = canvasCtx.createLinearGradient(
        0,
        0,
        numCells.value,
        numCells.value,
      )
    } else {
      grad = canvasCtx.createRadialGradient(
        numCells.value / 2,
        numCells.value / 2,
        0,
        numCells.value / 2,
        numCells.value / 2,
        numCells.value / 2,
      )
    }
    grad.addColorStop(0, gradientStartColor)
    grad.addColorStop(1, gradientEndColor)
    canvasCtx.fillStyle = grad
  } else {
    canvasCtx.fillStyle = foreground
  }

  if (SUPPORTS_PATH2D) {
    canvasCtx.fill(new Path2D(fgPath.value))
  } else {
    cells.value.forEach(function (row, rdx) {
      row.forEach(function (cell, cdx) {
        if (cell) {
          canvasCtx.fillRect(cdx + margin.value, rdx + margin.value, 1, 1)
        }
      })
    })
  }

  const showImage =
    props.imageSettings.src &&
    image &&
    image.naturalWidth !== 0 &&
    image.naturalHeight !== 0

  if (showImage && imageProps.value) {
    if (imageBorderProps.value) {
      const imageBorder = imageBorderProps.value

      canvasCtx.fillStyle = props.background
      drawRoundedRect(
        canvasCtx,
        imageBorder.x,
        imageBorder.y,
        imageBorder.width,
        imageBorder.height,
        imageBorder.borderRadius,
      )
      canvasCtx.fill()
    }

    const borderRadius = imageProps.value.borderRadius
    if (borderRadius > 0) {
      canvasCtx.save()
      drawRoundedRect(
        canvasCtx,
        imageProps.value.x,
        imageProps.value.y,
        imageProps.value.width,
        imageProps.value.height,
        borderRadius,
      )
      canvasCtx.clip()
      canvasCtx.drawImage(
        image,
        imageProps.value.x,
        imageProps.value.y,
        imageProps.value.width,
        imageProps.value.height,
      )
      canvasCtx.restore()
    } else {
      canvasCtx.drawImage(
        image,
        imageProps.value.x,
        imageProps.value.y,
        imageProps.value.width,
        imageProps.value.height,
      )
    }
  }
}

watchEffect(generate, { flush: 'post' })

defineExpose({
  toDataURL: (type, quality) => canvasEl.value?.toDataURL(type, quality),
  download: (filename = 'qrcode.png') => {
    const canvas = canvasEl.value
    if (!canvas) return
    downloadDataURLAsFile(canvas.toDataURL('image/png'), filename)
  },
})
</script>
