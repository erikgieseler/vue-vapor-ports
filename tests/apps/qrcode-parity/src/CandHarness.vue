<template>
  <QrcodeVue
    ref="qr"
    v-bind="state"
    :class="state.withAttrs ? 'qr-extra' : undefined"
    :style="state.withAttrs ? 'outline: 2px solid rgb(255, 0, 0); color: rgb(1, 2, 3);' : undefined"
    :data-test="state.withAttrs ? 'yes' : undefined"
    @click="onClick"
  />
  <div v-if="state.multi" id="multi">
    <QrcodeVue value="multi-a" render-as="svg" gradient />
    <QrcodeVue value="multi-b" render-as="svg" gradient />
  </div>
</template>

<script setup vapor>
import { onMounted, ref } from 'vue'
import QrcodeVue from '@vue-vapor-ports/qrcode-vue'
import { state } from './state'

const qr = ref(null)

function onClick() {
  window.__qrClicks = (window.__qrClicks || 0) + 1
}

onMounted(() => {
  window.__candQr = qr.value
})
</script>
