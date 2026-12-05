<template>
  <QrcodeSvg v-if="renderAs === 'svg'" ref="childRef" v-bind="childProps" />
  <QrcodeCanvas v-else ref="childRef" v-bind="childProps" />
</template>

<script setup vapor>
import { computed, ref } from 'vue'
import QrcodeCanvas from './QrcodeCanvas.vue'
import QrcodeSvg from './QrcodeSvg.vue'
import { QRCodeVueProps } from './core'

const props = defineProps(QRCodeVueProps)
const childRef = ref(null)

const childProps = computed(() => ({
  value: props.value,
  size: props.size,
  margin: props.margin,
  level: props.level,
  background: props.background,
  foreground: props.foreground,
  imageSettings: props.imageSettings,
  gradient: props.gradient,
  gradientType: props.gradientType,
  gradientStartColor: props.gradientStartColor,
  gradientEndColor: props.gradientEndColor,
  radius: props.radius,
  id: props.id,
}))

defineExpose({
  toDataURL: (type, quality) => childRef.value?.toDataURL?.(type, quality),
  download: (filename) => childRef.value?.download?.(filename),
})
</script>
