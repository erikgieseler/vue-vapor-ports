<template>
  <svg
    ref="svgEl"
    :width="size"
    :height="size"
    xmlns="http://www.w3.org/2000/svg"
    :viewBox="`0 0 ${numCells} ${numCells}`"
    role="img"
  >
    <defs>
      <linearGradient
        v-if="gradient && gradientType === 'linear'"
        :id="qrGradientId"
        x1="0%"
        y1="0%"
        x2="100%"
        y2="100%"
      >
        <stop offset="0%" :style="{ stopColor: gradientStartColor }" />
        <stop offset="100%" :style="{ stopColor: gradientEndColor }" />
      </linearGradient>
      <radialGradient
        v-else-if="gradient"
        :id="qrGradientId"
        cx="50%"
        cy="50%"
        r="50%"
        fx="50%"
        fy="50%"
      >
        <stop offset="0%" :style="{ stopColor: gradientStartColor }" />
        <stop offset="100%" :style="{ stopColor: gradientEndColor }" />
      </radialGradient>
      <clipPath v-if="clipPathProps" :id="qrLogoClipPathId">
        <rect
          :x="clipPathProps.x"
          :y="clipPathProps.y"
          :width="clipPathProps.width"
          :height="clipPathProps.height"
          :rx="clipPathProps.borderRadius"
          :ry="clipPathProps.borderRadius"
        />
      </clipPath>
    </defs>
    <rect width="100%" height="100%" :fill="background" />
    <path
      :fill="gradient ? `url(#${qrGradientId})` : foreground"
      :d="fgPath"
    />
    <rect
      v-if="imageBorderProps"
      :x="imageBorderProps.x"
      :y="imageBorderProps.y"
      :width="imageBorderProps.width"
      :height="imageBorderProps.height"
      :fill="background"
      :rx="imageBorderProps.borderRadius"
      :ry="imageBorderProps.borderRadius"
    />
    <image
      v-if="imageSrc && imageProps"
      :href="imageSrc"
      :crossorigin="imageSettings.crossOrigin"
      :x="imageProps.x"
      :y="imageProps.y"
      :width="imageProps.width"
      :height="imageProps.height"
      :clip-path="
        imageProps.borderRadius > 0 ? `url(#${qrLogoClipPathId})` : undefined
      "
    />
  </svg>
</template>

<script setup vapor>
import { computed, ref } from 'vue'
import {
  QRCodeProps,
  defaultErrorCorrectLevel,
  downloadDataURLAsFile,
  getUid,
  useQRCode,
} from './core'

const props = defineProps(QRCodeProps)

const { numCells, fgPath, imageProps, imageBorderProps } = useQRCode(props)
const svgEl = ref(null)
const uid = getUid(props.id)
const qrGradientId = `qrcode.vue-gradient-${uid}`
const qrLogoClipPathId = `qrcode.vue-logo-clip-path-${uid}`
const imageSrc = computed(() => props.imageSettings.src)
const clipPathProps = computed(() => {
  if (!imageProps.value) return null
  if (imageProps.value.borderRadius <= 0) return null
  return imageProps.value
})

const getSvgDataURL = (svg) =>
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(
    '<?xml version="1.0" standalone="no"?>' +
      new XMLSerializer().serializeToString(svg),
  )

defineExpose({
  toDataURL: () => {
    const svg = svgEl.value
    if (!svg) return
    return getSvgDataURL(svg)
  },
  download: (filename = 'qrcode.svg') => {
    const svg = svgEl.value
    if (!svg) return
    downloadDataURLAsFile(getSvgDataURL(svg), filename)
  },
})
</script>
