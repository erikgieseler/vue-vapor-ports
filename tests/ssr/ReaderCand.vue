<template>
  <div>
    <QrcodeCapture />
    <QrcodeDropZone>
      <span class="drop-slot">drop-slot</span>
    </QrcodeDropZone>
    <QrcodeStream>
      <span class="stream-slot">stream-slot</span>
    </QrcodeStream>
  </div>
</template>

<script setup vapor>
import {
  QrcodeCapture,
  QrcodeDropZone,
  QrcodeStream,
} from '@vue-vapor-ports/vue-qrcode-reader'
</script>
